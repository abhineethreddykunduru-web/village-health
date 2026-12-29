"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  Mic,
  Square,
  Volume2,
  XCircle,
} from "lucide-react";
import { LANGUAGE_CONFIG } from "@/lib/data";
import {
  detectLanguageFromText,
  localizeMsg,
  resolveSpokenLanguage,
} from "@/lib/language-replies";
import { translateReportStatus, translateWhyFactor, UI_TEXT } from "@/lib/ui-i18n";
import { checkHealthTextSafety } from "@/lib/safety";
import { tierColor } from "@/lib/triage";
import type {
  AshaNote,
  FollowUpOutcome,
  HealthReport,
  LanguageName,
} from "@/lib/types";
import {
  acquireMicStream,
  createSilenceDetector,
  muteMicStream,
  normalizeRecordingMime,
  pickAudioMimeType,
  playBase64Audio,
  SarvamClientError,
  stopActiveAudio,
  summarizeAshaNoteWithBrain,
  synthesizeSpeech,
  transcribeAudio,
} from "@/lib/voice-client";

export type QueueAction = "verify" | "false" | "escalate" | "follow";

interface AshaQueueTabProps {
  lang: LanguageName;
  sarvamLive: boolean | null;
  reports: HealthReport[];
  onAction: (id: string, action: QueueAction, outcome?: FollowUpOutcome) => void;
  onAddNote: (reportId: string, note: AshaNote) => void;
  onClearQueue?: () => void;
  onToast: (message: string) => void;
}

const FOLLOW_UP_OPTIONS: Array<{ value: FollowUpOutcome; label: string }> = [
  { value: "better", label: "Better" },
  { value: "same", label: "Same" },
  { value: "worse", label: "Worse" },
  { value: "hospital", label: "Hospital" },
];

export function AshaQueueTab({
  lang,
  sarvamLive,
  reports,
  onAction,
  onAddNote,
  onClearQueue,
  onToast,
}: AshaQueueTabProps) {
  const [dictatingId, setDictatingId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [speakingNoteId, setSpeakingNoteId] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const stopSilenceRef = useRef<(() => void) | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    return () => {
      stopSilenceRef.current?.();
      stopSilenceRef.current = null;
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        recorderRef.current.stop();
      }
      muteMicStream(streamRef.current);
    };
  }, []);

  const t = UI_TEXT[lang];
  const queue = reports.filter(
    (r) =>
      ["Verify", "Alert", "Watch"].includes(r.tier) &&
      r.status !== "Closed false"
  );

  function saveNote(
    reportId: string,
    text: string,
    originalText?: string,
    noteLang?: LanguageName
  ) {
    const safety = checkHealthTextSafety(text);
    if (!safety.safe) {
      onToast(
        localizeMsg(
          lang,
          safety.reason ?? "Note blocked: no medicine names, doses, or cure promises.",
          "ఈ గమనిక అనుమతించబడదు: మందుల పేర్లు, మోతాదులు రాయకూడదు."
        )
      );
      return;
    }
    const resolvedLang = noteLang ?? detectLanguageFromText(text) ?? lang;
    onAddNote(reportId, {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      text: text.trim(),
      originalText,
      createdAt: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      language: resolvedLang,
    });
    onToast(localizeMsg(lang, "ASHA field note saved.", "ఆశా గమనిక సేవ్ అయింది."));
  }

  async function processNoteBlob(reportId: string, blob: Blob, ext: string) {
    setBusyId(reportId);
    try {
      const stt = await transcribeAudio(
        blob,
        "unknown",
        `asha-note.${ext}`
      );
      const raw = stt.transcript.trim();
      if (!raw) {
        onToast(
          localizeMsg(
            lang,
            "No speech captured for ASHA note. Try speaking closer.",
            "ఆశా గమనిక కోసం మాట వినిపించలేదు. మైక్‌కు దగ్గరగా మాట్లాడండి."
          )
        );
        return;
      }

      const noteLang = resolveSpokenLanguage(raw, stt.language_code, lang);
      let finalNote = raw;
      try {
        finalNote = await summarizeAshaNoteWithBrain(raw);
      } catch {
        // Keep raw transcript if 105B summary fails
      }

      saveNote(
        reportId,
        finalNote,
        finalNote !== raw ? raw : undefined,
        detectLanguageFromText(finalNote) ?? noteLang
      );
    } catch (err) {
      if (err instanceof SarvamClientError && err.code === "NOT_CONFIGURED") {
        saveNote(
          reportId,
          "Demo note: visited ward, checked drinking water handpump, advised rest, clean water/ORS, and PHC check if worse."
        );
      } else {
        onToast(
          localizeMsg(
            lang,
            err instanceof Error ? err.message : "Could not dictate ASHA note.",
            "ఆశా గమనికను రికార్డ్ చేయలేకపోయాము."
          )
        );
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleDictate(report: HealthReport) {
    if (busyId) return;

    if (dictatingId === report.id) {
      recorderRef.current?.stop();
      return;
    }

    if (!sarvamLive) {
      setBusyId(report.id);
      await new Promise((r) => setTimeout(r, 550));
      setBusyId(null);
      saveNote(
        report.id,
        `Demo ASHA visit note for ${report.village}: spoke with ${report.houses} families, advised clean water/ORS, rest, and PHC follow-up for worsening signs.`
      );
      return;
    }

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      onToast(
        localizeMsg(
          lang,
          "Microphone dictation is not supported in this browser.",
          "ఈ బ్రౌజర్‌లో మైక్ అందుబాటులో లేదు."
        )
      );
      return;
    }

    try {
      const stream = await acquireMicStream();
      const { mimeType, extension } = pickAudioMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      streamRef.current = stream;
      recorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        stopSilenceRef.current?.();
        stopSilenceRef.current = null;
        const clean = normalizeRecordingMime(
          recorder.mimeType || mimeType || "audio/webm",
          extension
        );
        const blob = new Blob(chunksRef.current, { type: clean.mimeType });
        chunksRef.current = [];
        muteMicStream(streamRef.current);
        setDictatingId(null);
        if (blob.size > 0) {
          void processNoteBlob(report.id, blob, clean.extension);
        }
      };

      recorder.start();
      setDictatingId(report.id);

      stopSilenceRef.current?.();
      stopSilenceRef.current = createSilenceDetector(stream, () => {
        if (recorder.state === "recording") {
          recorder.stop();
        }
      });
    } catch {
      onToast(
        localizeMsg(
          lang,
          "Microphone permission denied.",
          "మైక్ అనుమతి ఇవ్వలేదు."
        )
      );
    }
  }

  async function handleSpeakNote(note: AshaNote) {
    if (speakingNoteId === note.id) {
      stopActiveAudio();
      setSpeakingNoteId(null);
      return;
    }
    if (!sarvamLive) {
      onToast(
        localizeMsg(
          lang,
          "Demo voice mode: voice playback unavailable.",
          "డెమో వాయిస్ మోడ్‌లో ప్లేబ్యాక్ లేదు."
        )
      );
      return;
    }
    setSpeakingNoteId(note.id);
    try {
      const noteLang = detectLanguageFromText(note.text) ?? note.language ?? lang;
      const tts = await synthesizeSpeech(
        note.text,
        LANGUAGE_CONFIG[noteLang].code
      );
      await playBase64Audio(tts.audioBase64, tts.mimeType);
    } catch (err) {
      onToast(
        localizeMsg(
          lang,
          err instanceof Error ? err.message : "Could not play note.",
          "గమనిక ఆడియో ప్లే కాలేదు."
        )
      );
    } finally {
      setSpeakingNoteId(null);
    }
  }

  return (
    <section className="vh-card p-5 sm:p-6">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <h2 className="m-0 text-2xl font-black tracking-[-0.02em] text-[#131F17]">
          {t.asha.title}
        </h2>
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-[#B4D1BD] bg-[#E6F1E9] px-3 py-1 text-xs font-extrabold text-[#145032]">
            {queue.length} {t.asha.active}
          </span>
          {onClearQueue && queue.length > 0 && (
            <button
              type="button"
              onClick={onClearQueue}
              className="inline-flex min-h-8 items-center gap-1 rounded-full border border-[#D6CEBC] bg-white px-3 py-1 text-xs font-extrabold text-[#1F2E22] transition hover:bg-[#F0EBE0] active:scale-95"
            >
              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
              {t.report.resetDemo}
            </button>
          )}
        </div>
      </div>
      <p className="mb-4 text-[15px] font-semibold leading-relaxed text-[#38463A]">
        {t.asha.description}
      </p>

      {queue.length === 0 ? (
        <div className="rounded-2xl border border-[#DDD5C4] bg-[#FBF9F4] p-6 text-center text-sm text-[#38463A]">
          {t.asha.queueEmpty}
        </div>
      ) : (
        <div className="space-y-3">
          {queue.map((report, idx) => {
            const isDictating = dictatingId === report.id;
            const isBusy = busyId === report.id;
            const notes = report.ashaNotes ?? [];

            return (
              <article
                key={report.id}
                className={`vh-enter-snap vh-stagger-${Math.min(4, idx + 1)} rounded-2xl border border-[#DDD5C4] bg-[#FBF9F4] p-4`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="m-0 flex items-center gap-2 text-lg font-black text-[#131F17]">
                      <span
                        className="inline-block h-3.5 w-3.5 shrink-0 rounded-full"
                        style={{ backgroundColor: tierColor(report.tier) }}
                      />
                      {report.village} · {t.symptoms[report.symptom] ?? report.symptom}
                    </h3>
                    <p className="m-0 mt-1 text-sm font-semibold text-[#38463A]">
                      {report.people} {t.report.peopleWord} · {report.houses}{" "}
                      {t.report.housesWord} ·{" "}
                      {t.reporters[report.reporter] ?? report.reporter} ·{" "}
                      {t.contexts[report.context] ?? report.context}
                    </p>
                    <p className="m-0 mt-1 text-xs font-bold text-[#165A38]">
                      {t.asha.statusPrefix}: {translateReportStatus(report.status, lang)}
                    </p>
                  </div>
                  <span
                    className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-black text-[#131F17]"
                    style={{ backgroundColor: tierColor(report.tier) }}
                  >
                    {t.tiers[report.tier].label}
                  </span>
                </div>

                {report.whyFactors.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {report.whyFactors.map((factor) => (
                      <span
                        key={factor}
                        className="rounded-full border border-[#E0B973] bg-[#FCF0DA] px-2.5 py-0.5 text-[11px] font-semibold text-[#8A4F07]"
                      >
                        {translateWhyFactor(factor, lang)}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onAction(report.id, "verify")}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#165A38] px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-[#124A2E] active:scale-95"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.asha.verify}
                  </button>
                  <button
                    type="button"
                    onClick={() => onAction(report.id, "false")}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[#D6CEBC] bg-white px-3.5 py-2 text-xs font-extrabold text-[#1F2E22] transition hover:bg-[#F0EBE0] active:scale-95"
                  >
                    <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.asha.closeFalse}
                  </button>
                  <button
                    type="button"
                    onClick={() => onAction(report.id, "escalate")}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#B45309] px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-[#92400E] active:scale-95"
                  >
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.asha.escalate}
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleDictate(report)}
                    className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-extrabold text-white transition active:scale-95 disabled:opacity-60 ${
                      isDictating
                        ? "bg-[#B42318] hover:bg-[#991B12]"
                        : "bg-[#1D4E5F] hover:bg-[#163D4B]"
                    }`}
                  >
                    {isBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : isDictating ? (
                      <Square className="h-3.5 w-3.5 fill-white" aria-hidden="true" />
                    ) : (
                      <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {isBusy
                      ? t.asha.savingNote
                      : isDictating
                        ? t.asha.stopDictation
                        : t.asha.dictateNote}
                  </button>
                </div>

                {notes.length > 0 && (
                  <div className="mt-3 space-y-2 rounded-xl border border-[#B2CDD6] bg-[#E6F0F3] p-3">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#1D4E5F]">
                      {t.asha.dictatedNotes} ({notes.length})
                    </div>
                    {notes.map((note) => (
                      <div
                        key={note.id}
                        className="flex items-start justify-between gap-2 border-t border-[#C6DAE1] pt-2 first:border-t-0 first:pt-0"
                      >
                        <div className="text-xs leading-relaxed text-[#131F17]">
                          <p className="m-0">{note.text}</p>
                          <p className="mb-0 mt-0.5 text-[10px] text-[#38463A]">
                            {note.createdAt} · {note.language}
                            {note.originalText ? " · Cleaned with Sarvam 105B" : ""}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleSpeakNote(note)}
                          aria-label={speakingNoteId === note.id ? "Stop ASHA note audio" : "Listen to ASHA note"}
                          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition ${
                            speakingNoteId === note.id
                              ? "border-[#B42318] bg-[#FDECEC] text-[#B42318]"
                              : "border-[#B2CDD6] bg-white text-[#1D4E5F] hover:bg-[#F7F3EA]"
                          }`}
                        >
                          {speakingNoteId === note.id ? (
                            <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                          ) : (
                            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#E5DEC9] pt-3">
                  <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wide text-[#38463A]">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.asha.followUp48h}:
                  </span>
                  {FOLLOW_UP_OPTIONS.map((opt) => {
                    const chosen = report.followUp === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => onAction(report.id, "follow", opt.value)}
                        className={`min-h-8 rounded-full border px-3 py-1 text-[11px] font-bold transition active:scale-95 ${
                          chosen
                            ? "border-[#165A38] bg-[#165A38] text-white"
                            : "border-[#D6CEBC] bg-white text-[#1F2E22] hover:bg-[#EAF3EC]"
                        }`}
                      >
                        {t.asha.outcomes[opt.value]}
                      </button>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

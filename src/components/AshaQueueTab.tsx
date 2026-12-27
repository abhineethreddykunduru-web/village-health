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
  normalizeRecordingMime,
  pickAudioMimeType,
  playBase64Audio,
  SarvamClientError,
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
  onToast,
}: AshaQueueTabProps) {
  const [dictatingId, setDictatingId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [speakingNoteId, setSpeakingNoteId] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    return () => {
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        recorderRef.current.stop();
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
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
        safety.reason ?? "Note blocked: no medicine names, doses, or cure promises."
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
    onToast("ASHA field note saved.");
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
        onToast("No speech captured for ASHA note. Try speaking closer.");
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
          err instanceof Error ? err.message : "Could not dictate ASHA note."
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
      onToast("Microphone dictation is not supported in this browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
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
        const clean = normalizeRecordingMime(
          recorder.mimeType || mimeType || "audio/webm",
          extension
        );
        const blob = new Blob(chunksRef.current, { type: clean.mimeType });
        chunksRef.current = [];
        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        setDictatingId(null);
        if (blob.size > 0) {
          void processNoteBlob(report.id, blob, clean.extension);
        }
      };

      recorder.start();
      setDictatingId(report.id);
    } catch {
      onToast("Microphone permission denied.");
    }
  }

  async function handleSpeakNote(note: AshaNote) {
    if (!sarvamLive) {
      onToast("Demo Voice Mode: add SARVAM_API_KEY in .env.local for TTS playback.");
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
      onToast(err instanceof Error ? err.message : "Could not play note.");
    } finally {
      setSpeakingNoteId(null);
    }
  }

  return (
    <section className="vh-card p-4 sm:p-5">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <h2 className="m-0 text-xl font-black">{t.asha.title}</h2>
        <span className="rounded-full border border-white/10 bg-[#12365e] px-3 py-1 text-xs font-extrabold text-[#dbeafe]">
          {queue.length} {t.asha.active}
        </span>
      </div>
      <p className="mb-4 text-sm leading-relaxed text-[#a9c3e8]">
        {t.asha.description}
      </p>

      {queue.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#0a1d33] p-6 text-center text-sm text-[#a9c3e8]">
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
                className={`vh-enter-snap vh-stagger-${Math.min(4, idx + 1)} rounded-2xl border border-white/10 bg-[#0a1d33]/90 p-4`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="m-0 flex items-center gap-2 text-base font-black text-[#eef6ff]">
                      <span
                        className="inline-block h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: tierColor(report.tier) }}
                      />
                      {report.village} · {t.symptoms[report.symptom] ?? report.symptom}
                    </h3>
                    <p className="m-0 mt-1 text-xs text-[#a9c3e8]">
                      {report.people} {t.report.peopleWord} · {report.houses}{" "}
                      {t.report.housesWord} ·{" "}
                      {t.reporters[report.reporter] ?? report.reporter} ·{" "}
                      {t.contexts[report.context] ?? report.context}
                    </p>
                    <p className="m-0 mt-1 text-xs font-bold text-emerald-300">
                      {t.asha.statusPrefix}: {translateReportStatus(report.status, lang)}
                    </p>
                  </div>
                  <span
                    className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-black text-slate-950"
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
                        className="rounded-full border border-amber-500/35 bg-amber-950/40 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200"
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
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-emerald-500 active:scale-95"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.asha.verify}
                  </button>
                  <button
                    type="button"
                    onClick={() => onAction(report.id, "false")}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#12365e] px-3.5 py-2 text-xs font-extrabold text-[#dbeafe] transition hover:bg-[#1a497d] active:scale-95"
                  >
                    <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.asha.closeFalse}
                  </button>
                  <button
                    type="button"
                    onClick={() => onAction(report.id, "escalate")}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-amber-600 px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-amber-500 active:scale-95"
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
                        ? "bg-red-600 hover:bg-red-500"
                        : "bg-sky-600 hover:bg-sky-500"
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
                  <div className="mt-3 space-y-2 rounded-xl border border-sky-500/25 bg-[#07182c] p-3">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-sky-300">
                      {t.asha.dictatedNotes} ({notes.length})
                    </div>
                    {notes.map((note) => (
                      <div
                        key={note.id}
                        className="flex items-start justify-between gap-2 border-t border-white/10 pt-2 first:border-t-0 first:pt-0"
                      >
                        <div className="text-xs leading-relaxed text-[#eef6ff]">
                          <p className="m-0">{note.text}</p>
                          <p className="mb-0 mt-0.5 text-[10px] text-[#a9c3e8]">
                            {note.createdAt} · {note.language}
                            {note.originalText ? " · Cleaned with Sarvam 105B" : ""}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleSpeakNote(note)}
                          disabled={speakingNoteId === note.id}
                          aria-label="Listen to ASHA note"
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#12365e] text-sky-200 hover:bg-[#1a497d] disabled:opacity-50"
                        >
                          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                  <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wide text-[#a9c3e8]">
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
                        className={`min-h-8 rounded-full px-3 py-1 text-[11px] font-bold transition active:scale-95 ${
                          chosen
                            ? "bg-sky-500 text-slate-950"
                            : "bg-[#12365e] text-[#dbeafe] hover:bg-[#1a497d]"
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

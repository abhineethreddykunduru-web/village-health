"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bandage,
  Check,
  Droplets,
  Globe,
  Loader2,
  Mic,
  PhoneCall,
  RotateCcw,
  Salad,
  Square,
  Stethoscope,
  Thermometer,
  Volume2,
  Wind,
  X,
} from "lucide-react";
import {
  FIRST_AID_ITEMS,
  LANGUAGE_CONFIG,
  VILLAGER_VOICE_COPY,
  WELLNESS_ITEMS,
} from "@/lib/data";
import { speakPhrase } from "@/lib/speak-ui";
import {
  aggregateVillage,
  evaluateTier,
  findDuplicateReport,
  formatReadbackText,
  isEmergencySymptom,
  parseReportText,
} from "@/lib/triage";
import type {
  HealthReport,
  LanguageName,
  ReportInput,
  Symptom,
} from "@/lib/types";
import {
  analyzeWithBrain,
  pickAudioMimeType,
  SarvamClientError,
  transcribeAudio,
  translateText,
} from "@/lib/voice-client";

const MAX_RECORD_SECONDS = 28;

type SimpleScreen = "speak" | "emergency" | "food" | "aid";

interface VillagerVoiceViewProps {
  lang: LanguageName;
  sarvamLive: boolean | null;
  reports: HealthReport[];
  onSaveReport: (report: HealthReport) => void;
  onChangeLanguage: () => void;
}

export function VillagerVoiceView({
  lang,
  sarvamLive,
  reports,
  onSaveReport,
  onChangeLanguage,
}: VillagerVoiceViewProps) {
  const copy = VILLAGER_VOICE_COPY[lang];
  const meta = LANGUAGE_CONFIG[lang];

  const [screen, setScreen] = useState<SimpleScreen>("speak");
  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<ReportInput | null>(null);
  const [spokenSummary, setSpokenSummary] = useState<string>("");
  const [savedFlash, setSavedFlash] = useState(false);
  const [sampleIdx, setSampleIdx] = useState(0);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        recorderRef.current.stop();
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  function stopTracks() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setIsRecording(false);
    setSeconds(0);
  }

  async function showConfirmation(input: ReportInput) {
    if (isEmergencySymptom(input.symptom)) {
      setPending(null);
      setScreen("emergency");
      void speakPhrase(copy.emergencyPrompt, lang, sarvamLive);
      return;
    }

    const english = formatReadbackText(input);
    let localized = english;
    if (sarvamLive && meta.code !== "en-IN") {
      try {
        const tr = await translateText(english, "en-IN", meta.code);
        localized = tr.translated_text;
      } catch {
        localized = english;
      }
    }

    setPending(input);
    setSpokenSummary(localized);
    void speakPhrase(localized, lang, sarvamLive);
  }

  async function handleQuickSymptom(symptom: Symptom) {
    if (busy || isRecording) return;
    if (isEmergencySymptom(symptom)) {
      setScreen("emergency");
      void speakPhrase(copy.emergencyPrompt, lang, sarvamLive);
      return;
    }

    setBusy(true);
    try {
      const input: ReportInput = {
        village: "Mahbubnagar",
        symptom,
        people: 1,
        houses: 1,
        reporter: "Villager",
        context: symptom === "Diarrhoea" ? "Same water source" : "None",
        severity: false,
        sourceChannel: "voice",
        sourceLang: meta.code,
      };
      await showConfirmation(input);
    } finally {
      setBusy(false);
    }
  }

  async function processBlob(blob: Blob, ext: string) {
    setBusy(true);
    try {
      const stt = await transcribeAudio(
        blob,
        meta.code,
        `villager-report.${ext}`
      );
      const raw = stt.transcript.trim();
      if (!raw) {
        void speakPhrase(copy.tapMicPrompt, lang, sarvamLive);
        return;
      }

      let english = raw;
      const detected = stt.language_code ?? meta.code;
      if (detected !== "en-IN") {
        try {
          const tr = await translateText(raw, "auto", "en-IN");
          english = tr.translated_text;
        } catch {
          english = raw;
        }
      }

      const parsed = parseReportText(english);
      const fallbackParsed = parseReportText(raw);
      let brainVillage = parsed.village ?? fallbackParsed.village;
      let brainSymptom = parsed.symptom ?? fallbackParsed.symptom;
      let brainPeople = parsed.people ?? fallbackParsed.people;
      let brainHouses = parsed.houses ?? fallbackParsed.houses;
      let brainContext = parsed.context ?? fallbackParsed.context;
      let brainSeverity = parsed.severity ?? fallbackParsed.severity;
      let reasoning: string | undefined;

      try {
        const br = await analyzeWithBrain(english, lang);
        brainVillage = br.extracted.village ?? brainVillage;
        brainSymptom = br.extracted.symptom ?? brainSymptom;
        brainPeople = br.extracted.people ?? brainPeople;
        brainHouses = br.extracted.houses ?? brainHouses;
        brainContext = br.extracted.context ?? brainContext;
        if (typeof br.extracted.severity === "boolean") {
          brainSeverity = br.extracted.severity;
        }
        reasoning = br.reasoning ?? undefined;
      } catch {
        // Fallback to rule parser
      }

      const input: ReportInput = {
        village: brainVillage ?? "Mahbubnagar",
        symptom: brainSymptom ?? "Fever",
        people: brainPeople ?? 1,
        houses: brainHouses ?? 1,
        reporter: "Villager",
        context: brainContext ?? "None",
        severity: Boolean(brainSeverity),
        rawTranscript: raw,
        translatedTranscript: english !== raw ? english : undefined,
        sourceLang: detected,
        sourceChannel: "voice",
        brainReasoning: reasoning,
      };

      await showConfirmation(input);
    } catch (err) {
      if (err instanceof SarvamClientError && err.code === "NOT_CONFIGURED") {
        await runDemoSample();
      } else {
        void speakPhrase(copy.tapMicPrompt, lang, sarvamLive);
      }
    } finally {
      setBusy(false);
    }
  }

  async function runDemoSample() {
    setBusy(true);
    try {
      const sample = meta.samples[sampleIdx % 3];
      setSampleIdx((i) => i + 1);
      const p = parseReportText(sample);
      const input: ReportInput = {
        village: p.village ?? "Mahbubnagar",
        symptom: p.symptom ?? "Fever",
        people: p.people ?? 3,
        houses: p.houses ?? 2,
        reporter: "Villager",
        context: p.context ?? "None",
        severity: Boolean(p.severity),
        rawTranscript: sample,
        sourceLang: meta.code,
        sourceChannel: "voice",
      };
      await showConfirmation(input);
    } finally {
      setBusy(false);
    }
  }

  async function handleBigMic() {
    if (busy) return;
    if (isRecording) {
      recorderRef.current?.stop();
      return;
    }

    if (!sarvamLive) {
      await runDemoSample();
      return;
    }

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      await runDemoSample();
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
        const finalMime = recorder.mimeType || mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: finalMime });
        chunksRef.current = [];
        stopTracks();
        if (blob.size > 0) {
          void processBlob(blob, extension);
        }
      };

      recorder.start();
      setIsRecording(true);
      setSeconds(0);
      let elapsed = 0;
      timerRef.current = setInterval(() => {
        elapsed += 1;
        setSeconds(elapsed);
        if (elapsed >= MAX_RECORD_SECONDS) recorder.stop();
      }, 1000);
    } catch {
      stopTracks();
      await runDemoSample();
    }
  }

  function handleConfirmSave() {
    if (!pending) return;
    const dup = findDuplicateReport(pending, reports);
    setPending(null);

    if (!dup) {
      const draft: HealthReport = {
        ...pending,
        id: `rpt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        tier: "Log",
        status: "Recorded",
        createdAt: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        whyFactors: [],
        whySummary: "",
        whyGuidance: "",
      };
      const agg = aggregateVillage(pending.village, [...reports, draft]);
      const triage = evaluateTier(pending, agg);
      onSaveReport({
        ...draft,
        tier: triage.tier,
        status:
          triage.tier === "Verify"
            ? "Needs ASHA verification"
            : triage.tier === "Watch"
              ? "Watching"
              : "Recorded",
        whyFactors: triage.factors,
        whySummary: triage.summary,
        whyGuidance: triage.guidance,
      });
    }

    setSavedFlash(true);
    void speakPhrase(copy.savedPrompt, lang, sarvamLive);
    setTimeout(() => setSavedFlash(false), 3200);
  }

  return (
    <div className="flex min-h-dvh flex-col justify-between pb-24">
      {/* Compact top bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-white/10 bg-[#07111f]/90 px-4 py-3 backdrop-blur-md">
        <button
          type="button"
          onClick={onChangeLanguage}
          aria-label="Change language"
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/15 bg-[#12365e] px-3.5 py-2 text-sm font-black text-white transition hover:bg-[#194678] active:scale-95"
        >
          <Globe className="h-5 w-5 text-emerald-300" aria-hidden="true" />
          <span>{meta.nativeLabel}</span>
        </button>

        <div className="flex items-center gap-2">
          <span
            title={sarvamLive ? "Sarvam Live" : "Demo Voice Mode"}
            className={`inline-block h-3 w-3 rounded-full ${
              sarvamLive ? "bg-emerald-400 shadow-[0_0_10px_#34d399]" : "bg-sky-400"
            }`}
            aria-label={sarvamLive ? "Sarvam Live" : "Demo Voice Mode"}
          />
          <Link
            href="/asha"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-white/15 bg-[#12365e] px-3.5 py-2 text-xs font-black text-white transition hover:bg-[#194678] active:scale-95"
          >
            <Stethoscope className="h-4 w-4 text-emerald-300" aria-hidden="true" />
            ASHA
          </Link>
        </div>
      </header>

      {/* Main screen */}
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-4 py-6">
        {screen === "speak" && (
          <>
            {savedFlash ? (
              <div className="flex flex-col items-center text-center">
                <div className="inline-flex h-44 w-44 items-center justify-center rounded-full bg-emerald-600 text-white shadow-[0_0_0_18px_rgba(16,185,129,0.2)]">
                  <Check className="h-24 w-24 stroke-[3]" aria-hidden="true" />
                </div>
                <p className="mt-6 text-2xl font-black text-emerald-200">
                  {copy.yes}!
                </p>
              </div>
            ) : pending ? (
              <div className="vh-card w-full p-6 text-center">
                <button
                  type="button"
                  onClick={() => void speakPhrase(spokenSummary, lang, sarvamLive)}
                  className="mx-auto inline-flex h-20 w-20 items-center justify-center rounded-full bg-sky-600 text-white shadow-lg transition hover:bg-sky-500 active:scale-95"
                  aria-label={copy.replay}
                >
                  <Volume2 className="h-10 w-10" aria-hidden="true" />
                </button>

                <div className="mt-4 flex items-center justify-center gap-3 text-3xl font-black text-white">
                  {pending.symptom === "Diarrhoea" ? (
                    <Droplets className="h-10 w-10 text-sky-300" aria-hidden="true" />
                  ) : pending.symptom === "Fever + cough" ? (
                    <Wind className="h-10 w-10 text-amber-300" aria-hidden="true" />
                  ) : (
                    <Thermometer className="h-10 w-10 text-orange-300" aria-hidden="true" />
                  )}
                  <span>{pending.people}</span>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={handleConfirmSave}
                    aria-label={copy.yes}
                    className="flex min-h-28 flex-col items-center justify-center gap-1 rounded-3xl bg-emerald-600 p-4 text-white shadow-lg transition hover:bg-emerald-500 active:scale-95"
                  >
                    <Check className="h-14 w-14 stroke-[3]" aria-hidden="true" />
                    <span className="text-lg font-black">{copy.yes}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPending(null)}
                    aria-label={copy.retry}
                    className="flex min-h-28 flex-col items-center justify-center gap-1 rounded-3xl bg-red-600/85 p-4 text-white shadow-lg transition hover:bg-red-500 active:scale-95"
                  >
                    <RotateCcw className="h-12 w-12 stroke-[2.5]" aria-hidden="true" />
                    <span className="text-lg font-black">{copy.retry}</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* ONE HUGE MIC */}
                <button
                  type="button"
                  onClick={() => void handleBigMic()}
                  disabled={busy}
                  aria-label={isRecording ? "Stop" : meta.speak}
                  className={`inline-flex h-48 w-48 items-center justify-center rounded-full text-white transition active:scale-95 disabled:opacity-75 sm:h-56 sm:w-56 ${
                    isRecording ? "vh-mic-btn-listening" : "vh-mic-btn"
                  }`}
                >
                  {busy ? (
                    <Loader2 className="h-20 w-20 animate-spin" aria-hidden="true" />
                  ) : isRecording ? (
                    <Square className="h-16 w-16 fill-white" aria-hidden="true" />
                  ) : (
                    <Mic className="h-24 w-24 stroke-[2]" aria-hidden="true" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    void speakPhrase(copy.tapMicPrompt, lang, sarvamLive)
                  }
                  className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-2 text-lg font-black text-white transition hover:bg-white/10 active:scale-95"
                >
                  <Volume2 className="h-5 w-5 text-emerald-300" aria-hidden="true" />
                  <span>
                    {isRecording
                      ? `${String(seconds).padStart(2, "0")}s`
                      : meta.speak}
                  </span>
                </button>

                {/* Big icon-only quick tap dock */}
                <div className="mt-8 grid w-full grid-cols-4 gap-3">
                  <button
                    type="button"
                    onClick={() => void handleQuickSymptom("Fever")}
                    className="flex min-h-24 flex-col items-center justify-center gap-1.5 rounded-3xl border border-orange-400/40 bg-orange-950/45 p-2 text-orange-200 transition hover:bg-orange-900/50 active:scale-95"
                    aria-label={copy.fever}
                  >
                    <Thermometer className="h-9 w-9" aria-hidden="true" />
                    <span className="text-[11px] font-black">{copy.fever}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleQuickSymptom("Diarrhoea")}
                    className="flex min-h-24 flex-col items-center justify-center gap-1.5 rounded-3xl border border-sky-400/40 bg-sky-950/45 p-2 text-sky-200 transition hover:bg-sky-900/50 active:scale-95"
                    aria-label={copy.diarrhoea}
                  >
                    <Droplets className="h-9 w-9" aria-hidden="true" />
                    <span className="text-[11px] font-black">{copy.diarrhoea}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleQuickSymptom("Breathing trouble")}
                    className="flex min-h-24 flex-col items-center justify-center gap-1.5 rounded-3xl border border-amber-400/40 bg-amber-950/45 p-2 text-amber-200 transition hover:bg-amber-900/50 active:scale-95"
                    aria-label={copy.cough}
                  >
                    <Wind className="h-9 w-9" aria-hidden="true" />
                    <span className="text-[11px] font-black">{copy.cough}</span>
                  </button>

                  <a
                    href="tel:108"
                    className="flex min-h-24 flex-col items-center justify-center gap-1.5 rounded-3xl bg-red-600 p-2 text-white shadow-lg shadow-red-950/60 transition hover:bg-red-500 active:scale-95"
                    aria-label="Call 108"
                  >
                    <PhoneCall className="h-9 w-9" aria-hidden="true" />
                    <span className="text-sm font-black">108</span>
                  </a>
                </div>
              </>
            )}
          </>
        )}

        {screen === "emergency" && (
          <div className="vh-emergency-card w-full p-6 text-center">
            <button
              type="button"
              onClick={() =>
                void speakPhrase(copy.emergencyPrompt, lang, sarvamLive)
              }
              className="mx-auto inline-flex h-20 w-20 items-center justify-center rounded-full bg-red-600/30 text-red-100 ring-2 ring-red-400"
              aria-label={copy.replay}
            >
              <Volume2 className="h-10 w-10" aria-hidden="true" />
            </button>

            <a
              href="tel:108"
              className="mx-auto my-6 flex min-h-28 items-center justify-center gap-4 rounded-3xl bg-red-600 px-6 py-6 text-5xl font-black text-white shadow-[0_16px_44px_rgba(220,38,38,0.5)] transition hover:bg-red-500 active:scale-95"
            >
              <PhoneCall className="h-12 w-12" aria-hidden="true" />
              108
            </a>

            <button
              type="button"
              onClick={() => setScreen("speak")}
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-white/10 px-6 py-2 text-sm font-black text-white"
            >
              <X className="h-5 w-5" aria-hidden="true" />
              {copy.speakTab}
            </button>
          </div>
        )}

        {screen === "food" && (
          <div className="vh-card w-full p-5">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xl font-black text-emerald-300">
                <Salad className="h-7 w-7" aria-hidden="true" />
                {copy.wellness}
              </div>
              <button
                type="button"
                onClick={async () => {
                  const eng = WELLNESS_ITEMS.map(
                    (i) => `${i.title}: ${i.text}`
                  ).join(" ");
                  const text =
                    sarvamLive && meta.code !== "en-IN"
                      ? (await translateText(eng, "en-IN", meta.code).catch(() => ({
                          translated_text: eng,
                        }))).translated_text
                      : eng;
                  void speakPhrase(text, lang, sarvamLive);
                }}
                className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-white active:scale-95"
                aria-label={copy.replay}
              >
                <Volume2 className="h-6 w-6" aria-hidden="true" />
              </button>
            </div>
            <div className="space-y-2.5">
              {WELLNESS_ITEMS.map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-white/10 bg-[#07182c] p-3.5 text-sm"
                >
                  <div className="font-black text-emerald-200">{item.title}</div>
                  <p className="mb-0 mt-1 text-xs leading-relaxed text-[#dbeafe]">
                    {item.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {screen === "aid" && (
          <div className="vh-card w-full p-5">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xl font-black text-sky-300">
                <Bandage className="h-7 w-7" aria-hidden="true" />
                {copy.firstAid}
              </div>
              <button
                type="button"
                onClick={async () => {
                  const eng = FIRST_AID_ITEMS.map(
                    (i) => `${i.title}: ${i.text}`
                  ).join(" ");
                  const text =
                    sarvamLive && meta.code !== "en-IN"
                      ? (await translateText(eng, "en-IN", meta.code).catch(() => ({
                          translated_text: eng,
                        }))).translated_text
                      : eng;
                  void speakPhrase(text, lang, sarvamLive);
                }}
                className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-sky-600 text-white active:scale-95"
                aria-label={copy.replay}
              >
                <Volume2 className="h-6 w-6" aria-hidden="true" />
              </button>
            </div>
            <div className="space-y-2.5">
              {FIRST_AID_ITEMS.map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-white/10 bg-[#07182c] p-3.5 text-sm"
                >
                  <div className="font-black text-sky-200">{item.title}</div>
                  <p className="mb-0 mt-1 text-xs leading-relaxed text-[#dbeafe]">
                    {item.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Ultra-simple 4-icon bottom bar */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-[#07111f]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
        aria-label="Villager navigation"
      >
        <div className="mx-auto grid max-w-lg grid-cols-4 gap-1 px-2 py-2">
          {[
            { id: "speak" as const, icon: Mic, label: copy.speakTab, danger: false },
            { id: "emergency" as const, icon: PhoneCall, label: "108", danger: true },
            { id: "food" as const, icon: Salad, label: copy.foodTab, danger: false },
            { id: "aid" as const, icon: Bandage, label: copy.aidTab, danger: false },
          ].map(({ id, icon: Icon, label, danger }) => {
            const active = screen === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setScreen(id);
                  if (id === "emergency") {
                    void speakPhrase(copy.emergencyPrompt, lang, sarvamLive);
                  }
                }}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-black transition active:scale-95 ${
                  active
                    ? danger
                      ? "bg-red-600 text-white"
                      : "bg-emerald-600/25 text-emerald-300 ring-1 ring-emerald-400/50"
                    : danger
                      ? "text-red-300"
                      : "text-[#a9c3e8]"
                }`}
              >
                <Icon className="h-6 w-6" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Mic,
  PhoneCall,
  PhoneIncoming,
  PhoneMissed,
  RotateCcw,
  ShieldAlert,
  Square,
  Volume2,
} from "lucide-react";
import { LANGUAGE_CONFIG } from "@/lib/data";
import {
  EMERGENCY_REPLIES,
  isEmergencyMessage,
  resolveSpokenLanguage,
} from "@/lib/language-replies";
import {
  aggregateVillage,
  evaluateTier,
  findDuplicateReport,
  isEmergencySymptom,
  parseReportText,
  tierColor,
} from "@/lib/triage";
import type {
  HealthReport,
  LanguageName,
  ReportInput,
  SarvamLangCode,
} from "@/lib/types";
import {
  analyzeWithBrain,
  normalizeRecordingMime,
  pickAudioMimeType,
  playBase64Audio,
  primeMobileAudio,
  synthesizeSpeech,
  transcribeAudio,
  translateText,
} from "@/lib/voice-client";

interface VoiceAgentPanelProps {
  sarvamLive: boolean | null;
  reports: HealthReport[];
  onSaveReport: (report: HealthReport) => void;
  onDuplicateFound: () => void;
  onEmergencyDetected: (
    spokenEmergencyText?: string,
    detectedLang?: LanguageName
  ) => void;
  onUseCallReport: (transcript: string) => void;
  onGoToQueue: () => void;
  onToast: (message: string) => void;
}

type FlowStep = "start" | "ringing" | "language" | "speak" | "queued";

const FLOW_STEPS: Array<{ id: FlowStep; label: string }> = [
  { id: "start", label: "Missed Call" },
  { id: "ringing", label: "Callback Ringing" },
  { id: "language", label: "Press 1–4" },
  { id: "speak", label: "Speak Report" },
  { id: "queued", label: "ASHA Queue" },
];

const KEYPAD_LANGS: Array<{
  digit: string;
  lang: LanguageName;
  native: string;
  greeting: string;
  sampleCall: string;
  replyAck: string;
}> = [
  {
    digit: "1",
    lang: "Telugu",
    native: "తెలుగు",
    greeting:
      "నమస్కారం. విలేజ్ హెల్త్. మీ గ్రామం, సమస్య, ఎంత మంది, ఎన్ని ఇళ్లు చెప్పండి.",
    sampleCall:
      "నల్గొండలో 5 మందికి జ్వరం మరియు దగ్గు, 3 ఇళ్లు, చాలా మంది పాఠశాల పిల్లలు గైర్హాజరు.",
    replyAck:
      "ధన్యవాదాలు. మీ నివేదిక ఆశా కార్యకర్త తనిఖీ జాబితాలోకి చేర్చబడింది. ఛాతీ నొప్పి లేదా శ్వాస ఇబ్బంది ఉంటే వెంటనే 108 కు కాల్ చేయండి.",
  },
  {
    digit: "2",
    lang: "Hindi",
    native: "हिन्दी",
    greeting:
      "नमस्ते। विलेज हेल्थ। अपना गांव, समस्या, कितने लोग और कितने घर हैं, बोलिए।",
    sampleCall:
      "नलगोंडा में 5 लोगों को बुखार और खांसी है, 3 घर, कई स्कूल के बच्चे अनुपस्थित हैं।",
    replyAck:
      "धन्यवाद। आपकी रिपोर्ट आशा कार्यकर्ता की जांच सूची में भेज दी गई है। छाती में दर्द या सांस की तकलीफ हो तो तुरंत 108 पर कॉल करें।",
  },
  {
    digit: "3",
    lang: "Marathi",
    native: "मराठी",
    greeting:
      "नमस्कार. व्हिलेज हेल्थ. तुमचे गाव, त्रास, किती लोक आणि किती घरे आहेत ते सांगा.",
    sampleCall:
      "नलगोंडामध्ये 5 लोकांना ताप आणि खोकला आहे, 3 घरे, अनेक शाळेची मुले गैरहजर आहेत.",
    replyAck:
      "धन्यवाद. तुमची माहिती आशा कार्यकर्तीच्या तपासणी यादीत पाठवली आहे. छातीत दुखत असल्यास किंवा श्वास घेण्यास त्रास झाल्यास लगेच 108 वर कॉल करा.",
  },
  {
    digit: "4",
    lang: "English",
    native: "English",
    greeting:
      "Namaste. Village Health. Please tell your village, symptom, how many people, and how many houses.",
    sampleCall:
      "Nalgonda, 5 people fever and cough, 3 houses, many school children absent.",
    replyAck:
      "Thank you. Your report has been added to the ASHA verification queue. Call 108 immediately for chest pain or breathing trouble.",
  },
];

interface CallTurn {
  role: "agent" | "caller";
  text: string;
  lang: LanguageName;
}

export function VoiceAgentPanel({
  sarvamLive,
  reports,
  onSaveReport,
  onDuplicateFound,
  onEmergencyDetected,
  onUseCallReport,
  onGoToQueue,
  onToast,
}: VoiceAgentPanelProps) {
  const [step, setStep] = useState<FlowStep>("start");
  const [selectedLang, setSelectedLang] = useState<LanguageName | "auto">("auto");
  const [activeLang, setActiveLang] = useState<LanguageName>("Telugu");
  const [transcript, setTranscript] = useState<CallTurn[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [lastAgentReply, setLastAgentReply] = useState<{
    text: string;
    lang: LanguageName;
  } | null>(null);
  const [savedReport, setSavedReport] = useState<HealthReport | null>(null);
  const [lastCallerText, setLastCallerText] = useState<string>("");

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

  async function speakInLanguage(text: string, lang: LanguageName) {
    setLastAgentReply({ text, lang });
    if (!sarvamLive) {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        try {
          window.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(text);
          u.lang = LANGUAGE_CONFIG[lang].code;
          u.rate = 0.94;
          window.speechSynthesis.speak(u);
        } catch {
          // Ignore fallback errors
        }
      }
      return;
    }

    try {
      const code = LANGUAGE_CONFIG[lang].code;
      const tts = await synthesizeSpeech(text, code);
      await playBase64Audio(tts.audioBase64, tts.mimeType);
    } catch {
      onToast("Reply ready — tap Listen to replay audio.");
    }
  }

  function handleGiveMissedCall() {
    primeMobileAudio();
    setTranscript([]);
    setSavedReport(null);
    setLastAgentReply(null);
    setSelectedLang("auto");
    setStep("ringing");
  }

  function handleAnswerCall() {
    primeMobileAudio();
    const intro =
      "Namaste, Village Health callback. Press 1 for Telugu, 2 for Hindi, 3 for Marathi, 4 for English, or auto-detect your voice.";
    setTranscript([{ role: "agent", text: intro, lang: "English" }]);
    setStep("language");
    void speakInLanguage(intro, "English");
  }

  function handleKeypadSelect(choice: LanguageName | "auto") {
    primeMobileAudio();
    setSelectedLang(choice);
    if (choice === "auto") {
      const msg =
        "Auto-detect enabled. Please speak directly in Telugu, Hindi, Marathi, or English.";
      setTranscript((prev) => [
        ...prev,
        { role: "agent", text: msg, lang: "English" },
      ]);
      setStep("speak");
      void speakInLanguage(msg, "English");
      return;
    }

    const entry = KEYPAD_LANGS.find((k) => k.lang === choice)!;
    setActiveLang(choice);
    setTranscript((prev) => [
      ...prev,
      {
        role: "agent",
        text: `[Pressed ${entry.digit} · ${entry.lang}] ${entry.greeting}`,
        lang: choice,
      },
    ]);
    setStep("speak");
    void speakInLanguage(entry.greeting, choice);
  }

  async function processCallerStatement(
    rawText: string,
    detectedLang: LanguageName
  ) {
    setBusy("Understanding report & replying in same language…");
    setLastCallerText(rawText);
    setActiveLang(detectedLang);
    setTranscript((prev) => [
      ...prev,
      { role: "caller", text: rawText, lang: detectedLang },
    ]);

    try {
      const detectedCode = LANGUAGE_CONFIG[detectedLang].code;
      let englishVersion = rawText;

      if (sarvamLive && detectedCode !== "en-IN") {
        try {
          const tr = await translateText(rawText, "auto", "en-IN");
          englishVersion = tr.translated_text;
        } catch {
          englishVersion = rawText;
        }
      }

      const parsedEn = parseReportText(englishVersion);
      const parsedRaw = parseReportText(rawText);

      let village = parsedEn.village ?? parsedRaw.village ?? "Nalgonda";
      let symptom = parsedEn.symptom ?? parsedRaw.symptom ?? "Fever + cough";
      let people = parsedEn.people ?? parsedRaw.people ?? 5;
      let houses = parsedEn.houses ?? parsedRaw.houses ?? 3;
      let context =
        parsedEn.context ?? parsedRaw.context ?? "Many school children absent";
      let severity = Boolean(parsedEn.severity ?? parsedRaw.severity);
      let brainCareAnswer: string | null = null;
      let isEmergency =
        isEmergencySymptom(symptom) || isEmergencyMessage(`${rawText} ${englishVersion}`);

      if (sarvamLive) {
        try {
          const br = await analyzeWithBrain(
            detectedLang !== "English"
              ? `${rawText}${englishVersion !== rawText ? `\n(English reference: ${englishVersion})` : ""}`
              : englishVersion,
            detectedLang
          );
          if (br.extracted.village) village = br.extracted.village;
          if (br.extracted.symptom) symptom = br.extracted.symptom;
          if (br.extracted.people) people = br.extracted.people;
          if (br.extracted.houses) houses = br.extracted.houses;
          if (br.extracted.context) context = br.extracted.context;
          if (typeof br.extracted.severity === "boolean") {
            severity = br.extracted.severity;
          }
          brainCareAnswer = br.careAnswer;
          if (br.intent === "emergency" || isEmergencySymptom(symptom)) {
            isEmergency = true;
          }
        } catch {
          // Keep deterministic extraction
        }
      }

      const langMeta =
        KEYPAD_LANGS.find((k) => k.lang === detectedLang) ?? KEYPAD_LANGS[3];
      const replyText = isEmergency
        ? brainCareAnswer ?? EMERGENCY_REPLIES[detectedLang]
        : brainCareAnswer ?? langMeta.replyAck;

      setTranscript((prev) => [
        ...prev,
        { role: "agent", text: replyText, lang: detectedLang },
      ]);

      if (isEmergency) {
        onEmergencyDetected(replyText, detectedLang);
        return;
      }

      void speakInLanguage(replyText, detectedLang);

      const reportInput: ReportInput = {
        village,
        symptom,
        people: Math.max(1, people),
        houses: Math.max(1, houses),
        reporter: "Villager",
        context,
        severity,
        rawTranscript: rawText,
        translatedTranscript:
          englishVersion !== rawText ? englishVersion : undefined,
        sourceLang: detectedCode,
        sourceChannel: "phone",
      };

      const dup = findDuplicateReport(reportInput, reports);
      if (dup) {
        onDuplicateFound();
        setSavedReport(dup);
        setStep("queued");
        return;
      }

      const draft: HealthReport = {
        ...reportInput,
        id: `phone-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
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

      const agg = aggregateVillage(village, [...reports, draft]);
      const triage = evaluateTier(reportInput, agg);
      const finalized: HealthReport = {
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
      };

      onSaveReport(finalized);
      setSavedReport(finalized);
      setStep("queued");
    } finally {
      setBusy(null);
    }
  }

  async function handleSampleSpokenReport() {
    primeMobileAudio();
    const targetLang: LanguageName =
      selectedLang === "auto" ? activeLang : selectedLang;
    const entry =
      KEYPAD_LANGS.find((k) => k.lang === targetLang) ?? KEYPAD_LANGS[0];
    await processCallerStatement(entry.sampleCall, entry.lang);
  }

  async function handleRecordCallVoice() {
    primeMobileAudio();
    if (busy) return;
    if (isRecording) {
      recorderRef.current?.stop();
      return;
    }

    if (!sarvamLive) {
      await handleSampleSpokenReport();
      return;
    }

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      await handleSampleSpokenReport();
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
        setIsRecording(false);

        if (blob.size > 0) {
          void (async () => {
            setBusy("Transcribing call with Sarvam Saaras…");
            try {
              const langCode: SarvamLangCode | "unknown" =
                selectedLang === "auto"
                  ? "unknown"
                  : LANGUAGE_CONFIG[selectedLang].code;
              const stt = await transcribeAudio(
                blob,
                langCode,
                `phone-agent.${clean.extension}`
              );
              const spoken = stt.transcript.trim();
              if (!spoken) {
                onToast(
                  "No speech heard — try again or tap Simulate Demo Report."
                );
                return;
              }
              const detected =
                selectedLang === "auto"
                  ? resolveSpokenLanguage(spoken, stt.language_code, activeLang)
                  : resolveSpokenLanguage(spoken, stt.language_code, selectedLang);
              await processCallerStatement(spoken, detected);
            } catch (err) {
              onToast(
                err instanceof Error
                  ? err.message
                  : "Could not transcribe call audio."
              );
            } finally {
              setBusy(null);
            }
          })();
        }
      };

      recorder.start();
      setIsRecording(true);
    } catch {
      onToast(
        "Mic blocked — tap Simulate Demo Report to complete the Demo Call."
      );
    }
  }

  function handleResetFlow() {
    setStep("start");
    setTranscript([]);
    setSavedReport(null);
    setLastAgentReply(null);
    setBusy(null);
  }

  const currentIdx = FLOW_STEPS.findIndex((s) => s.id === step);

  return (
    <div className="rounded-2xl border border-violet-400/30 bg-[linear-gradient(150deg,rgba(46,16,101,0.45),rgba(7,24,44,0.92))] p-4">
      {/* Header + clear DEMO CALL badge */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="m-0 flex items-center gap-2 text-base font-black text-white">
            <PhoneIncoming
              className="h-4 w-4 text-violet-300"
              aria-hidden="true"
            />
            Missed Call Phone Agent
          </h3>
          <p className="mb-0 mt-1 text-xs font-extrabold tracking-wide text-emerald-300">
            No app, no internet, no reading.
          </p>
        </div>
        <span className="rounded-full border border-amber-400/70 bg-amber-950/85 px-3 py-1 text-[10px] font-black tracking-wider text-amber-200">
          DEMO CALL · NOT A REAL LINE
        </span>
      </div>

      {/* 5-step progress flow */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5 pb-1">
        {FLOW_STEPS.map((s, idx) => {
          const isDone = idx < currentIdx;
          const isActive = idx === currentIdx;
          return (
            <div key={s.id} className="flex items-center gap-1.5">
              <span
                className={`rounded-xl border px-2.5 py-1 text-[11px] font-extrabold transition ${
                  isActive
                    ? "border-emerald-400 bg-emerald-600/30 text-emerald-100"
                    : isDone
                      ? "border-emerald-500/40 bg-emerald-950/40 text-emerald-300"
                      : "border-white/10 bg-white/5 text-[#a9c3e8]"
                }`}
              >
                {idx + 1}. {s.label}
              </span>
              {idx < FLOW_STEPS.length - 1 && (
                <ArrowRight
                  className="h-3 w-3 shrink-0 text-violet-300/60"
                  aria-hidden="true"
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Step 1: One big unmistakable button — zero number typing confusion */}
      {step === "start" && (
        <div className="vh-enter-snap mt-3 rounded-2xl border border-white/10 bg-black/25 p-5 text-center">
          <p className="m-0 text-xs leading-relaxed text-[#dbeafe]">
            Tap once to simulate a villager giving a ₹0 missed call to{" "}
            <strong className="font-mono text-white">+91 1800-XXX-XXXX</strong>{" "}
            (Samvaad placeholder).
          </p>
          <button
            type="button"
            onClick={handleGiveMissedCall}
            className="mx-auto mt-4 flex min-h-16 w-full max-w-md items-center justify-center gap-3 rounded-2xl bg-violet-600 px-6 py-4 text-lg font-black text-white shadow-[0_14px_34px_rgba(124,58,237,0.45)] transition hover:bg-violet-500 active:scale-[0.98]"
          >
            <PhoneMissed className="h-6 w-6" aria-hidden="true" />
            Give Missed Call (Demo Call)
          </button>
          <p className="mb-0 mt-2.5 text-[11px] font-semibold text-amber-200/90">
            No phone number required · Simulated callback right inside this screen
          </p>
        </div>
      )}

      {/* Step 2: Callback Ringing screen */}
      {step === "ringing" && (
        <div className="vh-enter-snap mt-3 rounded-2xl border-2 border-emerald-400/60 bg-emerald-950/45 p-5 text-center">
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-950/70 px-2.5 py-0.5 text-[10px] font-black text-amber-200">
            DEMO CALL · ₹0 MISSED CALL LOGGED
          </span>
          <div className="mx-auto mt-3 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/20 ring-4 ring-emerald-400/30">
            <PhoneCall
              className="h-8 w-8 animate-bounce text-emerald-300"
              aria-hidden="true"
            />
          </div>
          <div className="mt-3 text-lg font-black text-white">
            Callback Ringing…
          </div>
          <p className="mb-0 mt-0.5 text-xs text-emerald-100/85">
            Village Health calling back villager (+91 1800-XXX-XXXX)
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={handleAnswerCall}
              className="inline-flex min-h-14 items-center gap-2 rounded-full bg-emerald-600 px-8 py-3 text-base font-black text-white shadow-[0_12px_28px_rgba(16,185,129,0.4)] transition hover:bg-emerald-500 active:scale-95"
            >
              <PhoneCall className="h-5 w-5" aria-hidden="true" />
              Answer Call
            </button>
            <button
              type="button"
              onClick={handleResetFlow}
              className="inline-flex min-h-14 items-center rounded-full border border-white/15 bg-white/5 px-5 py-3 text-xs font-extrabold text-[#dbeafe] hover:bg-white/10"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Keypad Language Select (1 Telugu, 2 Hindi, 3 Marathi, 4 English) */}
      {step === "language" && (
        <div className="vh-enter-snap mt-3 rounded-2xl border border-white/10 bg-[#050f1d] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-black uppercase tracking-wider text-violet-300">
              Demo Call Connected · Choose language on keypad
            </div>
            <span className="rounded-full bg-emerald-600/25 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
              Live
            </span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            {KEYPAD_LANGS.map((k) => (
              <button
                key={k.digit}
                type="button"
                onClick={() => handleKeypadSelect(k.lang)}
                className="flex min-h-16 flex-col items-center justify-center rounded-2xl border border-white/15 bg-white/5 px-3 py-2 text-center transition hover:border-emerald-400 hover:bg-emerald-600/20 active:scale-95"
              >
                <span className="text-[11px] font-black text-emerald-300">
                  Press {k.digit}
                </span>
                <span className="text-base font-black text-white">
                  {k.native}
                  {k.lang !== "English" ? ` · ${k.lang}` : ""}
                </span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => handleKeypadSelect("auto")}
            className="mt-2.5 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-violet-400/40 bg-violet-950/45 px-4 py-2 text-xs font-extrabold text-violet-100 transition hover:bg-violet-900/50 active:scale-[0.98]"
          >
            Auto-detect spoken language (speak directly)
          </button>
        </div>
      )}

      {/* Step 4: Speak Report */}
      {step === "speak" && (
        <div className="vh-enter-snap mt-3 space-y-3 rounded-2xl border border-white/10 bg-[#050f1d] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-black text-white">
              Language:{" "}
              <span className="text-emerald-300">
                {selectedLang === "auto"
                  ? "Auto-detect (speak any)"
                  : selectedLang}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setStep("language")}
              className="rounded-full bg-[#12365e] px-3 py-1 text-[10px] font-extrabold text-[#dbeafe] hover:bg-[#194678]"
            >
              Change key (1–4)
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={Boolean(busy)}
              onClick={() => void handleRecordCallVoice()}
              className={`inline-flex min-h-14 flex-1 items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-black text-white transition active:scale-[0.98] disabled:opacity-60 ${
                isRecording
                  ? "bg-red-600 hover:bg-red-500"
                  : "bg-emerald-600 hover:bg-emerald-500"
              }`}
            >
              {busy ? (
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              ) : isRecording ? (
                <Square className="h-4 w-4 fill-white" aria-hidden="true" />
              ) : (
                <Mic className="h-5 w-5" aria-hidden="true" />
              )}
              {busy ? busy : isRecording ? "Stop Speaking" : "Speak Report"}
            </button>

            <button
              type="button"
              disabled={Boolean(busy) || isRecording}
              onClick={() => void handleSampleSpokenReport()}
              className="inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl border border-violet-400/45 bg-violet-950/60 px-4 py-3 text-xs font-extrabold text-violet-100 transition hover:bg-violet-900/60 active:scale-[0.98] disabled:opacity-60"
            >
              Simulate Demo Report (
              {selectedLang === "auto" ? activeLang : selectedLang})
            </button>
          </div>
        </div>
      )}

      {/* Step 5: Added to ASHA Queue */}
      {step === "queued" && savedReport && (
        <div className="vh-enter-snap mt-3 rounded-2xl border border-emerald-400/45 bg-emerald-950/35 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-black text-emerald-200">
              <CheckCircle2
                className="h-5 w-5 text-emerald-400"
                aria-hidden="true"
              />
              Demo Call Sent to ASHA Queue
            </div>
            <span
              className="rounded-full px-2.5 py-0.5 text-[11px] font-black text-slate-950"
              style={{ backgroundColor: tierColor(savedReport.tier) }}
            >
              {savedReport.tier}
            </span>
          </div>
          <p className="mb-0 mt-1.5 text-xs text-emerald-50">
            <strong>{savedReport.village}</strong> · {savedReport.symptom} ·{" "}
            {savedReport.people} people · {savedReport.houses} houses · Reply
            language: <strong>{activeLang}</strong>
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onGoToQueue}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-emerald-500 active:scale-95"
            >
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              Open ASHA Queue
            </button>
            {lastCallerText && (
              <button
                type="button"
                onClick={() => onUseCallReport(lastCallerText)}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#12365e] px-4 py-2 text-xs font-extrabold text-[#dbeafe] transition hover:bg-[#194678]"
              >
                Load into Form
              </button>
            )}
            <button
              type="button"
              onClick={handleResetFlow}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-white/10"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              New Demo Call
            </button>
          </div>
        </div>
      )}

      {/* Call transcript + replay voice reply */}
      {transcript.length > 0 && (
        <div className="mt-3 space-y-2 rounded-2xl border border-white/10 bg-[#050f1d] p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#a9c3e8]">
              Demo Call transcript ({activeLang})
            </span>
            {lastAgentReply && (
              <button
                type="button"
                onClick={() =>
                  void speakInLanguage(lastAgentReply.text, lastAgentReply.lang)
                }
                className="inline-flex min-h-7 items-center gap-1 rounded-full bg-[#12365e] px-2.5 py-1 text-[10px] font-bold text-[#dbeafe] hover:bg-[#194678]"
              >
                <Volume2 className="h-3 w-3" aria-hidden="true" />
                Listen
              </button>
            )}
          </div>
          {transcript.map((turn, i) => (
            <div
              key={i}
              className={`rounded-xl px-3 py-2 text-xs leading-relaxed ${
                turn.role === "agent"
                  ? "border border-violet-500/30 bg-violet-950/40 text-violet-100"
                  : "border border-emerald-500/30 bg-emerald-950/35 text-emerald-100"
              }`}
            >
              <span className="mr-1.5 text-[10px] font-black uppercase tracking-wider opacity-80">
                {turn.role === "agent"
                  ? "Village Health"
                  : `Caller (${turn.lang})`}
                :
              </span>
              {turn.text}
            </div>
          ))}
        </div>
      )}

      <div className="mt-3 flex items-start gap-2 rounded-xl border border-white/10 bg-black/20 p-2.5 text-[11px] leading-relaxed text-[#a9c3e8]">
        <ShieldAlert
          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300"
          aria-hidden="true"
        />
        <span>
          <strong>Demo Call only:</strong> Simulated missed-call telephony
          powered by Sarvam Saaras + Mayura + 105B + Bulbul. Wire a Samvaad
          number later for real PSTN calls. Safety: no medicine name, no dose,
          no cure promise; chest pain / breathing trouble triggers 108.
        </span>
      </div>
    </div>
  );
}

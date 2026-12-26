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
  Radio,
  RotateCcw,
  ShieldAlert,
  Square,
  Volume2,
} from "lucide-react";
import { LANGUAGE_CONFIG } from "@/lib/data";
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
  onEmergencyDetected: (spokenEmergencyText?: string) => void;
  onUseCallReport: (transcript: string) => void;
  onGoToQueue: () => void;
  onToast: (message: string) => void;
}

type FlowStep = "enter" | "missed" | "ringing" | "speak" | "queued";

const FLOW_STEPS: Array<{ id: FlowStep; label: string }> = [
  { id: "enter", label: "Enter Number" },
  { id: "missed", label: "Missed Call" },
  { id: "ringing", label: "Callback Ringing" },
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

function langFromCode(code: string | null | undefined): LanguageName {
  if (!code) return "English";
  if (code.startsWith("te")) return "Telugu";
  if (code.startsWith("hi")) return "Hindi";
  if (code.startsWith("mr")) return "Marathi";
  return "English";
}

function formatMaskedNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(-10);
  if (digits.length < 4) return "+91 XXXXX XXXXX";
  return `+91 ${digits.slice(0, 2)}XXX XX${digits.slice(-3)}`;
}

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
  const [step, setStep] = useState<FlowStep>("enter");
  const [phoneInput, setPhoneInput] = useState("9848000108");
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
  const stepTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (stepTimerRef.current) clearTimeout(stepTimerRef.current);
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
    const digits = phoneInput.replace(/\D/g, "");
    if (digits.length < 10) {
      onToast("Enter a 10-digit demo phone number to simulate a missed call.");
      return;
    }
    setTranscript([]);
    setSavedReport(null);
    setSelectedLang("auto");
    setLastAgentReply(null);
    setStep("missed");

    if (stepTimerRef.current) clearTimeout(stepTimerRef.current);
    stepTimerRef.current = setTimeout(() => {
      setStep("ringing");
    }, 1500);
  }

  function handleAnswerCall() {
    primeMobileAudio();
    if (stepTimerRef.current) clearTimeout(stepTimerRef.current);
    setStep("speak");
    const intro =
      "Namaste, Village Health callback. Press 1 Telugu, 2 Hindi, 3 Marathi, 4 English — or just speak in your language.";
    setTranscript([{ role: "agent", text: intro, lang: "English" }]);
    void speakInLanguage(intro, "English");
  }

  function handleKeypadSelect(choice: LanguageName | "auto") {
    primeMobileAudio();
    setSelectedLang(choice);
    if (choice === "auto") {
      const msg =
        "Auto-detect on. Speak directly in Telugu, Hindi, Marathi, or English.";
      setTranscript((prev) => [
        ...prev,
        { role: "agent", text: msg, lang: "English" },
      ]);
      void speakInLanguage(msg, "English");
      return;
    }

    const entry = KEYPAD_LANGS.find((k) => k.lang === choice)!;
    setActiveLang(choice);
    setTranscript((prev) => [
      ...prev,
      {
        role: "agent",
        text: `[Key ${entry.digit}] ${entry.greeting}`,
        lang: choice,
      },
    ]);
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
      let isEmergency = isEmergencySymptom(symptom);

      if (sarvamLive) {
        try {
          const br = await analyzeWithBrain(englishVersion, detectedLang);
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
        ? brainCareAnswer ??
          "Emergency. Sit down. Do not walk. Call 108 now."
        : brainCareAnswer ?? langMeta.replyAck;

      setTranscript((prev) => [
        ...prev,
        { role: "agent", text: replyText, lang: detectedLang },
      ]);

      if (isEmergency) {
        onEmergencyDetected(replyText);
        return;
      }

      // Auto-speak reply in the same language
      void speakInLanguage(replyText, detectedLang);

      // Build and save report straight into the live ASHA Queue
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
                onToast("No speech heard — try again or tap Simulate Spoken Call.");
                return;
              }
              const detected =
                selectedLang === "auto"
                  ? langFromCode(stt.language_code)
                  : selectedLang;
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
      onToast("Mic blocked — tap Simulate Spoken Call to test the callback flow.");
    }
  }

  function handleResetFlow() {
    if (stepTimerRef.current) clearTimeout(stepTimerRef.current);
    setStep("enter");
    setTranscript([]);
    setSavedReport(null);
    setLastAgentReply(null);
    setBusy(null);
  }

  const currentIdx = FLOW_STEPS.findIndex((s) => s.id === step);

  return (
    <div className="rounded-2xl border border-violet-400/30 bg-[linear-gradient(150deg,rgba(46,16,101,0.45),rgba(7,24,44,0.92))] p-4">
      {/* Header + story tagline */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="m-0 flex items-center gap-2 text-base font-black text-white">
            <PhoneIncoming
              className="h-4 w-4 text-violet-300"
              aria-hidden="true"
            />
            Missed Call Phone Agent (Demo)
          </h3>
          <p className="mb-0 mt-1 text-xs font-extrabold tracking-wide text-emerald-300">
            No app, no internet, no reading.
          </p>
          <p className="mb-0 mt-0.5 text-xs leading-relaxed text-violet-100/80">
            Villager gives a missed call → system calls back → pick language by
            keypad (1–4) or auto-detect speech → reply in same language → sent
            to ASHA queue.
          </p>
        </div>
        <span className="rounded-full border border-violet-400/50 bg-violet-950/80 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide text-violet-200">
          DEMO · SAMVAAD
        </span>
      </div>

      {/* Exact 5-step flow indicator */}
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

      {/* Step 1: Enter Number */}
      {step === "enter" && (
        <div className="mt-3 rounded-2xl border border-white/10 bg-black/25 p-3.5">
          <label
            htmlFor="vh-missed-phone"
            className="text-[10px] font-extrabold uppercase tracking-wider text-violet-300"
          >
            Enter villager phone number (demo only — not stored)
          </label>
          <div className="mt-1.5 flex flex-wrap gap-2">
            <div className="flex min-w-[190px] flex-1 items-center rounded-xl border border-[#2a4d77] bg-[#07182c] px-3">
              <span className="mr-2 font-mono text-sm font-bold text-[#a9c3e8]">
                +91
              </span>
              <input
                id="vh-missed-phone"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={phoneInput}
                onChange={(e) =>
                  setPhoneInput(e.target.value.replace(/\D/g, "").slice(0, 10))
                }
                placeholder="9848000108"
                className="w-full bg-transparent py-2.5 font-mono text-base font-bold text-white outline-none"
              />
            </div>
            <button
              type="button"
              onClick={handleGiveMissedCall}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-violet-500 active:scale-[0.98]"
            >
              <PhoneMissed className="h-4 w-4" aria-hidden="true" />
              Give Missed Call
            </button>
          </div>
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#a9c3e8]">
            <span>
              Toll-free placeholder:{" "}
              <strong className="font-mono text-white">+91 1800-XXX-XXXX</strong>
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-950/50 px-2.5 py-0.5 text-[10px] font-bold text-amber-200">
              <Radio className="h-3 w-3" aria-hidden="true" />
              ₹0 missed call
            </span>
          </div>
        </div>
      )}

      {/* Step 2: Missed Call Logged */}
      {step === "missed" && (
        <div className="mt-3 rounded-2xl border border-amber-400/40 bg-amber-950/35 p-4 text-center">
          <PhoneMissed
            className="mx-auto h-8 w-8 animate-pulse text-amber-300"
            aria-hidden="true"
          />
          <div className="mt-2 text-sm font-black text-white">
            Missed call received from {formatMaskedNumber(phoneInput)}
          </div>
          <p className="mb-0 mt-1 text-xs text-amber-100/80">
            Call dropped safely at ₹0 cost. Starting callback…
          </p>
        </div>
      )}

      {/* Step 3: Callback Ringing */}
      {step === "ringing" && (
        <div className="mt-3 rounded-2xl border border-emerald-400/50 bg-emerald-950/40 p-4 text-center">
          <PhoneCall
            className="mx-auto h-9 w-9 animate-bounce text-emerald-300"
            aria-hidden="true"
          />
          <div className="mt-2 text-base font-black text-white">
            Callback ringing…
          </div>
          <p className="mb-0 mt-0.5 text-xs text-emerald-100/85">
            Village Health calling {formatMaskedNumber(phoneInput)}
          </p>
          <button
            type="button"
            onClick={handleAnswerCall}
            className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-emerald-600 px-6 py-2.5 text-sm font-black text-white shadow-lg transition hover:bg-emerald-500 active:scale-95"
          >
            <PhoneCall className="h-4 w-4" aria-hidden="true" />
            Answer Call
          </button>
        </div>
      )}

      {/* Step 4: Keypad / Auto-detect + Speak Report */}
      {step === "speak" && (
        <div className="mt-3 space-y-3 rounded-2xl border border-white/10 bg-[#050f1d] p-3.5">
          <div>
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-violet-300">
              Select language by keypad (or auto-detect spoken language)
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
              {KEYPAD_LANGS.map((k) => {
                const active = selectedLang === k.lang;
                return (
                  <button
                    key={k.digit}
                    type="button"
                    onClick={() => handleKeypadSelect(k.lang)}
                    className={`flex min-h-12 flex-col items-center justify-center rounded-xl border px-2 py-1.5 text-center transition active:scale-95 ${
                      active
                        ? "border-emerald-400 bg-emerald-600/30 text-white"
                        : "border-white/10 bg-white/5 text-[#dbeafe] hover:bg-white/10"
                    }`}
                  >
                    <span className="text-[10px] font-black text-emerald-300">
                      Press {k.digit}
                    </span>
                    <span className="text-xs font-extrabold">{k.native}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => handleKeypadSelect("auto")}
                className={`col-span-2 flex min-h-12 flex-col items-center justify-center rounded-xl border px-2 py-1.5 text-center transition active:scale-95 sm:col-span-1 ${
                  selectedLang === "auto"
                    ? "border-violet-400 bg-violet-600/30 text-white"
                    : "border-white/10 bg-white/5 text-[#dbeafe] hover:bg-white/10"
                }`}
              >
                <span className="text-[10px] font-black text-violet-300">
                  Auto
                </span>
                <span className="text-xs font-extrabold">Speak any</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={Boolean(busy)}
              onClick={() => void handleRecordCallVoice()}
              className={`inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-extrabold text-white transition active:scale-[0.98] disabled:opacity-60 ${
                isRecording
                  ? "bg-red-600 hover:bg-red-500"
                  : "bg-emerald-600 hover:bg-emerald-500"
              }`}
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : isRecording ? (
                <Square className="h-4 w-4 fill-white" aria-hidden="true" />
              ) : (
                <Mic className="h-4 w-4" aria-hidden="true" />
              )}
              {busy
                ? busy
                : isRecording
                  ? "Stop Speaking"
                  : "Speak Report"}
            </button>

            <button
              type="button"
              disabled={Boolean(busy) || isRecording}
              onClick={() => void handleSampleSpokenReport()}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-violet-400/40 bg-violet-950/60 px-4 py-2.5 text-xs font-extrabold text-violet-100 transition hover:bg-violet-900/60 active:scale-[0.98] disabled:opacity-60"
            >
              Simulate Spoken Call (
              {selectedLang === "auto" ? activeLang : selectedLang})
            </button>
          </div>
        </div>
      )}

      {/* Step 5: Added to ASHA Queue */}
      {step === "queued" && savedReport && (
        <div className="mt-3 rounded-2xl border border-emerald-400/45 bg-emerald-950/35 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-black text-emerald-200">
              <CheckCircle2 className="h-5 w-5 text-emerald-400" aria-hidden="true" />
              Sent to ASHA Queue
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
              New Missed Call
            </button>
          </div>
        </div>
      )}

      {/* Live call transcript + replay last voice reply */}
      {transcript.length > 0 && (
        <div className="mt-3 space-y-2 rounded-2xl border border-white/10 bg-[#050f1d] p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#a9c3e8]">
              Callback transcript ({activeLang})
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
                {turn.role === "agent" ? "Village Health" : `Caller (${turn.lang})`}:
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
          <strong>Demo mode notice:</strong> Simulated missed-call telephony
          using the live Sarvam Saaras + Mayura + 105B + Bulbul stack. Connect a
          Samvaad inbound/outbound number later for real PSTN calls. Safety: no
          medicine name, no dose, no cure promise; chest pain / breathing
          trouble triggers 108.
        </span>
      </div>
    </div>
  );
}

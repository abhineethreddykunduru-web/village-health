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
  detectLanguageFromText,
  EMERGENCY_REPLIES,
  getPersonalCareReply,
  GREETING_REPLIES,
  isEmergencyMessage,
  isGreetingMessage,
  isNegationOrNoIllnessMessage,
  isNonOutbreakPersonalMessage,
  isPersonalCareMessage,
  localizeMsg,
  MISSING_COUNTS_REPLIES,
  NO_ILLNESS_REPLIES,
  resolveSpokenLanguage,
} from "@/lib/language-replies";
import { UI_TEXT } from "@/lib/ui-i18n";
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
  acquireMicStream,
  analyzeWithBrain,
  createSilenceDetector,
  muteMicStream,
  normalizeRecordingMime,
  pickAudioMimeType,
  playBase64Audio,
  primeMobileAudio,
  stopActiveAudio,
  synthesizeSpeech,
  transcribeAudio,
  translateText,
} from "@/lib/voice-client";

interface VoiceAgentPanelProps {
  uiLang: LanguageName;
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
      "నమస్కారం. Village Health. మీ గ్రామం, సమస్య, ఎంత మంది, ఎన్ని ఇళ్లు చెప్పండి.",
    sampleCall:
      "నల్గొండలో 5 మందికి జ్వరం మరియు దగ్గు, 3 ఇళ్లు, చాలా మంది పాఠశాల పిల్లలు గైర్హాజరు.",
    replyAck:
      "ధన్యవాదాలు. మీ నివేదిక ASHA తనిఖీ జాబితాలోకి చేర్చబడింది. ఛాతీ నొప్పి లేదా శ్వాస ఇబ్బంది ఉంటే వెంటనే 108 కు కాల్ చేయండి.",
  },
  {
    digit: "2",
    lang: "Hindi",
    native: "हिन्दी",
    greeting:
      "नमस्ते। Village Health। अपना गांव, समस्या, कितने लोग और कितने घर हैं, बोलिए।",
    sampleCall:
      "नलगोंडा में 5 लोगों को बुखार और खांसी है, 3 घर, कई स्कूल के बच्चे अनुपस्थित हैं।",
    replyAck:
      "धन्यवाद। आपकी रिपोर्ट ASHA जांच सूची में भेज दी गई है। छाती में दर्द या सांस की तकलीफ हो तो तुरंत 108 पर कॉल करें।",
  },
  {
    digit: "3",
    lang: "Marathi",
    native: "मराठी",
    greeting:
      "नमस्कार. Village Health. तुमचे गाव, त्रास, किती लोक आणि किती घरे आहेत ते सांगा.",
    sampleCall:
      "नलगोंडामध्ये 5 लोकांना ताप आणि खोकला आहे, 3 घरे, अनेक शाळेची मुले गैरहजर आहेत.",
    replyAck:
      "धन्यवाद. तुमची माहिती ASHA तपासणी यादीत पाठवली आहे. छातीत दुखत असल्यास किंवा श्वास घेण्यास त्रास झाल्यास लगेच 108 वर कॉल करा.",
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
      "Thank you. Your report has been added to the ASHA queue. Call 108 immediately for chest pain or breathing trouble.",
  },
  {
    digit: "5",
    lang: "Tamil",
    native: "தமிழ்",
    greeting:
      "வணக்கம். Village Health. உங்கள் கிராமம், பிரச்சனை, எத்தனை பேர், எத்தனை வீடுகள் என்று சொல்லுங்கள்.",
    sampleCall:
      "Nalgonda, 5 பேருக்கு காய்ச்சல் மற்றும் இருமல், 3 வீடுகள், பல பள்ளி குழந்தைகள் வரவில்லை.",
    replyAck:
      "நன்றி. உங்கள் புகார் ASHA சரிபார்ப்பு பட்டியலில் சேர்க்கப்பட்டது. நெஞ்சு வலி அல்லது மூச்சுத்திணறல் இருந்தால் உடனே 108-க்கு அழைக்கவும்.",
  },
  {
    digit: "6",
    lang: "Kannada",
    native: "ಕನ್ನಡ",
    greeting:
      "ನಮಸ್ಕಾರ. Village Health. ನಿಮ್ಮ ಗ್ರಾಮ, ಸಮಸ್ಯೆ, ಎಷ್ಟು ಜನ ಮತ್ತು ಎಷ್ಟು ಮನೆಗಳು ಎಂದು ಹೇಳಿ.",
    sampleCall:
      "Nalgonda, 5 ಜನರಿಗೆ ಜ್ವರ ಮತ್ತು ಕೆಮ್ಮು, 3 ಮನೆಗಳು, ಹಲವು ಶಾಲಾ ಮಕ್ಕಳು ಗೈರುಹಾಜರು.",
    replyAck:
      "ಧನ್ಯವಾದಗಳು. ನಿಮ್ಮ ವರದಿ ASHA ಪಟ್ಟಿಗೆ ಸೇರಿದೆ. ಎದೆ ನೋವು ಅಥವಾ ಉಸಿರಾಟದ ತೊಂದರೆ ಇದ್ದರೆ ತಕ್ಷಣ 108 ಕ್ಕೆ ಕರೆ ಮಾಡಿ.",
  },
  {
    digit: "7",
    lang: "Malayalam",
    native: "മലയാളം",
    greeting:
      "നമസ്കാരം. Village Health. നിങ്ങളുടെ ഗ്രാമം, പ്രശ്നം, എത്ര പേർ, എത്ര വീടുകൾ എന്ന് പറയൂ.",
    sampleCall:
      "Nalgonda, 5 പേർക്ക് പനിയും ചുമയും, 3 വീടുകൾ, കൂടുതൽ കുട്ടികൾ സ്കൂളിൽ വന്നിട്ടില്ല.",
    replyAck:
      "നന്ദി. നിങ്ങളുടെ റിപ്പോർട്ട് ASHA പട്ടികയിൽ ചേർത്തു. നെഞ്ചുവേദനയോ ശ്വാസതടസ്സമോ ഉണ്ടെങ്കിൽ ഉടൻ 108-ൽ വിളിക്കൂ.",
  },
];

interface CallTurn {
  role: "agent" | "caller";
  text: string;
  lang: LanguageName;
}

export function VoiceAgentPanel({
  uiLang,
  sarvamLive,
  reports,
  onSaveReport,
  onDuplicateFound,
  onEmergencyDetected,
  onUseCallReport,
  onGoToQueue,
  onToast,
}: VoiceAgentPanelProps) {
  const t = UI_TEXT[uiLang];
  const p = t.phone;

  const [step, setStep] = useState<FlowStep>("start");
  const [selectedLang, setSelectedLang] = useState<LanguageName | "auto">("auto");
  const [activeLang, setActiveLang] = useState<LanguageName>(uiLang);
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
  const stopSilenceRef = useRef<(() => void) | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    return () => {
      stopActiveAudio();
      stopSilenceRef.current?.();
      stopSilenceRef.current = null;
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        recorderRef.current.stop();
      }
      muteMicStream(streamRef.current);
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
      onToast(
        localizeMsg(
          uiLang,
          "Voice reply ready — tap Listen to play audio.",
          "సమాధానం సిద్ధంగా ఉంది — వినండి బటన్ నొక్కండి."
        )
      );
    }
  }

  function handleGiveMissedCall() {
    primeMobileAudio();
    setTranscript([]);
    setSavedReport(null);
    setLastAgentReply(null);
    setSelectedLang("auto");
    setActiveLang(uiLang);
    setStep("ringing");
  }

  function handleAnswerCall() {
    primeMobileAudio();
    const entry =
      KEYPAD_LANGS.find((k) => k.lang === uiLang) ?? KEYPAD_LANGS[3];
    setTranscript([{ role: "agent", text: entry.greeting, lang: uiLang }]);
    setStep("language");
    void speakInLanguage(entry.greeting, uiLang);
  }

  function handleKeypadSelect(choice: LanguageName | "auto") {
    primeMobileAudio();
    setSelectedLang(choice);
    if (choice === "auto") {
      setStep("speak");
      void speakInLanguage(p.autoDetect, uiLang);
      return;
    }

    const entry = KEYPAD_LANGS.find((k) => k.lang === choice)!;
    setActiveLang(choice);
    setTranscript((prev) => [
      ...prev,
      {
        role: "agent",
        text: `[${entry.digit} · ${entry.native}] ${entry.greeting}`,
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
    const cleaned = rawText.trim();
    if (!cleaned) {
      onToast(
        localizeMsg(
          uiLang,
          "No speech detected. Please speak again.",
          "మాట వినిపించలేదు. మళ్లీ మాట్లాడండి."
        )
      );
      return;
    }

    setBusy("…");
    setLastCallerText(cleaned);
    setActiveLang(detectedLang);
    setTranscript((prev) => [
      ...prev,
      { role: "caller", text: cleaned, lang: detectedLang },
    ]);

    try {
      const detectedCode = LANGUAGE_CONFIG[detectedLang].code;

      if (isEmergencyMessage(cleaned)) {
        const emLang = detectLanguageFromText(cleaned) ?? detectedLang;
        const emReply = EMERGENCY_REPLIES[emLang];
        setTranscript((prev) => [
          ...prev,
          { role: "agent", text: emReply, lang: emLang },
        ]);
        onEmergencyDetected(emReply, emLang);
        return;
      }

      if (isNegationOrNoIllnessMessage(cleaned)) {
        const nLang = detectLanguageFromText(cleaned) ?? detectedLang;
        const reply = NO_ILLNESS_REPLIES[nLang];
        setTranscript((prev) => [
          ...prev,
          { role: "agent", text: reply, lang: nLang },
        ]);
        void speakInLanguage(reply, nLang);
        return;
      }

      if (isGreetingMessage(cleaned)) {
        const gLang = detectLanguageFromText(cleaned) ?? detectedLang;
        const reply = GREETING_REPLIES[gLang];
        setTranscript((prev) => [
          ...prev,
          { role: "agent", text: reply, lang: gLang },
        ]);
        void speakInLanguage(reply, gLang);
        return;
      }

      let englishVersion = cleaned;

      if (sarvamLive && detectedCode !== "en-IN") {
        try {
          const tr = await translateText(cleaned, "auto", "en-IN");
          englishVersion = tr.translated_text;
        } catch {
          englishVersion = cleaned;
        }
      }

      // Catch regional greetings after Mayura English translation as well
      if (englishVersion !== cleaned && isGreetingMessage(englishVersion)) {
        const gLang = detectLanguageFromText(cleaned) ?? detectedLang;
        const reply = GREETING_REPLIES[gLang];
        setTranscript((prev) => [
          ...prev,
          { role: "agent", text: reply, lang: gLang },
        ]);
        void speakInLanguage(reply, gLang);
        return;
      }

      const parsedEn = parseReportText(englishVersion);
      const parsedRaw = parseReportText(cleaned);

      let village = parsedEn.village ?? parsedRaw.village ?? "Nalgonda";
      let symptom = parsedEn.symptom ?? parsedRaw.symptom ?? "Fever + cough";
      let hasPeople = parsedEn.people != null || parsedRaw.people != null;
      let hasHouses = parsedEn.houses != null || parsedRaw.houses != null;
      let people = parsedEn.people ?? parsedRaw.people ?? 0;
      let houses = parsedEn.houses ?? parsedRaw.houses ?? 0;
      let context = parsedEn.context ?? parsedRaw.context ?? "None";
      let severity = Boolean(parsedEn.severity ?? parsedRaw.severity);
      let brainCareAnswer: string | null = null;
      let isPersonal =
        isNonOutbreakPersonalMessage(`${cleaned} ${englishVersion}`) ||
        (isPersonalCareMessage(`${cleaned} ${englishVersion}`) &&
          people < 2 &&
          houses < 2);
      let isEmergency =
        isEmergencySymptom(symptom) ||
        isEmergencyMessage(`${cleaned} ${englishVersion}`);

      if (sarvamLive) {
        try {
          const br = await analyzeWithBrain(
            detectedLang !== "English"
              ? `${cleaned}${englishVersion !== cleaned ? `\n(English reference: ${englishVersion})` : ""}`
              : englishVersion,
            detectedLang
          );
          if (br.extracted.village) village = br.extracted.village;
          if (br.extracted.symptom) symptom = br.extracted.symptom;
          if (br.extracted.people != null && br.extracted.people >= 1) {
            people = br.extracted.people;
            hasPeople = true;
          }
          if (br.extracted.houses != null && br.extracted.houses >= 1) {
            houses = br.extracted.houses;
            hasHouses = true;
          }
          if (br.extracted.context) context = br.extracted.context;
          if (typeof br.extracted.severity === "boolean") {
            severity = br.extracted.severity;
          }
          brainCareAnswer = br.careAnswer;
          if (br.intent === "emergency" || isEmergencySymptom(symptom)) {
            isEmergency = true;
            isPersonal = false;
          } else if (
            isNonOutbreakPersonalMessage(`${cleaned} ${englishVersion}`) ||
            (br.intent === "personal_question" &&
              (br.extracted.people ?? people) < 2 &&
              (br.extracted.houses ?? houses) < 2)
          ) {
            isPersonal = true;
          }
        } catch {
          // Keep deterministic extraction
        }
      }

      const missingCounts = !isEmergency && !isPersonal && (!hasPeople || !hasHouses);
      const langMeta =
        KEYPAD_LANGS.find((k) => k.lang === detectedLang) ?? KEYPAD_LANGS[3];
      const replyText = isEmergency
        ? brainCareAnswer ?? EMERGENCY_REPLIES[detectedLang]
        : isPersonal
          ? brainCareAnswer ?? getPersonalCareReply(`${cleaned} ${englishVersion}`, detectedLang)
          : missingCounts
            ? MISSING_COUNTS_REPLIES[detectedLang]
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

      // Personal symptom questions and reports missing people/house counts never queue a fake cluster
      if (isPersonal || missingCounts) {
        if (missingCounts) {
          onToast(MISSING_COUNTS_REPLIES[detectedLang]);
        }
        return;
      }

      const safePeople = Math.max(1, people);
      const safeHouses = Math.min(safePeople, Math.max(1, houses));
      const reportInput: ReportInput = {
        village,
        symptom,
        people: safePeople,
        houses: safeHouses,
        reporter: "Villager",
        context,
        severity,
        rawTranscript: cleaned,
        translatedTranscript:
          englishVersion !== cleaned ? englishVersion : undefined,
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
      const stream = await acquireMicStream();
      const { mimeType, extension } = pickAudioMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      streamRef.current = stream;
      recorderRef.current = recorder;
      chunksRef.current = [];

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
        setIsRecording(false);

        if (blob.size > 0) {
          void (async () => {
            setBusy("…");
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
              if (!spoken) return;
              const detected = resolveSpokenLanguage(
                spoken,
                stt.language_code,
                selectedLang === "auto" ? activeLang : selectedLang
              );
              await processCallerStatement(spoken, detected);
            } catch (err) {
              onToast(
                err instanceof Error ? err.message : "Audio error."
              );
            } finally {
              setBusy(null);
            }
          })();
        }
      };

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.start();
      setIsRecording(true);
      stopSilenceRef.current?.();
      stopSilenceRef.current = createSilenceDetector(stream, () => {
        if (recorder.state === "recording") {
          recorder.stop();
        }
      });
    } catch {
      onToast(p.simulateDemo);
    }
  }

  function handleResetFlow() {
    stopActiveAudio();
    setStep("start");
    setTranscript([]);
    setSavedReport(null);
    setLastAgentReply(null);
    setBusy(null);
  }

  const flowIds: FlowStep[] = ["start", "ringing", "language", "speak", "queued"];
  const currentIdx = flowIds.indexOf(step);

  return (
    <div className="rounded-2xl border border-[#DDD5C4] bg-[#FBF9F4] p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="m-0 flex items-center gap-2 text-lg font-black text-[#131F17]">
            <PhoneIncoming
              className="h-4 w-4 text-[#165A38]"
              aria-hidden="true"
            />
            {p.title}
          </h3>
          <p className="mb-0 mt-1 text-sm font-extrabold tracking-wide text-[#165A38]">
            {p.tagline}
          </p>
        </div>
        <span className="rounded-full border border-[#E0B973] bg-[#FCF0DA] px-3 py-1 text-[10px] font-black tracking-wider text-[#8A4F07]">
          {p.demoBadge}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5 pb-1">
        {flowIds.map((id, idx) => {
          const isDone = idx < currentIdx;
          const isActive = idx === currentIdx;
          return (
            <div key={id} className="flex items-center gap-1.5">
              <span
                className={`rounded-xl border px-2.5 py-1 text-[11px] font-extrabold transition ${
                  isActive
                    ? "border-[#165A38] bg-[#165A38] text-white"
                    : isDone
                      ? "border-[#B4D1BD] bg-[#E6F1E9] text-[#145032]"
                      : "border-[#DDD5C4] bg-white text-[#38463A]"
                }`}
              >
                {idx + 1}. {p.steps[idx]}
              </span>
              {idx < flowIds.length - 1 && (
                <ArrowRight
                  className="h-3 w-3 shrink-0 text-[#9EA89F]"
                  aria-hidden="true"
                />
              )}
            </div>
          );
        })}
      </div>

      {step === "start" && (
        <div className="vh-enter-snap mt-3 rounded-2xl border border-[#DDD5C4] bg-white p-5 text-center">
          <p className="m-0 text-xs leading-relaxed text-[#38463A]">
            {p.introText}
          </p>
          <button
            type="button"
            onClick={handleGiveMissedCall}
            className="mx-auto mt-4 flex min-h-16 w-full max-w-md items-center justify-center gap-3 rounded-2xl bg-[#165A38] px-6 py-4 text-lg font-black text-[#F7F3EA] shadow-[0_12px_26px_rgba(22,90,56,0.25)] transition hover:bg-[#124A2E] active:scale-[0.98]"
          >
            <PhoneMissed className="h-6 w-6" aria-hidden="true" />
            {p.giveMissedCall}
          </button>
          <p className="mb-0 mt-2.5 text-[11px] font-semibold text-[#8A4F07]">
            {p.noNumberNote}
          </p>
        </div>
      )}

      {step === "ringing" && (
        <div className="vh-enter-snap mt-3 rounded-2xl border-2 border-[#165A38] bg-[#E6F1E9] p-5 text-center">
          <span className="inline-flex items-center gap-1 rounded-full border border-[#E0B973] bg-[#FCF0DA] px-2.5 py-0.5 text-[10px] font-black text-[#8A4F07]">
            {p.missedBadge}
          </span>
          <div className="mx-auto mt-3 flex h-16 w-16 items-center justify-center rounded-full bg-[#165A38]/15 ring-4 ring-[#165A38]/20">
            <PhoneCall
              className="h-8 w-8 animate-bounce text-[#165A38]"
              aria-hidden="true"
            />
          </div>
          <div className="mt-3 text-lg font-black text-[#131F17]">
            {p.ringingTitle}
          </div>
          <p className="mb-0 mt-0.5 text-xs text-[#1F2E22]">{p.ringingSub}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={handleAnswerCall}
              className="inline-flex min-h-14 items-center gap-2 rounded-full bg-[#165A38] px-8 py-3 text-base font-black text-white shadow-md transition hover:bg-[#124A2E] active:scale-95"
            >
              <PhoneCall className="h-5 w-5" aria-hidden="true" />
              {p.answerCall}
            </button>
            <button
              type="button"
              onClick={handleResetFlow}
              className="inline-flex min-h-14 items-center rounded-full border border-[#D6CEBC] bg-white px-5 py-3 text-xs font-extrabold text-[#1F2E22] hover:bg-[#F0EBE0]"
            >
              {p.cancel}
            </button>
          </div>
        </div>
      )}

      {step === "language" && (
        <div className="vh-enter-snap mt-3 rounded-2xl border border-[#DDD5C4] bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-black uppercase tracking-wider text-[#165A38]">
              {p.keypadTitle}
            </div>
            <span className="rounded-full bg-[#E6F1E9] px-2 py-0.5 text-[10px] font-bold text-[#145032]">
              {p.liveBadge}
            </span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {KEYPAD_LANGS.map((k) => (
              <button
                key={k.digit}
                type="button"
                onClick={() => handleKeypadSelect(k.lang)}
                className="flex min-h-14 flex-col items-center justify-center rounded-2xl border border-[#DDD5C4] bg-[#FBF9F4] px-2 py-2 text-center transition hover:border-[#165A38] hover:bg-[#E6F1E9] active:scale-95"
              >
                <span className="text-[10px] font-black text-[#165A38]">
                  {p.pressPrefix} {k.digit}
                </span>
                <span className="text-sm font-black text-[#131F17]">
                  {k.native}
                </span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => handleKeypadSelect("auto")}
            className="mt-2.5 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#B2CDD6] bg-[#E6F0F3] px-4 py-2 text-xs font-extrabold text-[#1D4E5F] transition hover:bg-[#D5E6EC] active:scale-[0.98]"
          >
            {p.autoDetect}
          </button>
        </div>
      )}

      {step === "speak" && (
        <div className="vh-enter-snap mt-3 space-y-3 rounded-2xl border border-[#DDD5C4] bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-black text-[#131F17]">
              {p.languageLabel}:{" "}
              <span className="text-[#165A38]">
                {selectedLang === "auto"
                  ? p.autoDetect
                  : LANGUAGE_CONFIG[selectedLang].nativeLabel}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setStep("language")}
              className="rounded-full border border-[#D6CEBC] bg-[#FBF9F4] px-3 py-1 text-[10px] font-extrabold text-[#1F2E22] hover:bg-[#EAF3EC]"
            >
              {p.changeKey}
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={Boolean(busy)}
              onClick={() => void handleRecordCallVoice()}
              className={`inline-flex min-h-14 flex-1 items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-black text-white transition active:scale-[0.98] disabled:opacity-60 ${
                isRecording
                  ? "bg-[#B42318] hover:bg-[#991B12]"
                  : "bg-[#165A38] hover:bg-[#124A2E]"
              }`}
            >
              {busy ? (
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              ) : isRecording ? (
                <Square className="h-4 w-4 fill-white" aria-hidden="true" />
              ) : (
                <Mic className="h-5 w-5" aria-hidden="true" />
              )}
              {busy ? busy : isRecording ? p.stopSpeaking : p.speakReport}
            </button>

            <button
              type="button"
              disabled={Boolean(busy) || isRecording}
              onClick={() => void handleSampleSpokenReport()}
              className="inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl border border-[#B2CDD6] bg-[#E6F0F3] px-4 py-3 text-xs font-extrabold text-[#1D4E5F] transition hover:bg-[#D5E6EC] active:scale-[0.98] disabled:opacity-60"
            >
              {p.simulateDemo} (
              {LANGUAGE_CONFIG[selectedLang === "auto" ? activeLang : selectedLang].nativeLabel}
              )
            </button>
          </div>
        </div>
      )}

      {step === "queued" && savedReport && (
        <div className="vh-enter-snap mt-3 rounded-2xl border border-[#9CC5AA] bg-[#E6F1E9] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-black text-[#145032]">
              <CheckCircle2
                className="h-5 w-5 text-[#165A38]"
                aria-hidden="true"
              />
              {p.queuedTitle}
            </div>
            <span
              className="rounded-full px-2.5 py-0.5 text-[11px] font-black text-[#131F17]"
              style={{ backgroundColor: tierColor(savedReport.tier) }}
            >
              {t.tiers[savedReport.tier].label}
            </span>
          </div>
          <p className="mb-0 mt-1.5 text-xs text-[#1F2E22]">
            <strong>{savedReport.village}</strong> ·{" "}
            {t.symptoms[savedReport.symptom] ?? savedReport.symptom} ·{" "}
            {savedReport.people} {t.report.peopleWord} · {savedReport.houses}{" "}
            {t.report.housesWord} · {p.replyLang}:{" "}
            <strong>{LANGUAGE_CONFIG[activeLang].nativeLabel}</strong>
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onGoToQueue}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#165A38] px-4 py-2 text-xs font-extrabold text-white transition hover:bg-[#124A2E] active:scale-95"
            >
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              {p.openQueue}
            </button>
            {lastCallerText && (
              <button
                type="button"
                onClick={() => onUseCallReport(lastCallerText)}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[#D6CEBC] bg-white px-4 py-2 text-xs font-extrabold text-[#131F17] transition hover:bg-[#F0EBE0]"
              >
                {p.loadForm}
              </button>
            )}
            <button
              type="button"
              onClick={handleResetFlow}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[#D6CEBC] bg-white px-4 py-2 text-xs font-extrabold text-[#1F2E22] transition hover:bg-[#F0EBE0]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {p.newDemoCall}
            </button>
          </div>
        </div>
      )}

      {transcript.length > 0 && (
        <div className="mt-3 space-y-2 rounded-2xl border border-[#DDD5C4] bg-white p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#38463A]">
              {p.transcriptTitle} ({LANGUAGE_CONFIG[activeLang].nativeLabel})
            </span>
            {lastAgentReply && (
              <button
                type="button"
                onClick={() =>
                  void speakInLanguage(lastAgentReply.text, lastAgentReply.lang)
                }
                className="inline-flex min-h-7 items-center gap-1 rounded-full border border-[#B4D1BD] bg-[#E6F1E9] px-2.5 py-1 text-[10px] font-bold text-[#145032] hover:bg-[#D5E9DB]"
              >
                <Volume2 className="h-3 w-3" aria-hidden="true" />
                {p.listen}
              </button>
            )}
          </div>
          {transcript.map((turn, i) => (
            <div
              key={i}
              className={`rounded-xl px-3 py-2 text-xs leading-relaxed ${
                turn.role === "agent"
                  ? "border border-[#B2CDD6] bg-[#E6F0F3] text-[#131F17]"
                  : "border border-[#B4D1BD] bg-[#E6F1E9] text-[#131F17]"
              }`}
            >
              <span className="mr-1.5 text-[10px] font-black uppercase tracking-wider text-[#165A38]">
                {turn.role === "agent"
                  ? "Village Health"
                  : LANGUAGE_CONFIG[turn.lang].nativeLabel}
                :
              </span>
              {turn.text}
            </div>
          ))}
        </div>
      )}

      <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#E5DEC9] bg-[#F0EBE0]/70 p-2.5 text-[11px] leading-relaxed text-[#38463A]">
        <ShieldAlert
          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B45309]"
          aria-hidden="true"
        />
        <span>{p.demoNotice}</span>
      </div>
    </div>
  );
}

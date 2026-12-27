"use client";

import { useEffect, useRef, useState } from "react";
import {
  Brain,
  CheckCircle2,
  FileText,
  Languages,
  Loader2,
  Mic,
  Pencil,
  PhoneIncoming,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
} from "lucide-react";
import {
  CONTEXTS,
  LANGUAGE_CONFIG,
  REPORTERS,
  SYMPTOMS,
  VILLAGES,
} from "@/lib/data";
import {
  detectLanguageFromText,
  EMERGENCY_REPLIES,
  GENERAL_CARE_REPLIES,
  isEmergencyMessage,
  isKneeOrJointMessage,
  isPersonalCareMessage,
  KNEE_CARE_REPLIES,
  OPTIONAL_FOLLOW_UPS,
  resolveSpokenLanguage,
} from "@/lib/language-replies";
import {
  aggregateVillage,
  evaluateTier,
  findDuplicateReport,
  formatReadbackText,
  isEmergencySymptom,
  parseReportText,
  tierColor,
} from "@/lib/triage";
import type {
  ContextType,
  HealthReport,
  LanguageName,
  ReporterType,
  ReportInput,
  Symptom,
  Tier,
} from "@/lib/types";
import {
  analyzeWithBrain,
  type BrainIntent,
  explainSignalWithBrain,
  normalizeRecordingMime,
  pickAudioMimeType,
  playBase64Audio,
  primeMobileAudio,
  SarvamClientError,
  synthesizeSpeech,
  transcribeAudio,
  translateText,
} from "@/lib/voice-client";
import { RegisterScanPanel } from "./RegisterScanPanel";
import { VoiceAgentPanel } from "./VoiceAgentPanel";

const MAX_RECORD_SECONDS = 28;

interface ReportTabProps {
  lang: LanguageName;
  sarvamLive: boolean | null;
  reports: HealthReport[];
  activeTier: Tier;
  whyState: {
    tier: Tier;
    factors: string[];
    summary: string;
    guidance: string;
  } | null;
  onSaveReport: (report: HealthReport) => void;
  onDuplicateFound: () => void;
  onEmergencyDetected: (
    spokenEmergencyText?: string,
    detectedLang?: LanguageName
  ) => void;
  onLanguageDetected?: (detectedLang: LanguageName) => void;
  onGoToQueue?: () => void;
  onResetDemo: () => void;
  onToast: (message: string) => void;
}

const TIER_ITEMS: Array<{ tier: Tier; sub: string; textClass: string }> = [
  { tier: "Log", sub: "record only", textClass: "text-emerald-300" },
  { tier: "Watch", sub: "rising", textClass: "text-yellow-300" },
  { tier: "Verify", sub: "ASHA check", textClass: "text-orange-300" },
  { tier: "Alert", sub: "officer action", textClass: "text-red-300" },
];

export function ReportTab({
  lang,
  sarvamLive,
  reports,
  activeTier,
  whyState,
  onSaveReport,
  onDuplicateFound,
  onEmergencyDetected,
  onLanguageDetected,
  onGoToQueue,
  onResetDemo,
  onToast,
}: ReportTabProps) {
  const [inputMode, setInputMode] = useState<"voice" | "register" | "phone">(
    "voice"
  );
  const [text, setText] = useState("");
  const [translatedText, setTranslatedText] = useState<string | null>(null);
  const [sourceLang, setSourceLang] = useState<string | null>(null);
  const [sourceChannel, setSourceChannel] = useState<
    "voice" | "register" | "phone" | "manual"
  >("voice");
  const [brainReasoning, setBrainReasoning] = useState<string | null>(null);
  const [followUpQuestion, setFollowUpQuestion] = useState<string | null>(null);
  const [brainWhy, setBrainWhy] = useState<{
    key: string;
    text: string;
  } | null>(null);
  const [village, setVillage] = useState<string>(VILLAGES[0].name);
  const [symptom, setSymptom] = useState<Symptom>("Fever");
  const [people, setPeople] = useState<number>(3);
  const [houses, setHouses] = useState<number>(2);
  const [reporter, setReporter] = useState<ReporterType>("ASHA worker");
  const [context, setContext] = useState<ContextType>("None");
  const [severity, setSeverity] = useState<boolean>(false);

  const [sampleState, setSampleState] = useState<{
    lang: LanguageName;
    idx: number;
  }>({ lang, idx: 0 });
  const sampleIdx = sampleState.lang === lang ? sampleState.idx : 0;
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [voiceBusy, setVoiceBusy] = useState<string | null>(null);

  const [pending, setPending] = useState<ReportInput | null>(null);
  const [readbackText, setReadbackText] = useState("");
  const [readbackTranslation, setReadbackTranslation] = useState<{
    key: string;
    text: string;
  } | null>(null);
  const [whyTranslation, setWhyTranslation] = useState<{
    key: string;
    text: string;
  } | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const readbackKey = `${lang}:${readbackText}`;
  const readbackTranslated =
    readbackTranslation?.key === readbackKey ? readbackTranslation.text : null;

  const whyKey = `${lang}:${whyState?.summary ?? ""}`;
  const whyTranslated =
    whyTranslation?.key === whyKey ? whyTranslation.text : null;
  const brainWhyText = brainWhy?.key === whyKey ? brainWhy.text : null;

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== "inactive"
      ) {
        mediaRecorderRef.current.stop();
      }
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  function applyParsedFields(
    raw: string,
    extraEnglish?: string,
    brainFields?: Partial<ReportInput> | null,
    channel?: "voice" | "register" | "phone" | "manual",
    reasoning?: string | null,
    question?: string | null
  ): ReportInput {
    const parsedPrimary = parseReportText(raw);
    const parsedExtra = extraEnglish ? parseReportText(extraEnglish) : {};

    const nextVillage =
      brainFields?.village ??
      parsedExtra.village ??
      parsedPrimary.village ??
      village;
    const nextSymptom =
      brainFields?.symptom ??
      parsedExtra.symptom ??
      parsedPrimary.symptom ??
      symptom;
    const nextPeople =
      brainFields?.people ?? parsedExtra.people ?? parsedPrimary.people ?? people;
    const nextHouses =
      brainFields?.houses ?? parsedExtra.houses ?? parsedPrimary.houses ?? houses;
    const nextContext =
      brainFields?.context ??
      parsedExtra.context ??
      parsedPrimary.context ??
      context;
    const nextSeverity =
      brainFields?.severity ??
      parsedExtra.severity ??
      parsedPrimary.severity ??
      severity;

    setVillage(nextVillage);
    setSymptom(nextSymptom);
    setPeople(nextPeople);
    setHouses(nextHouses);
    setContext(nextContext);
    setSeverity(nextSeverity);
    if (channel) setSourceChannel(channel);
    setBrainReasoning(reasoning ?? null);
    setFollowUpQuestion(question ?? null);

    return {
      village: nextVillage,
      symptom: nextSymptom,
      people: Math.max(1, nextPeople),
      houses: Math.max(1, nextHouses),
      reporter,
      context: nextContext,
      severity: nextSeverity,
      rawTranscript: raw.trim() || undefined,
      translatedTranscript: extraEnglish?.trim() || undefined,
      sourceLang: sourceLang ?? LANGUAGE_CONFIG[lang].code,
      sourceChannel: channel ?? sourceChannel,
      brainReasoning: reasoning ?? undefined,
      followUpQuestion: question ?? undefined,
    };
  }

  async function extractWithSarvamBrain(
    raw: string,
    englishVersion: string | undefined,
    channel: "voice" | "register" | "phone" | "manual",
    replyLangOverride?: LanguageName
  ): Promise<{
    input: ReportInput;
    intent: BrainIntent;
    replyLang: LanguageName;
    careAnswer: string | null;
    followUpQuestion: string | null;
  }> {
    const replyLang: LanguageName =
      replyLangOverride ??
      detectLanguageFromText(raw) ??
      lang;

    const combined = `${raw} ${englishVersion ?? ""}`;
    const emergencyCheck = isEmergencyMessage(combined);
    const personalCheck = isPersonalCareMessage(combined);

    if (sarvamLive && raw.trim()) {
      setVoiceBusy("Analyzing with Sarvam 105B Brain…");
      try {
        // Send original text so brain always detects/replies in the exact spoken language.
        const brainInput =
          replyLang !== "English"
            ? `${raw}${englishVersion && englishVersion !== raw ? `\n(English reference: ${englishVersion})` : ""}`
            : (englishVersion ?? raw);
        const res = await analyzeWithBrain(brainInput, replyLang);
        const resolvedLang = res.detectedLanguage ?? replyLang;
        const brainFields: Partial<ReportInput> = {};
        if (res.extracted.village) brainFields.village = res.extracted.village;
        if (res.extracted.symptom) brainFields.symptom = res.extracted.symptom;
        if (res.extracted.people) brainFields.people = res.extracted.people;
        if (res.extracted.houses) brainFields.houses = res.extracted.houses;
        if (res.extracted.context) brainFields.context = res.extracted.context;
        if (typeof res.extracted.severity === "boolean") {
          brainFields.severity = res.extracted.severity;
        }
        const finalIntent: BrainIntent = emergencyCheck
          ? "emergency"
          : res.intent;
        const localizedCare =
          finalIntent === "emergency"
            ? (res.careAnswer &&
                (resolvedLang === "English" ||
                  detectLanguageFromText(res.careAnswer) === resolvedLang)
                ? res.careAnswer
                : EMERGENCY_REPLIES[resolvedLang])
            : finalIntent === "personal_question"
              ? (res.careAnswer &&
                  (resolvedLang === "English" ||
                    detectLanguageFromText(res.careAnswer) === resolvedLang)
                  ? res.careAnswer
                  : isKneeOrJointMessage(combined)
                    ? KNEE_CARE_REPLIES[resolvedLang]
                    : GENERAL_CARE_REPLIES[resolvedLang])
              : null;
        const localizedFollow =
          finalIntent === "emergency"
            ? null
            : finalIntent === "personal_question"
              ? (res.followUpQuestion ?? OPTIONAL_FOLLOW_UPS[resolvedLang])
              : res.followUpQuestion;
        const displayNote = localizedCare ?? res.reasoning;
        const input = applyParsedFields(
          raw,
          englishVersion,
          brainFields,
          channel,
          displayNote,
          localizedFollow
        );
        return {
          input,
          intent: finalIntent,
          replyLang: resolvedLang,
          careAnswer: localizedCare,
          followUpQuestion: localizedFollow,
        };
      } catch {
        // Fall back gracefully to local multilingual rule parser
      } finally {
        setVoiceBusy(null);
      }
    }

    if (emergencyCheck) {
      const emReply = EMERGENCY_REPLIES[replyLang];
      const input = applyParsedFields(
        raw,
        englishVersion,
        null,
        channel,
        emReply,
        null
      );
      return {
        input,
        intent: "emergency",
        replyLang,
        careAnswer: emReply,
        followUpQuestion: null,
      };
    }

    if (personalCheck) {
      const care = isKneeOrJointMessage(combined)
        ? KNEE_CARE_REPLIES[replyLang]
        : GENERAL_CARE_REPLIES[replyLang];
      const optionalFollow = OPTIONAL_FOLLOW_UPS[replyLang];
      const input = applyParsedFields(
        raw,
        englishVersion,
        null,
        channel,
        care,
        optionalFollow
      );
      return {
        input,
        intent: "personal_question",
        replyLang,
        careAnswer: care,
        followUpQuestion: optionalFollow,
      };
    }

    const input = applyParsedFields(
      raw,
      englishVersion,
      null,
      channel,
      null,
      null
    );
    return {
      input,
      intent: "community_report",
      replyLang,
      careAnswer: null,
      followUpQuestion: null,
    };
  }

  async function autoSpeakReply(
    textToSpeak: string,
    alreadyLocalized: boolean,
    targetLangOverride?: LanguageName
  ) {
    if (!sarvamLive || !textToSpeak.trim()) return;
    const effectiveLang = targetLangOverride ?? lang;
    setSpeakingId("readback");
    try {
      const targetCode = LANGUAGE_CONFIG[effectiveLang].code;
      let finalText = textToSpeak.trim();
      if (!alreadyLocalized && targetCode !== "en-IN") {
        const tr = await translateText(finalText, "en-IN", targetCode);
        finalText = tr.translated_text;
      }
      const tts = await synthesizeSpeech(finalText, targetCode);
      await playBase64Audio(tts.audioBase64, tts.mimeType);
    } catch {
      onToast("Voice reply ready — tap Listen to play audio.");
    } finally {
      setSpeakingId(null);
    }
  }

  async function openReadback(
    input: ReportInput,
    options?: {
      intent?: BrainIntent;
      replyLang?: LanguageName;
      careAnswer?: string | null;
      followUpQuestion?: string | null;
      autoSpeak?: boolean;
    }
  ) {
    const intent = options?.intent ?? "community_report";
    const effectiveLang: LanguageName =
      options?.replyLang ??
      detectLanguageFromText(input.rawTranscript ?? "") ??
      lang;
    const careAnswer = options?.careAnswer ?? null;
    const followUp = options?.followUpQuestion ?? null;

    if (effectiveLang !== lang) {
      onLanguageDetected?.(effectiveLang);
    }

    if (intent === "emergency" || isEmergencySymptom(input.symptom)) {
      const emergencyText = careAnswer || EMERGENCY_REPLIES[effectiveLang];
      setPending(null);
      onEmergencyDetected(emergencyText, effectiveLang);
      return;
    }

    const isPersonal = intent === "personal_question" && Boolean(careAnswer);
    const readbackContent = isPersonal
      ? `${careAnswer}${followUp ? ` ${followUp}` : ""}`
      : formatReadbackText(input);

    const nextKey = `${effectiveLang}:${readbackContent}`;
    setPending(input);
    setReadbackText(readbackContent);
    setReadbackTranslation(null);

    const targetCode = LANGUAGE_CONFIG[effectiveLang].code;
    let localized = readbackContent;
    let alreadyLocalized = isPersonal || targetCode === "en-IN";

    if (sarvamLive && !alreadyLocalized) {
      try {
        const res = await translateText(readbackContent, "en-IN", targetCode);
        localized = res.translated_text;
        alreadyLocalized = true;
        setReadbackTranslation({ key: nextKey, text: res.translated_text });
      } catch {
        // Keep English read-back visible if translation fails
      }
    } else if (isPersonal && targetCode !== "en-IN") {
      // Already generated in the exact spoken language
      setReadbackTranslation({ key: nextKey, text: readbackContent });
    }

    if (options?.autoSpeak !== false && sarvamLive) {
      void autoSpeakReply(localized, alreadyLocalized, effectiveLang);
    }
  }

  function runSample(idx: number) {
    primeMobileAudio();
    const sample = LANGUAGE_CONFIG[lang].samples[idx % 3];
    setText(sample);
    setTranslatedText(null);
    setSourceLang(LANGUAGE_CONFIG[lang].code);
    const input = applyParsedFields(sample, undefined, null, "voice");
    void openReadback(input, { autoSpeak: true });
  }

  async function handleExternalExtract(
    raw: string,
    channel: "register" | "phone"
  ) {
    primeMobileAudio();
    setText(raw);
    setTranslatedText(null);
    setSourceLang("en-IN");
    const result = await extractWithSarvamBrain(raw, raw, channel);
    await openReadback(result.input, {
      intent: result.intent,
      careAnswer: result.careAnswer,
      followUpQuestion: result.followUpQuestion,
      autoSpeak: true,
    });
  }

  function stopRecordingTracks() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    mediaStreamRef.current = null;
    setIsRecording(false);
    setRecordSeconds(0);
  }

  async function processRecordedAudio(
    blob: Blob,
    extension: string
  ) {
    setVoiceBusy("Transcribing with Sarvam Saaras…");
    try {
      // Pass "unknown" so Saaras auto-detects spoken Telugu / Hindi / Marathi / English
      // regardless of which header pill is currently active.
      const stt = await transcribeAudio(
        blob,
        "unknown",
        `village-report.${extension}`
      );
      const transcript = stt.transcript.trim();
      if (!transcript) {
        onToast("No speech detected. Please speak closer to the mic or type.");
        return;
      }

      setText(transcript);
      const spokenLang = resolveSpokenLanguage(
        transcript,
        stt.language_code,
        lang
      );
      const detectedCode = LANGUAGE_CONFIG[spokenLang].code;
      setSourceLang(detectedCode);
      onLanguageDetected?.(spokenLang);

      let englishVersion: string | undefined;
      if (detectedCode !== "en-IN") {
        setVoiceBusy("Translating with Sarvam Mayura…");
        try {
          const translated = await translateText(
            transcript,
            "auto",
            "en-IN"
          );
          englishVersion = translated.translated_text;
          setTranslatedText(translated.translated_text);
        } catch {
          setTranslatedText(null);
        }
      } else {
        setTranslatedText(null);
      }

      const result = await extractWithSarvamBrain(
        transcript,
        englishVersion,
        "voice",
        spokenLang
      );
      await openReadback(result.input, {
        intent: result.intent,
        replyLang: result.replyLang,
        careAnswer: result.careAnswer,
        followUpQuestion: result.followUpQuestion,
        autoSpeak: true,
      });
      onToast(
        result.intent === "personal_question"
          ? `Basic care answer ready (${result.replyLang}) — speaking reply now.`
          : result.intent === "emergency"
            ? `Emergency detected (${result.replyLang}) — speaking 108 guidance.`
            : `Voice report processed (${result.replyLang}). Speaking read-back.`
      );
    } catch (err) {
      if (err instanceof SarvamClientError && err.code === "NOT_CONFIGURED") {
        onToast(
          "Demo Voice Mode: add SARVAM_API_KEY in .env.local for live voice. Using sample report instead."
        );
        runSample(sampleIdx);
        setSampleState({ lang, idx: sampleIdx + 1 });
      } else {
        onToast(
          err instanceof Error
            ? err.message
            : "Could not transcribe voice report."
        );
      }
    } finally {
      setVoiceBusy(null);
    }
  }

  async function handleMicClick() {
    if (voiceBusy) return;
    primeMobileAudio();

    if (isRecording) {
      mediaRecorderRef.current?.stop();
      return;
    }

    if (!sarvamLive) {
      setVoiceBusy("Simulating voice report…");
      setTimeout(() => {
        setVoiceBusy(null);
        runSample(sampleIdx);
        setSampleState({ lang, idx: sampleIdx + 1 });
      }, 650);
      return;
    }

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      onToast(
        "Microphone recording is not supported in this browser. Use a sample chip or type below."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const { mimeType, extension } = pickAudioMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      mediaStreamRef.current = stream;
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };

      recorder.onstop = () => {
        const clean = normalizeRecordingMime(
          recorder.mimeType || mimeType || "audio/webm",
          extension
        );
        const blob = new Blob(chunksRef.current, { type: clean.mimeType });
        chunksRef.current = [];
        stopRecordingTracks();
        if (blob.size > 0) {
          void processRecordedAudio(blob, clean.extension);
        }
      };

      recorder.start();
      setIsRecording(true);
      setRecordSeconds(0);

      let elapsed = 0;
      timerRef.current = setInterval(() => {
        elapsed += 1;
        setRecordSeconds(elapsed);
        if (elapsed >= MAX_RECORD_SECONDS) {
          recorder.stop();
        }
      }, 1000);
    } catch {
      stopRecordingTracks();
      onToast(
        "Microphone permission denied. Tap a sample chip or type your report."
      );
    }
  }

  async function handleUnderstand() {
    primeMobileAudio();
    let englishVersion = translatedText ?? undefined;
    const raw = text.trim();

    if (raw && sarvamLive && LANGUAGE_CONFIG[lang].code !== "en-IN" && !englishVersion) {
      setVoiceBusy("Translating report text…");
      try {
        const res = await translateText(raw, "auto", "en-IN");
        englishVersion = res.translated_text;
        setTranslatedText(res.translated_text);
      } catch {
        // Proceed with local multilingual regex parsing
      } finally {
        setVoiceBusy(null);
      }
    }

    if (raw) {
      const typedLang = detectLanguageFromText(raw) ?? lang;
      if (typedLang !== lang) onLanguageDetected?.(typedLang);
      const result = await extractWithSarvamBrain(
        raw,
        englishVersion,
        "manual",
        typedLang
      );
      await openReadback(result.input, {
        intent: result.intent,
        replyLang: result.replyLang,
        careAnswer: result.careAnswer,
        followUpQuestion: result.followUpQuestion,
        autoSpeak: true,
      });
      return;
    }

    const input = {
      village,
      symptom,
      people: Math.max(1, Number(people) || 1),
      houses: Math.max(1, Number(houses) || 1),
      reporter,
      context,
      severity,
      sourceChannel: "manual" as const,
    };

    await openReadback(input, { autoSpeak: true });
  }

  async function handleExplainWithBrain() {
    if (!whyState) return;
    if (!sarvamLive) {
      onToast(
        "Demo mode: add SARVAM_API_KEY in .env.local to generate Sarvam 105B explanations."
      );
      return;
    }
    const latest = reports[reports.length - 1];
    if (!latest) return;
    setVoiceBusy("Generating Sarvam 105B explanation…");
    try {
      const explained = await explainSignalWithBrain(lang, {
        village: latest.village,
        symptom: latest.symptom,
        people: latest.people,
        houses: latest.houses,
        context: latest.context,
        tier: whyState.tier,
        severity: latest.severity,
      });
      setBrainWhy({ key: whyKey, text: explained });
    } catch (err) {
      onToast(
        err instanceof Error
          ? err.message
          : "Could not explain with Sarvam 105B."
      );
    } finally {
      setVoiceBusy(null);
    }
  }

  async function handleTranslateWhy() {
    if (!whyState) return;
    if (!sarvamLive) {
      onToast(
        "Demo Voice Mode: add SARVAM_API_KEY in .env.local for Mayura translation."
      );
      return;
    }
    const targetCode = LANGUAGE_CONFIG[lang].code;
    if (targetCode === "en-IN") {
      setWhyTranslation(null);
      return;
    }
    setVoiceBusy("Translating explanation…");
    try {
      const combined = `${whyState.summary} ${whyState.guidance}`;
      const res = await translateText(combined, "en-IN", targetCode);
      setWhyTranslation({ key: whyKey, text: res.translated_text });
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Translation failed.");
    } finally {
      setVoiceBusy(null);
    }
  }

  async function handleSpeak(
    id: string,
    englishText: string,
    alreadyTranslated?: string | null
  ) {
    if (!sarvamLive) {
      onToast(
        "Demo Voice Mode: add SARVAM_API_KEY in .env.local for Bulbul spoken read-back."
      );
      return;
    }
    setSpeakingId(id);
    try {
      const targetCode = LANGUAGE_CONFIG[lang].code;
      let toSpeak = alreadyTranslated ?? englishText;
      if (!alreadyTranslated && targetCode !== "en-IN") {
        const res = await translateText(englishText, "en-IN", targetCode);
        toSpeak = res.translated_text;
      }
      const tts = await synthesizeSpeech(toSpeak, targetCode);
      await playBase64Audio(tts.audioBase64, tts.mimeType);
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Could not play audio.");
    } finally {
      setSpeakingId(null);
    }
  }

  function handleSave() {
    if (!pending) return;

    const duplicate = findDuplicateReport(pending, reports);
    setPending(null);
    if (duplicate) {
      onDuplicateFound();
      return;
    }

    const tempReport: HealthReport = {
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

    const nextReports = [...reports, tempReport];
    const agg = aggregateVillage(pending.village, nextReports);
    const triage = evaluateTier(pending, agg);

    const finalized: HealthReport = {
      ...tempReport,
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
  }

  const meta = LANGUAGE_CONFIG[lang];

  return (
    <div className="grid gap-4 lg:grid-cols-[1.06fr_0.94fr]">
      {/* Left column: Multi-channel input & report form */}
      <div className="vh-card p-4 sm:p-5">
        {/* 3-mode input switcher */}
        <div
          className="mb-4 grid grid-cols-3 gap-1.5 rounded-2xl border border-white/10 bg-[#061526] p-1"
          role="tablist"
          aria-label="Report input channel"
        >
          {[
            { id: "voice" as const, label: "Voice Mic", shortLabel: "Voice", icon: Mic },
            { id: "register" as const, label: "Register Photo", shortLabel: "Register", icon: FileText },
            { id: "phone" as const, label: "Phone Agent", shortLabel: "Phone", icon: PhoneIncoming },
          ].map(({ id, label, shortLabel, icon: Icon }) => {
            const active = inputMode === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setInputMode(id)}
                className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-extrabold transition ${
                  active
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "text-[#a9c3e8] hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="sm:hidden">{shortLabel}</span>
                <span className="hidden truncate sm:inline">{label}</span>
              </button>
            );
          })}
        </div>

        {inputMode === "voice" && (
          <>
            <div className="flex flex-col items-center py-2 text-center">
              <button
                type="button"
                onClick={handleMicClick}
                disabled={Boolean(voiceBusy)}
                aria-label={isRecording ? "Stop recording" : meta.speak}
                className={`inline-flex h-28 w-28 items-center justify-center rounded-full text-white transition active:scale-95 disabled:opacity-70 sm:h-32 sm:w-32 ${
                  isRecording ? "vh-mic-btn-listening" : "vh-mic-btn"
                }`}
              >
                {voiceBusy ? (
                  <Loader2
                    className="h-12 w-12 animate-spin"
                    aria-hidden="true"
                  />
                ) : isRecording ? (
                  <Square
                    className="h-10 w-10 fill-white"
                    aria-hidden="true"
                  />
                ) : (
                  <Mic className="h-12 w-12" aria-hidden="true" />
                )}
              </button>

              <p className="mb-1 mt-4 text-lg font-black text-[#eef6ff] sm:text-xl">
                {voiceBusy
                  ? voiceBusy
                  : isRecording
                    ? `${meta.listening} (${String(recordSeconds).padStart(2, "0")}s / ${MAX_RECORD_SECONDS}s)`
                    : meta.speak}
              </p>
              <p className="m-0 max-w-md text-xs leading-relaxed text-[#a9c3e8]">
                {sarvamLive
                  ? "Live Sarvam pipeline: Saaras STT → Mayura Translate → Sarvam 105B Brain → Bulbul TTS."
                  : "Simulated demo mode (add SARVAM_API_KEY in .env.local for live voice). Tap mic for a sample report, or type below."}
              </p>
            </div>

            <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
              {meta.samples.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => runSample(idx)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-white/10 bg-[#12365e] px-3.5 py-1.5 text-xs font-bold text-[#dbeafe] transition hover:bg-[#194678] active:scale-95"
                >
                  <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                  Sample {idx + 1}
                </button>
              ))}
            </div>
          </>
        )}

        {inputMode === "register" && (
          <RegisterScanPanel
            lang={lang}
            sarvamLive={sarvamLive}
            onExtracted={(extracted, src) =>
              void handleExternalExtract(extracted, src)
            }
            onToast={onToast}
          />
        )}

        {inputMode === "phone" && (
          <VoiceAgentPanel
            sarvamLive={sarvamLive}
            reports={reports}
            onSaveReport={onSaveReport}
            onDuplicateFound={onDuplicateFound}
            onEmergencyDetected={onEmergencyDetected}
            onGoToQueue={() => onGoToQueue?.()}
            onToast={onToast}
            onUseCallReport={(transcript) => {
              setInputMode("voice");
              void handleExternalExtract(transcript, "phone");
            }}
          />
        )}

        <div className="mt-4">
          <label
            htmlFor="vh-transcript"
            className="text-xs font-extrabold uppercase tracking-wider text-[#a9c3e8]"
          >
            Voice transcript / type report
          </label>
          <textarea
            id="vh-transcript"
            rows={3}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setTranslatedText(null);
            }}
            placeholder="Example: Mahbubnagar, 5 people fever, 3 houses, since yesterday"
            className="vh-input mt-1.5 resize-y"
          />
          {translatedText && (
            <div className="vh-enter-snap mt-1.5 rounded-xl border border-sky-500/35 bg-sky-950/40 px-3 py-2 text-xs text-sky-100">
              <span className="font-extrabold text-sky-300">
                Mayura (English):{" "}
              </span>
              {translatedText}
            </div>
          )}
          {(brainReasoning || followUpQuestion) && (
            <div className="vh-enter-snap mt-1.5 rounded-xl border border-violet-400/35 bg-violet-950/35 px-3 py-2 text-xs text-violet-100">
              <div className="flex items-center gap-1.5 font-extrabold text-violet-300">
                <Brain className="h-3.5 w-3.5" aria-hidden="true" />
                Sarvam 105B Brain
              </div>
              {brainReasoning && <p className="mb-0 mt-1">{brainReasoning}</p>}
              {followUpQuestion && (
                <p className="mb-0 mt-1 text-amber-200">
                  Follow-up check: {followUpQuestion}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="vh-village"
              className="text-xs font-extrabold uppercase tracking-wider text-[#a9c3e8]"
            >
              Village
            </label>
            <select
              id="vh-village"
              value={village}
              onChange={(e) => setVillage(e.target.value)}
              className="vh-input mt-1"
            >
              {VILLAGES.map((v) => (
                <option key={v.name} value={v.name}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="vh-symptom"
              className="text-xs font-extrabold uppercase tracking-wider text-[#a9c3e8]"
            >
              Symptom
            </label>
            <select
              id="vh-symptom"
              value={symptom}
              onChange={(e) => setSymptom(e.target.value as Symptom)}
              className="vh-input mt-1"
            >
              {SYMPTOMS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="vh-people"
              className="text-xs font-extrabold uppercase tracking-wider text-[#a9c3e8]"
            >
              People sick
            </label>
            <input
              id="vh-people"
              type="number"
              min={1}
              max={500}
              value={people}
              onChange={(e) => setPeople(Math.max(1, Number(e.target.value) || 1))}
              className="vh-input mt-1"
            />
          </div>

          <div>
            <label
              htmlFor="vh-houses"
              className="text-xs font-extrabold uppercase tracking-wider text-[#a9c3e8]"
            >
              Different houses
            </label>
            <input
              id="vh-houses"
              type="number"
              min={1}
              max={500}
              value={houses}
              onChange={(e) => setHouses(Math.max(1, Number(e.target.value) || 1))}
              className="vh-input mt-1"
            />
          </div>

          <div>
            <label
              htmlFor="vh-reporter"
              className="text-xs font-extrabold uppercase tracking-wider text-[#a9c3e8]"
            >
              Reporter
            </label>
            <select
              id="vh-reporter"
              value={reporter}
              onChange={(e) => setReporter(e.target.value as ReporterType)}
              className="vh-input mt-1"
            >
              {REPORTERS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="vh-context"
              className="text-xs font-extrabold uppercase tracking-wider text-[#a9c3e8]"
            >
              Context
            </label>
            <select
              id="vh-context"
              value={context}
              onChange={(e) => setContext(e.target.value as ContextType)}
              className="vh-input mt-1"
            >
              {CONTEXTS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <label className="mt-3 flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#1e3a5f] bg-[#07182c] p-3 text-xs font-semibold leading-snug text-[#dbeafe]">
          <input
            type="checkbox"
            checked={severity}
            onChange={(e) => setSeverity(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-amber-500"
          />
          <span>
            Danger sign: blood in stool, fits, confusion, child not drinking, or
            death
          </span>
        </label>

        <button
          type="button"
          onClick={() => void handleUnderstand()}
          disabled={Boolean(voiceBusy)}
          className="mt-4 min-h-12 w-full rounded-full bg-emerald-600 px-5 py-3.5 text-base font-black text-white shadow-lg shadow-emerald-950/50 transition hover:bg-emerald-500 active:scale-[0.98] disabled:opacity-60"
        >
          Understand report → read back
        </button>

        {pending && (
          <div className="vh-enter-snap mt-4 rounded-2xl border border-blue-500/80 bg-[#172554] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="text-sm font-black text-blue-100">
                Read-back ({lang})
              </strong>
              <button
                type="button"
                onClick={() =>
                  void handleSpeak("readback", readbackText, readbackTranslated)
                }
                disabled={speakingId === "readback"}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-blue-600 px-3 py-1 text-xs font-bold text-white transition hover:bg-blue-500 disabled:opacity-60"
              >
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                {speakingId === "readback" ? "Speaking…" : "Listen"}
              </button>
            </div>
            <p className="mb-0 mt-2 text-sm leading-relaxed text-blue-50">
              {readbackTranslated ?? readbackText}
            </p>
            {readbackTranslated && (
              <p className="mb-0 mt-1 text-xs text-blue-200/80">
                {readbackText}
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-sm font-extrabold text-white transition hover:bg-emerald-500 active:scale-95"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Yes, save
              </button>
              <button
                type="button"
                onClick={() => setPending(null)}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#12365e] px-4 py-2 text-sm font-extrabold text-[#dbeafe] transition hover:bg-[#194678] active:scale-95"
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
                No, edit
              </button>
            </div>
          </div>
        )}

        <p className="mb-0 mt-4 text-xs leading-relaxed text-[#a9c3e8]">
          Safety: no diagnosis, no medicine name, no dose, no cure promise.
          Basic care only — water/ORS, rest, and PHC or 108 for danger signs.
        </p>
      </div>

      {/* Right column: Signal level, why-flagged, demo flow, reports today */}
      <div className="vh-card p-4 sm:p-5">
        <h2 className="m-0 text-xl font-black">Signal level</h2>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {TIER_ITEMS.map((item) => {
            const isActive = item.tier === activeTier;
            return (
              <div
                key={item.tier}
                className={`rounded-2xl border p-3 text-center transition ${
                  isActive
                    ? "border-white/60 bg-[#102b4a] ring-2 ring-white/25"
                    : "border-[#2a4d77] bg-[#0a1d33]"
                }`}
              >
                <div className={`text-sm font-black ${item.textClass}`}>
                  ● {item.tier.toUpperCase()}
                </div>
                <small className="mt-0.5 block text-[11px] font-semibold text-[#a9c3e8]">
                  {item.sub}
                </small>
              </div>
            );
          })}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
          <h3 className="m-0 text-base font-black">Why flagged?</h3>
          {whyState && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => void handleExplainWithBrain()}
                disabled={Boolean(voiceBusy)}
                className="inline-flex min-h-8 items-center gap-1 rounded-full bg-violet-700/80 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-violet-600 disabled:opacity-60"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                105B Explain
              </button>
              {LANGUAGE_CONFIG[lang].code !== "en-IN" && (
                <button
                  type="button"
                  onClick={() => void handleTranslateWhy()}
                  className="inline-flex min-h-8 items-center gap-1 rounded-full bg-[#12365e] px-2.5 py-1 text-[11px] font-bold text-[#dbeafe] hover:bg-[#194678]"
                >
                  <Languages className="h-3.5 w-3.5" aria-hidden="true" />
                  Translate
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  void handleSpeak(
                    "why",
                    brainWhyText ?? `${whyState.summary} ${whyState.guidance}`,
                    whyTranslated
                  )
                }
                disabled={speakingId === "why"}
                className="inline-flex min-h-8 items-center gap-1 rounded-full bg-[#12365e] px-2.5 py-1 text-[11px] font-bold text-[#dbeafe] hover:bg-[#194678] disabled:opacity-60"
              >
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                {speakingId === "why" ? "Speaking…" : "Listen"}
              </button>
            </div>
          )}
        </div>

        <div className="mt-2 rounded-2xl border border-dashed border-amber-500 bg-[#111827] p-4 text-sm leading-relaxed">
          {whyState ? (
            <>
              <div className="font-black" style={{ color: tierColor(whyState.tier) }}>
                {whyState.tier.toUpperCase()}
              </div>
              <p className="mb-0 mt-1 text-[#eef6ff]">
                {whyTranslated ?? `${whyState.summary} ${whyState.guidance}`}
              </p>
              {brainWhyText && (
                <p className="mb-0 mt-2 rounded-xl border border-violet-500/30 bg-violet-950/35 px-3 py-2 text-xs text-violet-100">
                  <strong className="text-violet-300">Sarvam 105B: </strong>
                  {brainWhyText}
                </p>
              )}
              {whyState.factors.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {whyState.factors.map((f) => (
                    <span
                      key={f}
                      className="rounded-full border border-amber-500/40 bg-amber-950/50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200"
                    >
                      {f}
                    </span>
                  ))}
                </div>
              )}
            </>
          ) : (
            <span className="text-[#a9c3e8]">
              Submit a report. The reason will show here in plain words — count,
              houses, time, place, and severity. No black-box claim.
            </span>
          )}
        </div>

        <h3 className="mb-1.5 mt-5 text-base font-black">Demo flow</h3>
        <ol className="m-0 list-decimal space-y-1 pl-5 text-xs leading-relaxed text-[#a9c3e8]">
          <li>3 fever → Log, officer not disturbed.</li>
          <li>More houses report → Watch.</li>
          <li>Diarrhoea + same water source → Verify.</li>
          <li>ASHA verifies in queue → Alert.</li>
          <li>Chest pain → Emergency Mode.</li>
        </ol>

        <div className="mb-2 mt-5 flex items-center justify-between gap-2">
          <h3 className="m-0 text-base font-black">
            Reports today ({reports.length})
          </h3>
          <button
            type="button"
            onClick={onResetDemo}
            className="inline-flex min-h-8 items-center gap-1 rounded-full bg-[#12365e] px-3 py-1 text-[11px] font-bold text-[#dbeafe] hover:bg-[#194678]"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Reset demo
          </button>
        </div>

        <div className="space-y-2">
          {reports.map((r) => (
            <div
              key={r.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-[#1e3a5f] bg-[#0a1d33] p-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-sm font-extrabold text-[#eef6ff]">
                  <span
                    className="inline-block h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: tierColor(r.tier) }}
                  />
                  <span className="truncate">
                    {r.village} · {r.symptom}
                  </span>
                </div>
                <div className="mt-0.5 text-xs text-[#a9c3e8]">
                  {r.people} people · {r.houses} houses · {r.reporter} ·{" "}
                  {r.status}
                </div>
              </div>
              <span
                className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-black text-slate-950"
                style={{ backgroundColor: tierColor(r.tier) }}
              >
                {r.tier}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

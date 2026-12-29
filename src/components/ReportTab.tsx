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
} from "@/lib/data";
import { getStatePreset, STATE_DISTRICT_PRESETS } from "@/lib/states-data";
import {
  detectLanguageFromText,
  EMERGENCY_REPLIES,
  formatTeluguReadback,
  formatTeluguWhyText,
  getPersonalCareReply,
  GREETING_REPLIES,
  hasEnglishWords,
  isEmergencyMessage,
  isGreetingMessage,
  isNegationOrNoIllnessMessage,
  isNonOutbreakPersonalMessage,
  isPersonalCareMessage,
  localizeMsg,
  MISSING_COUNTS_REPLIES,
  NO_ILLNESS_REPLIES,
  OPTIONAL_FOLLOW_UPS,
  resolveSpokenLanguage,
} from "@/lib/language-replies";
import { translateReportStatus, translateWhyFactor, UI_TEXT } from "@/lib/ui-i18n";
import {
  aggregateVillage,
  evaluateTier,
  findDuplicateReport,
  formatPreviewGuidance,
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
  acquireMicStream,
  analyzeWithBrain,
  type BrainIntent,
  createSilenceDetector,
  explainSignalWithBrain,
  muteMicStream,
  normalizeRecordingMime,
  pickAudioMimeType,
  playBase64Audio,
  primeMobileAudio,
  SarvamClientError,
  stopActiveAudio,
  synthesizeSpeech,
  transcribeAudio,
  translateText,
} from "@/lib/voice-client";
import { RegisterScanPanel } from "./RegisterScanPanel";
import { VoiceAgentPanel } from "./VoiceAgentPanel";

const MAX_RECORD_SECONDS = 28;

interface ReportTabProps {
  lang: LanguageName;
  stateId?: string;
  onStateChange?: (stateId: string) => void;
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
  onClearSignal?: () => void;
  onGoToQueue?: () => void;
  onResetDemo: () => void;
  onToast: (message: string) => void;
}

const TIER_ITEMS: Array<{
  tier: Tier;
  sub: string;
  textClass: string;
  dotColor: string;
}> = [
  { tier: "Log", sub: "record only", textClass: "text-[#165A38]", dotColor: "#1F6E47" },
  { tier: "Watch", sub: "rising", textClass: "text-[#9A5B08]", dotColor: "#C5890A" },
  { tier: "Verify", sub: "ASHA check", textClass: "text-[#B45309]", dotColor: "#D97706" },
  { tier: "Alert", sub: "officer action", textClass: "text-[#B42318]", dotColor: "#DC2626" },
];

export function ReportTab({
  lang,
  stateId = "telangana",
  onStateChange,
  sarvamLive,
  reports,
  activeTier,
  whyState,
  onSaveReport,
  onDuplicateFound,
  onEmergencyDetected,
  onLanguageDetected,
  onClearSignal,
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
  const [formError, setFormError] = useState<string | null>(null);
  const [formTouched, setFormTouched] = useState(false);
  const [panelResetKey, setPanelResetKey] = useState(0);
  const activePreset = getStatePreset(stateId);
  const activeDistricts = activePreset.demoDistricts;
  const [village, setVillage] = useState<string>(activeDistricts[0].name);
  const selectedVillage = activeDistricts.some((v) => v.name === village)
    ? village
    : activeDistricts[0].name;
  const [symptom, setSymptom] = useState<Symptom>("Fever");
  const [people, setPeople] = useState<number>(1);
  const [houses, setHouses] = useState<number>(1);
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
  const [pendingIsPersonal, setPendingIsPersonal] = useState(false);
  const [pendingMissingCounts, setPendingMissingCounts] = useState(false);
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
  const stopSilenceRef = useRef<(() => void) | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      stopSilenceRef.current?.();
      stopSilenceRef.current = null;
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== "inactive"
      ) {
        mediaRecorderRef.current.stop();
      }
      // Mute cached stream instead of stopping tracks so browser won't re-prompt permission
      muteMicStream(mediaStreamRef.current);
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

    // Also match demo districts of the currently selected state (or Telangana sample register)
    const haystack = `${raw} ${extraEnglish ?? ""}`.toLowerCase();
    const matchedActiveDistrict = activeDistricts.find((d) =>
      haystack.includes(d.name.toLowerCase())
    );
    const matchedAnyPreset = STATE_DISTRICT_PRESETS.find((preset) =>
      preset.demoDistricts.some((d) => haystack.includes(d.name.toLowerCase()))
    );
    if (!matchedActiveDistrict && matchedAnyPreset && onStateChange) {
      onStateChange(matchedAnyPreset.id);
    }

    const nextVillage =
      brainFields?.village ??
      parsedExtra.village ??
      parsedPrimary.village ??
      matchedActiveDistrict?.name ??
      selectedVillage;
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
    missingCounts: boolean;
  }> {
    const replyLang: LanguageName =
      replyLangOverride ??
      detectLanguageFromText(raw) ??
      lang;

    const combined = `${raw} ${englishVersion ?? ""}`;
    const emergencyCheck = isEmergencyMessage(combined);
    const greetingCheck =
      isGreetingMessage(raw) ||
      Boolean(englishVersion && isGreetingMessage(englishVersion));
    const negationCheck =
      isNegationOrNoIllnessMessage(raw) ||
      Boolean(englishVersion && isNegationOrNoIllnessMessage(englishVersion));
    const nonOutbreakPersonal = isNonOutbreakPersonalMessage(combined);
    const personalCheck = nonOutbreakPersonal || isPersonalCareMessage(combined);

    if (greetingCheck || negationCheck) {
      const reply = greetingCheck
        ? GREETING_REPLIES[replyLang]
        : NO_ILLNESS_REPLIES[replyLang];
      return {
        input: {
          village: selectedVillage,
          symptom,
          people: 1,
          houses: 1,
          reporter,
          context: "None",
          severity: false,
          rawTranscript: raw.trim() || undefined,
          translatedTranscript: englishVersion?.trim() || undefined,
          sourceLang: sourceLang ?? LANGUAGE_CONFIG[replyLang].code,
          sourceChannel: channel,
        },
        intent: "personal_question",
        replyLang,
        careAnswer: reply,
        followUpQuestion: null,
        missingCounts: false,
      };
    }

    const parsedRawCounts = parseReportText(raw);
    const parsedEnCounts = englishVersion ? parseReportText(englishVersion) : {};

    if (sarvamLive && raw.trim()) {
      setVoiceBusy(
        localizeMsg(lang, "Analyzing with Sarvam 105B Brain…", "విశ్లేషిస్తోంది…")
      );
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
          : nonOutbreakPersonal
            ? "personal_question"
            : res.intent;
        const hasPeopleCount =
          brainFields.people != null ||
          parsedEnCounts.people != null ||
          parsedRawCounts.people != null;
        const hasHousesCount =
          brainFields.houses != null ||
          parsedEnCounts.houses != null ||
          parsedRawCounts.houses != null;
        const missingCounts =
          finalIntent === "community_report" &&
          (!hasPeopleCount || !hasHousesCount);
        const careLangOk =
          Boolean(res.careAnswer) &&
          (resolvedLang === "English"
            ? true
            : detectLanguageFromText(res.careAnswer!) === resolvedLang &&
              (resolvedLang !== "Telugu" || !hasEnglishWords(res.careAnswer!)));
        const localizedCare =
          finalIntent === "emergency"
            ? careLangOk
              ? res.careAnswer!
              : EMERGENCY_REPLIES[resolvedLang]
            : finalIntent === "personal_question"
              ? careLangOk
                ? res.careAnswer!
                : getPersonalCareReply(combined, resolvedLang)
              : null;
        const followLangOk =
          Boolean(res.followUpQuestion) &&
          (resolvedLang === "English"
            ? true
            : detectLanguageFromText(res.followUpQuestion!) === resolvedLang &&
              (resolvedLang !== "Telugu" ||
                !hasEnglishWords(res.followUpQuestion!)));
        const localizedFollow =
          finalIntent === "emergency"
            ? null
            : finalIntent === "personal_question"
              ? followLangOk
                ? res.followUpQuestion!
                : OPTIONAL_FOLLOW_UPS[resolvedLang]
              : followLangOk
                ? res.followUpQuestion
                : null;
        const displayNote = localizedCare ?? res.reasoning;
        const input =
          finalIntent === "personal_question"
            ? {
                village: selectedVillage,
                symptom,
                people: 1,
                houses: 1,
                reporter,
                context: "None" as ContextType,
                severity: false,
                rawTranscript: raw.trim() || undefined,
                translatedTranscript: englishVersion?.trim() || undefined,
                sourceLang: sourceLang ?? LANGUAGE_CONFIG[resolvedLang].code,
                sourceChannel: channel,
                brainReasoning: displayNote ?? undefined,
                followUpQuestion: localizedFollow ?? undefined,
              }
            : applyParsedFields(
                raw,
                englishVersion,
                brainFields,
                channel,
                displayNote,
                localizedFollow
              );
        if (finalIntent === "personal_question") {
          setBrainReasoning(displayNote ?? null);
          setFollowUpQuestion(localizedFollow ?? null);
        }
        return {
          input,
          intent: finalIntent,
          replyLang: resolvedLang,
          careAnswer: localizedCare,
          followUpQuestion: localizedFollow,
          missingCounts,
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
        missingCounts: false,
      };
    }

    if (personalCheck) {
      const care = getPersonalCareReply(combined, replyLang);
      const optionalFollow = OPTIONAL_FOLLOW_UPS[replyLang];
      setBrainReasoning(care);
      setFollowUpQuestion(optionalFollow);
      return {
        input: {
          village: selectedVillage,
          symptom,
          people: 1,
          houses: 1,
          reporter,
          context: "None",
          severity: false,
          rawTranscript: raw.trim() || undefined,
          translatedTranscript: englishVersion?.trim() || undefined,
          sourceLang: sourceLang ?? LANGUAGE_CONFIG[replyLang].code,
          sourceChannel: channel,
          brainReasoning: care,
          followUpQuestion: optionalFollow,
        },
        intent: "personal_question",
        replyLang,
        careAnswer: care,
        followUpQuestion: optionalFollow,
        missingCounts: false,
      };
    }

    const hasPeopleLocal =
      parsedEnCounts.people != null || parsedRawCounts.people != null;
    const hasHousesLocal =
      parsedEnCounts.houses != null || parsedRawCounts.houses != null;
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
      missingCounts: !hasPeopleLocal || !hasHousesLocal,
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
      onToast(
        localizeMsg(
          lang,
          "Voice reply ready — tap Listen to play audio.",
          "సమాధానం సిద్ధంగా ఉంది — వినండి బటన్ నొక్కండి."
        )
      );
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
      missingCounts?: boolean;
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

    const rawForGuard = (input.rawTranscript ?? "").trim();
    const trForGuard = (input.translatedTranscript ?? "").trim();
    const isBlockedGreeting =
      (rawForGuard.length > 0 && isGreetingMessage(rawForGuard)) ||
      (trForGuard.length > 0 && isGreetingMessage(trForGuard));
    const isBlockedNegation =
      (rawForGuard.length > 0 && isNegationOrNoIllnessMessage(rawForGuard)) ||
      (trForGuard.length > 0 && isNegationOrNoIllnessMessage(trForGuard));
    const isBlockedNonReport =
      isBlockedGreeting ||
      isBlockedNegation ||
      isNonOutbreakPersonalMessage(`${rawForGuard} ${trForGuard}`);
    const isPersonal =
      isBlockedNonReport ||
      (intent === "personal_question" && Boolean(careAnswer));
    const isMissingCounts = !isPersonal && Boolean(options?.missingCounts);
    const resolvedPersonalText =
      careAnswer ??
      (isBlockedGreeting
        ? GREETING_REPLIES[effectiveLang]
        : isBlockedNegation
          ? NO_ILLNESS_REPLIES[effectiveLang]
          : getPersonalCareReply(rawForGuard, effectiveLang));
    const readbackContent = isPersonal
      ? `${resolvedPersonalText}${followUp && !isBlockedGreeting && !isBlockedNegation ? ` ${followUp}` : ""}`
      : isMissingCounts
        ? MISSING_COUNTS_REPLIES[effectiveLang]
        : effectiveLang === "Telugu"
          ? formatTeluguReadback(
              input.village,
              input.symptom,
              input.people,
              input.houses
            )
          : formatReadbackText(input);

    const nextKey = `${effectiveLang}:${readbackContent}`;
    setPending(input);
    setPendingIsPersonal(isPersonal);
    setPendingMissingCounts(isMissingCounts);
    if (isMissingCounts) {
      setFormError(MISSING_COUNTS_REPLIES[effectiveLang]);
    }
    setReadbackText(readbackContent);
    setReadbackTranslation(null);

    const targetCode = LANGUAGE_CONFIG[effectiveLang].code;
    let localized = readbackContent;
    let alreadyLocalized =
      isPersonal ||
      isMissingCounts ||
      effectiveLang === "Telugu" ||
      targetCode === "en-IN";

    if (sarvamLive && !alreadyLocalized) {
      try {
        const res = await translateText(readbackContent, "en-IN", targetCode);
        localized = res.translated_text;
        alreadyLocalized = true;
        setReadbackTranslation({ key: nextKey, text: res.translated_text });
      } catch {
        // Keep English read-back visible if translation fails
      }
    } else if (
      (isPersonal || isMissingCounts || effectiveLang === "Telugu") &&
      targetCode !== "en-IN"
    ) {
      // Already generated in pure native script
      setReadbackTranslation({ key: nextKey, text: readbackContent });
    }

    if (options?.autoSpeak !== false && sarvamLive) {
      void autoSpeakReply(localized, alreadyLocalized, effectiveLang);
    }
  }

  function clearPreviousAnswer() {
    stopActiveAudio();
    setSpeakingId(null);
    setPending(null);
    setPendingIsPersonal(false);
    setPendingMissingCounts(false);
    setReadbackText("");
    setReadbackTranslation(null);
    setBrainReasoning(null);
    setFollowUpQuestion(null);
    setTranslatedText(null);
    setBrainWhy(null);
    setWhyTranslation(null);
    setFormError(null);
    onClearSignal?.();
  }

  function resetReportForm() {
    clearPreviousAnswer();
    setText("");
    setSourceLang(null);
    setFormError(null);
    setFormTouched(false);
    setPanelResetKey((k) => k + 1);
    setVillage(activeDistricts[0].name);
    setSymptom("Fever");
    setPeople(1);
    setHouses(1);
    setContext("None");
    setSeverity(false);
  }

  function runSample(idx: number) {
    primeMobileAudio();
    clearPreviousAnswer();
    const sample = LANGUAGE_CONFIG[lang].samples[idx % 3];
    setText(sample);
    setSourceLang(LANGUAGE_CONFIG[lang].code);
    if (isEmergencyMessage(sample)) {
      const emLang = detectLanguageFromText(sample) ?? lang;
      onEmergencyDetected(EMERGENCY_REPLIES[emLang], emLang);
      return;
    }
    const input = applyParsedFields(sample, undefined, null, "voice");
    void openReadback(input, { autoSpeak: true });
  }

  async function handleExternalExtract(
    raw: string,
    channel: "register" | "phone"
  ) {
    primeMobileAudio();
    clearPreviousAnswer();
    const cleaned = raw.trim();
    if (!cleaned) {
      onToast(
        localizeMsg(
          lang,
          "No readable text found. Please try again with a clearer photo or voice.",
          "చదవగల పాఠ్యం కనిపించలేదు. మళ్లీ స్పష్టమైన ఫోటో లేదా వాయిస్ ప్రయత్నించండి."
        )
      );
      return;
    }
    setText(cleaned);
    setSourceLang("en-IN");
    if (isEmergencyMessage(cleaned)) {
      const emLang = detectLanguageFromText(cleaned) ?? lang;
      onEmergencyDetected(EMERGENCY_REPLIES[emLang], emLang);
      return;
    }
    if (isNegationOrNoIllnessMessage(cleaned)) {
      const nLang = detectLanguageFromText(cleaned) ?? lang;
      const msg = NO_ILLNESS_REPLIES[nLang];
      const nextKey = `${nLang}:${msg}`;
      setPending({
        village: selectedVillage,
        symptom,
        people: 1,
        houses: 1,
        reporter,
        context: "None",
        severity: false,
        rawTranscript: cleaned,
        sourceLang: LANGUAGE_CONFIG[nLang].code,
        sourceChannel: channel,
      });
      setPendingIsPersonal(true);
      setReadbackText(msg);
      setReadbackTranslation({ key: nextKey, text: msg });
      if (sarvamLive) void autoSpeakReply(msg, true, nLang);
      return;
    }
    if (isGreetingMessage(cleaned)) {
      const gLang = detectLanguageFromText(cleaned) ?? lang;
      const msg = GREETING_REPLIES[gLang];
      const nextKey = `${gLang}:${msg}`;
      setPending({
        village: selectedVillage,
        symptom,
        people: 1,
        houses: 1,
        reporter,
        context: "None",
        severity: false,
        rawTranscript: cleaned,
        sourceLang: LANGUAGE_CONFIG[gLang].code,
        sourceChannel: channel,
      });
      setPendingIsPersonal(true);
      setReadbackText(msg);
      setReadbackTranslation({ key: nextKey, text: msg });
      if (sarvamLive) void autoSpeakReply(msg, true, gLang);
      return;
    }
    const result = await extractWithSarvamBrain(cleaned, cleaned, channel);
    await openReadback(result.input, {
      intent: result.intent,
      careAnswer: result.careAnswer,
      followUpQuestion: result.followUpQuestion,
      missingCounts: result.missingCounts,
      autoSpeak: true,
    });
  }

  function stopRecordingTracks() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    stopSilenceRef.current?.();
    stopSilenceRef.current = null;
    // Mute instead of stopping track so browser keeps mic permission granted
    muteMicStream(mediaStreamRef.current);
    setIsRecording(false);
    setRecordSeconds(0);
  }

  async function processRecordedAudio(
    blob: Blob,
    extension: string
  ) {
    setVoiceBusy(
      localizeMsg(lang, "Transcribing with Sarvam Saaras…", "మీ మాటను వింటోంది…")
    );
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
        onToast(
          localizeMsg(
            lang,
            "No speech detected. Please speak closer to the mic or type.",
            "మాట వినిపించలేదు. మైక్‌కు దగ్గరగా మాట్లాడండి లేదా టైప్ చేయండి."
          )
        );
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

      // Instant emergency escalation — do not wait for Mayura/105B round-trips
      if (isEmergencyMessage(transcript)) {
        const emReply = EMERGENCY_REPLIES[spokenLang];
        clearPreviousAnswer();
        onEmergencyDetected(emReply, spokenLang);
        onToast(
          localizeMsg(
            spokenLang,
            `Emergency detected (${spokenLang}) — call 108 now.`,
            "అత్యవసరం గుర్తించబడింది — వెంటనే 108 కు కాల్ చేయండి."
          )
        );
        return;
      }

      // Warm greeting reply — no medical advice, no fever preview, no save button
      if (isNegationOrNoIllnessMessage(transcript)) {
        const noIllness = NO_ILLNESS_REPLIES[spokenLang];
        const nextKey = `${spokenLang}:${noIllness}`;
        clearPreviousAnswer();
        setPending({
          village: selectedVillage,
          symptom,
          people: 1,
          houses: 1,
          reporter,
          context: "None",
          severity: false,
          rawTranscript: transcript,
          sourceLang: detectedCode,
          sourceChannel: "voice",
        });
        setPendingIsPersonal(true);
        setReadbackText(noIllness);
        setReadbackTranslation({ key: nextKey, text: noIllness });
        if (sarvamLive) void autoSpeakReply(noIllness, true, spokenLang);
        return;
      }

      if (isGreetingMessage(transcript)) {
        const greeting = GREETING_REPLIES[spokenLang];
        const nextKey = `${spokenLang}:${greeting}`;
        clearPreviousAnswer();
        setPending({
          village: selectedVillage,
          symptom,
          people: 1,
          houses: 1,
          reporter,
          context: "None",
          severity: false,
          rawTranscript: transcript,
          sourceLang: detectedCode,
          sourceChannel: "voice",
        });
        setPendingIsPersonal(true);
        setReadbackText(greeting);
        setReadbackTranslation({ key: nextKey, text: greeting });
        if (sarvamLive) void autoSpeakReply(greeting, true, spokenLang);
        return;
      }

      let englishVersion: string | undefined;
      if (detectedCode !== "en-IN") {
        setVoiceBusy(
          localizeMsg(
            spokenLang,
            "Translating with Sarvam Mayura…",
            "అనువదిస్తోంది…"
          )
        );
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
        missingCounts: result.missingCounts,
        autoSpeak: true,
      });
      onToast(
        result.replyLang === "Telugu"
          ? result.intent === "personal_question"
            ? "ప్రాథమిక జాగ్రత్త సమాధానం సిద్ధం — వినిపిస్తోంది."
            : result.intent === "emergency"
              ? "అత్యవసర 108 సూచన వినిపిస్తోంది."
              : "మీ నివేదిక సిద్ధమైంది — వినిపిస్తోంది."
          : result.intent === "personal_question"
            ? `Basic care answer ready (${result.replyLang}) — speaking reply now.`
            : result.intent === "emergency"
              ? `Emergency detected (${result.replyLang}) — speaking 108 guidance.`
              : `Voice report processed (${result.replyLang}). Speaking read-back.`
      );
    } catch (err) {
      if (err instanceof SarvamClientError && err.code === "NOT_CONFIGURED") {
        onToast(
          localizeMsg(
            lang,
            "Demo voice mode active. Using sample report.",
            "డెమో వాయిస్ మోడ్‌లో ఉంది. నమూనా నివేదిక చూపిస్తున్నాము."
          )
        );
        runSample(sampleIdx);
        setSampleState({ lang, idx: sampleIdx + 1 });
      } else {
        onToast(
          lang === "Telugu"
            ? "వాయిస్ నివేదికను చదవలేకపోయాము. మళ్లీ ప్రయత్నించండి."
            : err instanceof Error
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

    // Clear previous reply immediately so old answers never stay on screen
    clearPreviousAnswer();

    if (!sarvamLive) {
      setVoiceBusy(
        localizeMsg(lang, "Simulating voice report…", "నమూనా నివేదిక సిద్ధమవుతోంది…")
      );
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
        localizeMsg(
          lang,
          "Microphone recording is not supported in this browser. Use a sample chip or type below.",
          "ఈ బ్రౌజర్‌లో మైక్ రికార్డింగ్ అందుబాటులో లేదు. నమూనా బటన్ నొక్కండి లేదా టైప్ చేయండి."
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

      // Auto-stop smoothly after ~1.7s of silence once speech is heard
      stopSilenceRef.current?.();
      stopSilenceRef.current = createSilenceDetector(stream, () => {
        if (recorder.state === "recording") {
          recorder.stop();
        }
      });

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
        localizeMsg(
          lang,
          "Microphone permission denied. Tap a sample chip or type your report.",
          "మైక్ అనుమతి ఇవ్వలేదు. నమూనా బటన్ నొక్కండి లేదా టైప్ చేయండి."
        )
      );
    }
  }

  async function handleUnderstand() {
    primeMobileAudio();
    clearPreviousAnswer();
    let englishVersion = translatedText ?? undefined;
    const raw = text.trim();

    if (raw && isEmergencyMessage(raw)) {
      const emLang = detectLanguageFromText(raw) ?? lang;
      if (emLang !== lang) onLanguageDetected?.(emLang);
      onEmergencyDetected(EMERGENCY_REPLIES[emLang], emLang);
      return;
    }

    if (raw && isNegationOrNoIllnessMessage(raw)) {
      const nLang = detectLanguageFromText(raw) ?? lang;
      if (nLang !== lang) onLanguageDetected?.(nLang);
      const noIllness = NO_ILLNESS_REPLIES[nLang];
      const nextKey = `${nLang}:${noIllness}`;
      setPending({
        village: selectedVillage,
        symptom,
        people: 1,
        houses: 1,
        reporter,
        context: "None",
        severity: false,
        rawTranscript: raw,
        sourceLang: LANGUAGE_CONFIG[nLang].code,
        sourceChannel: "manual",
      });
      setPendingIsPersonal(true);
      setReadbackText(noIllness);
      setReadbackTranslation({ key: nextKey, text: noIllness });
      if (sarvamLive) void autoSpeakReply(noIllness, true, nLang);
      return;
    }

    if (raw && isGreetingMessage(raw)) {
      const gLang = detectLanguageFromText(raw) ?? lang;
      if (gLang !== lang) onLanguageDetected?.(gLang);
      const greeting = GREETING_REPLIES[gLang];
      const nextKey = `${gLang}:${greeting}`;
      setPending({
        village: selectedVillage,
        symptom,
        people: 1,
        houses: 1,
        reporter,
        context: "None",
        severity: false,
        rawTranscript: raw,
        sourceLang: LANGUAGE_CONFIG[gLang].code,
        sourceChannel: "manual",
      });
      setPendingIsPersonal(true);
      setReadbackText(greeting);
      setReadbackTranslation({ key: nextKey, text: greeting });
      if (sarvamLive) void autoSpeakReply(greeting, true, gLang);
      return;
    }

    if (raw && sarvamLive && LANGUAGE_CONFIG[lang].code !== "en-IN" && !englishVersion) {
      setVoiceBusy(
        localizeMsg(lang, "Translating report text…", "నివేదికను అనువదిస్తోంది…")
      );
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
        missingCounts: result.missingCounts,
        autoSpeak: true,
      });
      return;
    }

    if (!raw && !formTouched) {
      const msg = localizeMsg(
        lang,
        "Please speak or type a health report, or edit the form details below before saving.",
        "దయచేసి ముందుగా మాట్లాడండి లేదా టైప్ చేయండి, లేదా కింది వివరాలను మార్చి సేవ్ చేయండి."
      );
      setFormError(msg);
      onToast(msg);
      return;
    }

    const safePeople = Math.round(Number(people));
    const safeHouses = Math.round(Number(houses));
    if (!raw) {
      if (!Number.isFinite(safePeople) || safePeople < 1 || safePeople > 500) {
        const msg = localizeMsg(
          lang,
          "Enter sick people between 1 and 500.",
          "బాధితుల సంఖ్య 1 నుండి 500 మధ్య నమోదు చేయండి."
        );
        setFormError(msg);
        onToast(msg);
        return;
      }
      if (!Number.isFinite(safeHouses) || safeHouses < 1 || safeHouses > 500) {
        const msg = localizeMsg(
          lang,
          "Enter different houses between 1 and 500.",
          "వేర్వేరు ఇళ్ల సంఖ్య 1 నుండి 500 మధ్య నమోదు చేయండి."
        );
        setFormError(msg);
        onToast(msg);
        return;
      }
      if (safeHouses > safePeople) {
        const msg = localizeMsg(
          lang,
          "Different houses cannot be more than sick people.",
          "వేర్వేరు ఇళ్ల సంఖ్య బాధితుల సంఖ్య కంటే ఎక్కువ ఉండకూడదు."
        );
        setFormError(msg);
        onToast(msg);
        return;
      }
    }
    setFormError(null);

    const input = {
      village: selectedVillage,
      symptom,
      people: Math.max(1, safePeople || 1),
      houses: Math.min(Math.max(1, safePeople || 1), Math.max(1, safeHouses || 1)),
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
        localizeMsg(
          lang,
          "Demo mode: AI explanation unavailable right now.",
          "డెమో మోడ్‌లో విశ్లేషణ అందుబాటులో లేదు."
        )
      );
      return;
    }
    const latest = reports[reports.length - 1];
    if (!latest) return;
    setVoiceBusy(
      localizeMsg(lang, "Generating Sarvam 105B explanation…", "వివరణ సిద్ధమవుతోంది…")
    );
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
        localizeMsg(
          lang,
          err instanceof Error
            ? err.message
            : "Could not explain with Sarvam 105B.",
          "వివరణ పొందలేకపోయాము. మళ్లీ ప్రయత్నించండి."
        )
      );
    } finally {
      setVoiceBusy(null);
    }
  }

  async function handleTranslateWhy() {
    if (!whyState) return;
    if (!sarvamLive) {
      onToast(
        localizeMsg(
          lang,
          "Demo mode: translation unavailable right now.",
          "డెమో మోడ్‌లో అనువాదం అందుబాటులో లేదు."
        )
      );
      return;
    }
    const targetCode = LANGUAGE_CONFIG[lang].code;
    if (targetCode === "en-IN") {
      setWhyTranslation(null);
      return;
    }
    setVoiceBusy(localizeMsg(lang, "Translating explanation…", "అనువదిస్తోంది…"));
    try {
      const combined = `${whyState.summary} ${whyState.guidance}`;
      const res = await translateText(combined, "en-IN", targetCode);
      setWhyTranslation({ key: whyKey, text: res.translated_text });
    } catch (err) {
      onToast(
        localizeMsg(
          lang,
          err instanceof Error ? err.message : "Translation failed.",
          "అనువాదం కాలేదు. మళ్లీ ప్రయత్నించండి."
        )
      );
    } finally {
      setVoiceBusy(null);
    }
  }

  async function handleSpeak(
    id: string,
    englishText: string,
    alreadyTranslated?: string | null
  ) {
    // Tapping while speaking stops playback immediately
    if (speakingId === id) {
      stopActiveAudio();
      setSpeakingId(null);
      return;
    }
    if (!sarvamLive) {
      onToast(
        localizeMsg(
          lang,
          "Demo mode: voice playback unavailable right now.",
          "డెమో మోడ్‌లో ఆడియో ప్లేబ్యాక్ లేదు."
        )
      );
      return;
    }
    setSpeakingId(id);
    try {
      const rawText = alreadyTranslated ?? englishText;
      const scriptLang = detectLanguageFromText(rawText);
      const effectiveLang = scriptLang ?? lang;
      const targetCode = LANGUAGE_CONFIG[effectiveLang].code;
      let toSpeak = rawText;
      if (!alreadyTranslated && !scriptLang && targetCode !== "en-IN") {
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

    const rawCheck = (pending.rawTranscript ?? "").trim();
    const trCheck = (pending.translatedTranscript ?? "").trim();
    if (
      pendingIsPersonal ||
      (!rawCheck && !formTouched) ||
      (rawCheck.length > 0 && isGreetingMessage(rawCheck)) ||
      (trCheck.length > 0 && isGreetingMessage(trCheck)) ||
      (rawCheck.length > 0 && isNegationOrNoIllnessMessage(rawCheck)) ||
      (trCheck.length > 0 && isNegationOrNoIllnessMessage(trCheck)) ||
      isNonOutbreakPersonalMessage(`${rawCheck} ${trCheck}`)
    ) {
      setPending(null);
      onToast(
        localizeMsg(
          lang,
          "Cannot save empty, greeting, or personal-care messages as a village outbreak report.",
          "ఖాళీ, నమస్కారం లేదా వ్యక్తిగత నొప్పి సందేశాలను గ్రామ నివేదికగా సేవ్ చేయలేము."
        )
      );
      return;
    }

    if (
      pendingMissingCounts ||
      !Number.isFinite(pending.people) ||
      !Number.isFinite(pending.houses) ||
      pending.people < 1 ||
      pending.houses < 1 ||
      pending.houses > pending.people
    ) {
      setPending(null);
      setFormError(MISSING_COUNTS_REPLIES[lang]);
      onToast(MISSING_COUNTS_REPLIES[lang]);
      return;
    }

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
    // Clear old fever/report fields and preview immediately after saving
    resetReportForm();
  }

  const meta = LANGUAGE_CONFIG[lang];
  const t = UI_TEXT[lang];

  // Live fever/report signal preview only for valid community reports with counts
  const previewTriage =
    pending && !pendingIsPersonal && !pendingMissingCounts
      ? (() => {
          const temp: HealthReport = {
            ...pending,
            id: "preview",
            tier: "Log",
            status: "Recorded",
            createdAt: "",
            whyFactors: [],
            whySummary: "",
            whyGuidance: "",
          };
          return evaluateTier(
            pending,
            aggregateVillage(pending.village, [...reports, temp])
          );
        })()
      : null;
  const displayedTier: Tier = previewTriage ? previewTriage.tier : activeTier;
  const displayedWhy = previewTriage
    ? {
        tier: previewTriage.tier,
        factors: previewTriage.factors,
        summary: previewTriage.summary,
        guidance: formatPreviewGuidance(previewTriage.tier),
      }
    : whyState;

  return (
    <div className="grid gap-4 lg:grid-cols-[1.06fr_0.94fr]">
      {/* Left column: Multi-channel input & report form */}
      <div className="vh-card p-5 sm:p-6">
        {/* 3-mode input switcher */}
        <div
          className="mb-5 grid grid-cols-3 gap-1.5 rounded-2xl border border-[#DDD5C4] bg-[#F0EBE0] p-1"
          role="tablist"
          aria-label="Report input channel"
        >
          {[
            { id: "voice" as const, label: t.report.modeVoice, shortLabel: t.report.modeVoiceShort, icon: Mic },
            { id: "register" as const, label: t.report.modeRegister, shortLabel: t.report.modeRegisterShort, icon: FileText },
            { id: "phone" as const, label: t.report.modePhone, shortLabel: t.report.modePhoneShort, icon: PhoneIncoming },
          ].map(({ id, label, shortLabel, icon: Icon }) => {
            const active = inputMode === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setInputMode(id);
                  setFormError(null);
                }}
                className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-extrabold transition ${
                  active
                    ? "bg-[#165A38] text-[#F7F3EA] shadow-sm"
                    : "text-[#2F3E32] hover:bg-white/75 hover:text-[#131F17]"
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
            <div className="flex flex-col items-center py-3 text-center">
              <button
                type="button"
                onClick={handleMicClick}
                disabled={Boolean(voiceBusy)}
                aria-label={isRecording ? "Stop recording" : meta.speak}
                className={`inline-flex h-28 w-28 items-center justify-center rounded-full text-[#F7F3EA] transition active:scale-95 disabled:opacity-70 sm:h-32 sm:w-32 ${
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

              <p className="mb-1.5 mt-5 text-xl font-black tracking-[-0.015em] text-[#131F17] sm:text-2xl">
                {voiceBusy
                  ? voiceBusy
                  : isRecording
                    ? `${meta.listening} (${String(recordSeconds).padStart(2, "0")}s / ${MAX_RECORD_SECONDS}s)`
                    : meta.speak}
              </p>
              <p className="m-0 max-w-md text-sm font-semibold leading-relaxed text-[#38463A]">
                {sarvamLive ? t.report.micSubLive : t.report.micSubDemo}
              </p>
            </div>

            <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
              {meta.samples.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => runSample(idx)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[#D6CEBC] bg-[#FBF9F4] px-3.5 py-1.5 text-xs font-bold text-[#1F2E22] transition hover:border-[#B4D1BD] hover:bg-[#EAF3EC] active:scale-95"
                >
                  <Play className="h-3 w-3 fill-current text-[#165A38]" aria-hidden="true" />
                  {t.report.sample} {idx + 1}
                </button>
              ))}
            </div>
          </>
        )}

        {inputMode === "register" && (
          <RegisterScanPanel
            key={panelResetKey}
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
            key={panelResetKey}
            uiLang={lang}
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
            className="text-xs font-extrabold uppercase tracking-wider text-[#38463A]"
          >
            {t.report.transcriptLabel}
          </label>
          <textarea
            id="vh-transcript"
            rows={3}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setTranslatedText(null);
              setFormError(null);
            }}
            placeholder={t.report.transcriptPlaceholder}
            className="vh-input mt-1.5 resize-y"
          />
          {translatedText && (
            <div className="vh-enter-snap mt-1.5 rounded-xl border border-[#B2CDD6] bg-[#E6F0F3] px-3 py-2 text-xs text-[#131F17]">
              <span className="font-extrabold text-[#1D4E5F]">
                Mayura (English):{" "}
              </span>
              {translatedText}
            </div>
          )}
          {(brainReasoning || followUpQuestion) && (
            <div className="vh-enter-snap mt-1.5 rounded-xl border border-[#B4D1BD] bg-[#E6F1E9] px-3 py-2 text-xs text-[#131F17]">
              <div className="flex items-center gap-1.5 font-extrabold text-[#165A38]">
                <Brain className="h-3.5 w-3.5" aria-hidden="true" />
                {t.report.brainTitle}
              </div>
              {brainReasoning && <p className="mb-0 mt-1">{brainReasoning}</p>}
              {followUpQuestion && (
                <p className="mb-0 mt-1 font-medium text-[#8A4F07]">
                  {t.report.followUpLabel} {followUpQuestion}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label
              htmlFor="vh-state"
              className="text-xs font-extrabold uppercase tracking-wider text-[#38463A]"
            >
              {localizeMsg(lang, "State (Demo Districts)", "రాష్ట్రం (నమూనా జిల్లాలు)")}
            </label>
            <select
              id="vh-state"
              value={activePreset.id}
              onChange={(e) => {
                const next = getStatePreset(e.target.value);
                onStateChange?.(next.id);
                setVillage(next.demoDistricts[0].name);
                setFormTouched(true);
              }}
              className="vh-input mt-1"
            >
              {STATE_DISTRICT_PRESETS.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.label} ({localizeMsg(lang, "Demo", "నమూనా")})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="vh-village"
              className="text-xs font-extrabold uppercase tracking-wider text-[#38463A]"
            >
              {t.report.village}
            </label>
            <select
              id="vh-village"
              value={selectedVillage}
              onChange={(e) => {
                setVillage(e.target.value);
                setFormTouched(true);
              }}
              className="vh-input mt-1"
            >
              {activeDistricts.map((v) => (
                <option key={v.name} value={v.name}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="vh-symptom"
              className="text-xs font-extrabold uppercase tracking-wider text-[#38463A]"
            >
              {t.report.symptom}
            </label>
            <select
              id="vh-symptom"
              value={symptom}
              onChange={(e) => {
                setSymptom(e.target.value as Symptom);
                setFormTouched(true);
              }}
              className="vh-input mt-1"
            >
              {SYMPTOMS.map((s) => (
                <option key={s} value={s}>
                  {t.symptoms[s]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="vh-people"
              className="text-xs font-extrabold uppercase tracking-wider text-[#38463A]"
            >
              {t.report.people}
            </label>
            <input
              id="vh-people"
              type="number"
              min={1}
              max={500}
              value={people}
              onChange={(e) => {
                setPeople(Math.max(1, Number(e.target.value) || 1));
                setFormError(null);
                setFormTouched(true);
              }}
              className="vh-input mt-1"
            />
          </div>

          <div>
            <label
              htmlFor="vh-houses"
              className="text-xs font-extrabold uppercase tracking-wider text-[#38463A]"
            >
              {t.report.houses}
            </label>
            <input
              id="vh-houses"
              type="number"
              min={1}
              max={500}
              value={houses}
              onChange={(e) => {
                setHouses(Math.max(1, Number(e.target.value) || 1));
                setFormError(null);
                setFormTouched(true);
              }}
              className="vh-input mt-1"
            />
          </div>

          <div>
            <label
              htmlFor="vh-reporter"
              className="text-xs font-extrabold uppercase tracking-wider text-[#38463A]"
            >
              {t.report.reporter}
            </label>
            <select
              id="vh-reporter"
              value={reporter}
              onChange={(e) => {
                setReporter(e.target.value as ReporterType);
                setFormTouched(true);
              }}
              className="vh-input mt-1"
            >
              {REPORTERS.map((r) => (
                <option key={r} value={r}>
                  {t.reporters[r]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="vh-context"
              className="text-xs font-extrabold uppercase tracking-wider text-[#38463A]"
            >
              {t.report.context}
            </label>
            <select
              id="vh-context"
              value={context}
              onChange={(e) => {
                setContext(e.target.value as ContextType);
                setFormTouched(true);
              }}
              className="vh-input mt-1"
            >
              {CONTEXTS.map((c) => (
                <option key={c} value={c}>
                  {t.contexts[c]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <label className="mt-3 flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#DDD5C4] bg-[#FBF9F4] p-3 text-xs font-semibold leading-snug text-[#1F2E22]">
          <input
            type="checkbox"
            checked={severity}
            onChange={(e) => {
              setSeverity(e.target.checked);
              setFormTouched(true);
            }}
            className="mt-0.5 h-4 w-4 shrink-0 accent-[#B45309]"
          />
          <span>{t.report.dangerSign}</span>
        </label>

        {formError && (
          <div
            role="alert"
            className="mt-3 rounded-xl border border-[#E0B3AD] bg-[#FDECEC] px-3.5 py-2.5 text-sm font-bold text-[#B3261E]"
          >
            {formError}
          </div>
        )}

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => void handleUnderstand()}
            disabled={Boolean(voiceBusy)}
            className="min-h-12 flex-1 rounded-full bg-[#165A38] px-5 py-3.5 text-base font-black text-[#F7F3EA] shadow-sm transition hover:bg-[#124A2E] active:scale-[0.98] disabled:opacity-60"
          >
            {t.report.understandBtn}
          </button>
          <button
            type="button"
            onClick={resetReportForm}
            disabled={Boolean(voiceBusy)}
            className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-full border border-[#D6CEBC] bg-white px-4 py-3.5 text-sm font-extrabold text-[#1F2E22] transition hover:bg-[#F0EBE0] active:scale-[0.98] disabled:opacity-60"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            {localizeMsg(lang, "Clear", "క్లియర్")}
          </button>
        </div>

        {pending && (
          <div className="vh-enter-snap mt-4 rounded-2xl border border-[#B2CDD6] bg-[#E6F0F3] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="text-sm font-black text-[#1D4E5F]">
                {t.report.readbackTitle} ({meta.nativeLabel})
              </strong>
              <button
                type="button"
                onClick={() =>
                  void handleSpeak("readback", readbackText, readbackTranslated)
                }
                className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-[#1D4E5F] px-3 py-1 text-xs font-bold text-white transition hover:bg-[#163D4B]"
              >
                {speakingId === "readback" ? (
                  <Square className="h-3 w-3 fill-white" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {speakingId === "readback"
                  ? localizeMsg(lang, "Stop", "ఆపండి")
                  : t.report.listen}
              </button>
            </div>
            <p className="mb-0 mt-2 text-base font-semibold leading-relaxed text-[#131F17]">
              {readbackTranslated ?? readbackText}
            </p>
            {lang === "English" &&
              readbackTranslated &&
              readbackTranslated !== readbackText && (
                <p className="mb-0 mt-1 text-xs text-[#2F3E32]">
                  {readbackText}
                </p>
              )}
            <div className="mt-3 flex flex-wrap gap-2">
              {!pendingIsPersonal && !pendingMissingCounts && (
                <button
                  type="button"
                  onClick={handleSave}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#165A38] px-4 py-2 text-sm font-extrabold text-white transition hover:bg-[#124A2E] active:scale-95"
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  {t.report.yesSave}
                </button>
              )}
              <button
                type="button"
                onClick={() => clearPreviousAnswer()}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[#D6CEBC] bg-white px-4 py-2 text-sm font-extrabold text-[#1F2E22] transition hover:bg-[#F0EBE0] active:scale-95"
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
                {pendingIsPersonal
                  ? localizeMsg(lang, "Done", "పూర్తయింది")
                  : t.report.noEdit}
              </button>
            </div>
          </div>
        )}

        <p className="mb-0 mt-4 text-sm font-semibold leading-relaxed text-[#38463A]">
          {t.report.safetyNote}
        </p>
      </div>

      {/* Right column: Signal level, why-flagged, demo flow, reports today */}
      <div className="vh-card p-5 sm:p-6">
        <h2 className="m-0 text-2xl font-black tracking-[-0.02em] text-[#131F17]">
          {t.report.signalLevel}
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {TIER_ITEMS.map((item) => {
            const isActive = item.tier === displayedTier;
            return (
              <div
                key={item.tier}
                className={`rounded-xl border p-3 text-center transition ${
                  isActive
                    ? "border-[#165A38] bg-[#E6F1E9] ring-1 ring-[#165A38]/25"
                    : "border-[#DDD5C4] bg-[#FBF9F4]"
                }`}
              >
                <div className={`flex items-center justify-center gap-1 text-sm font-black ${item.textClass}`}>
                  <span
                    className="inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: item.dotColor }}
                  />
                  {t.tiers[item.tier].label}
                </div>
                <small className="mt-0.5 block text-[11px] font-semibold text-[#38463A]">
                  {t.tiers[item.tier].sub}
                </small>
              </div>
            );
          })}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
          <h3 className="m-0 text-base font-black text-[#131F17]">
            {t.report.whyFlagged}
          </h3>
          {whyState && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => void handleExplainWithBrain()}
                disabled={Boolean(voiceBusy)}
                className="inline-flex min-h-8 items-center gap-1 rounded-full bg-[#165A38] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#124A2E] disabled:opacity-60"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {t.report.explain105b}
              </button>
              {LANGUAGE_CONFIG[lang].code !== "en-IN" && (
                <button
                  type="button"
                  onClick={() => void handleTranslateWhy()}
                  className="inline-flex min-h-8 items-center gap-1 rounded-full border border-[#D6CEBC] bg-white px-2.5 py-1 text-[11px] font-bold text-[#1F2E22] hover:bg-[#EAF3EC]"
                >
                  <Languages className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.report.translate}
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
                className="inline-flex min-h-8 items-center gap-1 rounded-full border border-[#D6CEBC] bg-white px-2.5 py-1 text-[11px] font-bold text-[#1F2E22] hover:bg-[#EAF3EC] disabled:opacity-60"
              >
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                {speakingId === "why" ? t.report.speaking : t.report.listen}
              </button>
            </div>
          )}
        </div>

        <div className="mt-2 rounded-2xl border border-dashed border-[#D6A656] bg-[#FCF7EA] p-4 text-sm leading-relaxed">
          {displayedWhy ? (
            <>
              <div className="font-black" style={{ color: tierColor(displayedWhy.tier) === "#34d399" ? "#165A38" : tierColor(displayedWhy.tier) === "#fde047" ? "#9A5B08" : "#B42318" }}>
                {t.tiers[displayedWhy.tier].label}
              </div>
              <p className="mb-0 mt-1 text-[#131F17]">
                {lang === "Telugu"
                  ? formatTeluguWhyText(
                      displayedWhy.tier,
                      previewTriage && pending
                        ? pending.village
                        : reports[reports.length - 1]?.village ?? selectedVillage,
                      previewTriage && pending
                        ? pending.symptom
                        : reports[reports.length - 1]?.symptom ?? symptom,
                      previewTriage && pending
                        ? pending.people
                        : reports[reports.length - 1]?.people ?? people,
                      previewTriage && pending
                        ? pending.houses
                        : reports[reports.length - 1]?.houses ?? houses,
                      Boolean(previewTriage)
                    )
                  : previewTriage
                    ? `${displayedWhy.summary} ${displayedWhy.guidance}`
                    : (whyTranslated ?? `${displayedWhy.summary} ${displayedWhy.guidance}`)}
              </p>
              {!previewTriage && brainWhyText && (
                <p className="mb-0 mt-2 rounded-xl border border-[#B4D1BD] bg-[#E6F1E9] px-3 py-2 text-xs text-[#131F17]">
                  <strong className="text-[#165A38]">{t.report.brainTitle}: </strong>
                  {brainWhyText}
                </p>
              )}
              {displayedWhy.factors.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {displayedWhy.factors.map((f) => (
                    <span
                      key={f}
                      className="rounded-full border border-[#E0B973] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#8A4F07]"
                    >
                      {translateWhyFactor(f, lang)}
                    </span>
                  ))}
                </div>
              )}
            </>
          ) : (
            <span className="text-[#38463A]">{t.report.whyEmpty}</span>
          )}
        </div>

        <h3 className="mb-1.5 mt-5 text-lg font-black text-[#131F17]">
          {t.report.demoFlowTitle}
        </h3>
        <ol className="m-0 list-decimal space-y-1.5 pl-5 text-sm font-semibold leading-relaxed text-[#38463A]">
          {t.report.demoSteps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>

        <div className="mb-2 mt-5 flex items-center justify-between gap-2">
          <h3 className="m-0 text-base font-black text-[#131F17]">
            {t.report.reportsToday} ({reports.length})
          </h3>
          <button
            type="button"
            onClick={onResetDemo}
            className="inline-flex min-h-8 items-center gap-1 rounded-full border border-[#D6CEBC] bg-white px-3 py-1 text-[11px] font-bold text-[#1F2E22] hover:bg-[#EAF3EC]"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            {t.report.resetDemo}
          </button>
        </div>

        <div className="space-y-2">
          {reports.map((r) => (
            <div
              key={r.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-[#DDD5C4] bg-[#FBF9F4] p-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-base font-black text-[#131F17]">
                  <span
                    className="inline-block h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: tierColor(r.tier) }}
                  />
                  <span className="truncate">
                    {r.village} · {t.symptoms[r.symptom] ?? r.symptom}
                  </span>
                </div>
                <div className="mt-0.5 text-[13px] font-semibold text-[#38463A]">
                  {r.people} {t.report.peopleWord} · {r.houses}{" "}
                  {t.report.housesWord} · {t.reporters[r.reporter] ?? r.reporter} ·{" "}
                  {translateReportStatus(r.status, lang)}
                </div>
              </div>
              <span
                className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-black text-[#131F17]"
                style={{ backgroundColor: tierColor(r.tier) }}
              >
                {t.tiers[r.tier].label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

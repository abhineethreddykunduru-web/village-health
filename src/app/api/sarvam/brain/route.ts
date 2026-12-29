import { NextResponse } from "next/server";
import { CONTEXTS, SYMPTOMS, VILLAGES } from "@/lib/data";
import {
  detectLanguageFromText,
  EMERGENCY_REPLIES,
  getPersonalCareReply,
  GREETING_REPLIES,
  hasEnglishWords,
  isEmergencyMessage,
  isGreetingMessage,
  isNegationOrNoIllnessMessage,
  isNonOutbreakPersonalMessage,
  isPersonalCareMessage,
  NO_ILLNESS_REPLIES,
  OPTIONAL_FOLLOW_UPS,
} from "@/lib/language-replies";
import { checkHealthTextSafety } from "@/lib/safety";
import {
  getSarvamApiKey,
  readSafeSarvamError,
  SARVAM_BASE_URL,
  SARVAM_BRAIN_MODEL,
  sarvamTimeoutSignal,
} from "@/lib/sarvam";
import type { LanguageName } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_INPUT_CHARS = 2500;
const ALLOWED_VILLAGES = new Set(VILLAGES.map((v) => v.name));
const ALLOWED_SYMPTOMS = new Set<string>(SYMPTOMS);
const ALLOWED_CONTEXTS = new Set<string>(CONTEXTS);

interface BrainBody {
  text?: unknown;
  mode?: unknown;
  language?: unknown;
  contextData?: unknown;
}

interface ExtractedJson {
  intent?: string | null;
  careAnswer?: string | null;
  village?: string | null;
  symptom?: string | null;
  people?: number | null;
  houses?: number | null;
  context?: string | null;
  severity?: boolean | null;
  reasoning?: string | null;
  followUpQuestion?: string | null;
}

function normalizeLanguageName(raw: unknown): LanguageName {
  if (typeof raw !== "string") return "English";
  const low = raw.trim().toLowerCase();
  if (low.startsWith("te")) return "Telugu";
  if (low.startsWith("hi")) return "Hindi";
  if (low.startsWith("mr")) return "Marathi";
  if (low.startsWith("ta")) return "Tamil";
  if (low.startsWith("kn")) return "Kannada";
  if (low.startsWith("ml")) return "Malayalam";
  return "English";
}

function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (match && match[1]) return match[1].trim();
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start !== -1 && end > start) return trimmed.slice(start, end + 1);
  return trimmed;
}

export async function POST(req: Request) {
  const apiKey = getSarvamApiKey();
  if (!apiKey) {
    return NextResponse.json(
      {
        error: "Sarvam 105B Brain is currently unavailable.",
        code: "NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  let body: BrainBody;
  try {
    body = (await req.json()) as BrainBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const text = typeof body.text === "string" ? body.text.trim() : "";
  const mode =
    body.mode === "explain" || body.mode === "summarize_note"
      ? body.mode
      : "extract";
  const requestedLanguage = normalizeLanguageName(body.language);
  const language: LanguageName =
    detectLanguageFromText(text) ?? requestedLanguage;

  if (!text) {
    return NextResponse.json(
      { error: "Input text is required." },
      { status: 400 }
    );
  }
  if (text.length > MAX_INPUT_CHARS) {
    return NextResponse.json(
      { error: `Input text exceeds the ${MAX_INPUT_CHARS} character limit.` },
      { status: 400 }
    );
  }

  if (mode === "extract" && isNegationOrNoIllnessMessage(text)) {
    return NextResponse.json({
      model: SARVAM_BRAIN_MODEL,
      mode,
      intent: "personal_question",
      detectedLanguage: language,
      careAnswer: NO_ILLNESS_REPLIES[language],
      extracted: {
        village: null,
        symptom: null,
        people: null,
        houses: null,
        context: null,
        severity: false,
      },
      reasoning: "No illness / negation detected; nothing saved.",
      followUpQuestion: null,
    });
  }

  // Handle simple greetings directly — warm reply, zero medical advice
  if (mode === "extract" && isGreetingMessage(text)) {
    return NextResponse.json({
      model: SARVAM_BRAIN_MODEL,
      mode,
      intent: "personal_question",
      detectedLanguage: language,
      careAnswer: GREETING_REPLIES[language],
      extracted: {
        village: null,
        symptom: null,
        people: null,
        houses: null,
        context: null,
        severity: false,
      },
      reasoning: "Greeting detected; no medical advice given.",
      followUpQuestion: null,
    });
  }

  const systemPrompt =
    mode === "extract"
      ? [
          "You are the Village Health voice assistant for both personal basic-care questions and village disease early-alert reports.",
          "First classify the user's message into one intent:",
          '- "emergency": chest pain, breathing trouble, heart attack, fits/seizure, confusion, unconscious, heavy bleeding, or stroke.',
          '- "personal_question": a person describing their own symptom or asking what to do (e.g. knee pain, joint pain, headache, stomach ache, cough, mild fever, swelling).',
          '- "community_report": reporting multiple sick people or houses in a village (or a register/sub-centre entry).',
          "Return ONLY a valid JSON object with these keys:",
          '{"intent": "emergency" | "personal_question" | "community_report",',
          `"careAnswer": string written STRICTLY in ${language} (100% pure native script of ${language}${language === "Telugu" ? " — ZERO English words, write ప్రాథమిక ఆరోగ్య కేంద్రం instead of PHC and ఓఆర్ఎస్ నీరు instead of ORS" : ""}) or null. REQUIRED if intent is "personal_question" or "emergency".`,
          '  - For "emergency": calm urgent steps (sit down, do not walk, call 108 now, tell ambulance age/problem/village/landmark/phone).',
          '  - For "personal_question": ALWAYS follow two steps clearly: (1) practical basic first-aid / home-care steps FIRST (rest, clean cool water, cloth-wrapped ice pack or warm compress, gentle movement, clean cloth pressure for cuts, cool running water for burns, ORS/boiled water for fever/diarrhoea), and (2) THEN advise visiting the nearest Primary Health Centre (PHC / ప్రాథమిక ఆరోగ్య కేంద్రం) if swelling, fever, severe pain, numbness, bleeding, or not improving.',
          `  - For "community_report": null.`,
          `"village": one of [${VILLAGES.map((v) => `"${v.name}"`).join(", ")}] or null,`,
          `"symptom": one of [${SYMPTOMS.map((s) => `"${s}"`).join(", ")}] or null,`,
          '"people": integer >= 1 or null,',
          '"houses": integer >= 1 or null,',
          `"context": one of [${CONTEXTS.map((c) => `"${c}"`).join(", ")}] or null,`,
          '"severity": boolean (true only if blood in stool, fits, confusion, child not drinking, chest pain, breathing trouble, or death is mentioned),',
          '"reasoning": one short plain-language sentence in English summarizing what was understood,',
          `"followUpQuestion": one short OPTIONAL sentence written STRICTLY in ${language}. For "personal_question", ONLY AFTER answering in careAnswer, gently ask if others in their village have the same issue and optionally share village name and count. For "emergency", null. For "community_report", ask only for missing village/people/houses if missing, else null}.`,
          "STRICT SAFETY RULES: Never diagnose a disease. Never name ANY medicine, tablet, painkiller, syrup, antibiotic, or drug. Never suggest ANY dose. Never promise a cure.",
        ].join(" ")
      : mode === "summarize_note"
        ? [
            "You are the Village Health ASHA note assistant.",
            "Rewrite the dictated ASHA field note into one concise, factual, professional English bullet sentence (max 28 words).",
            "STRICT SAFETY RULES: Never diagnose. Never name any medicine, tablet, syrup, antibiotic, or drug. Never give a dosage. Never promise a cure.",
          ].join(" ")
        : [
            "You are the Village Health early-alert explainer.",
            `Write 2 short, calm, plain-language sentences strictly in ${language} explaining why this community health signal was flagged using ONLY the provided counts, houses, context, and tier.`,
            "Mention basic next step only (ASHA check, water/ORS, rest, or PHC/108 for danger signs).",
            "STRICT SAFETY RULES: Never diagnose a disease. Never name any medicine or drug. Never suggest a dose. Never promise a cure.",
          ].join(" ");

  const userContent =
    body.contextData && typeof body.contextData === "object"
      ? `Report details: ${JSON.stringify(body.contextData)}\n\nNote: ${text}`
      : text;

  try {
    const res = await fetch(`${SARVAM_BASE_URL}/v2/chat/completions`, {
      method: "POST",
      headers: {
        "api-subscription-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: SARVAM_BRAIN_MODEL,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userContent },
        ],
        temperature: 0.2,
        max_tokens: 4000,
        reasoning_effort: "low",
      }),
      signal: sarvamTimeoutSignal(30_000),
    });

    if (!res.ok) {
      const error = await readSafeSarvamError(res);
      return NextResponse.json({ error }, { status: res.status });
    }

    const data = (await res.json()) as {
      id?: string;
      choices?: Array<{
        message?: { content?: string | null };
      }>;
    };

    const rawContent = data.choices?.[0]?.message?.content?.trim() ?? "";
    if (!rawContent) {
      return NextResponse.json(
        { error: "Sarvam 105B returned an empty response." },
        { status: 502 }
      );
    }

    if (mode === "extract") {
      let parsed: ExtractedJson = {};
      try {
        parsed = JSON.parse(stripCodeFences(rawContent)) as ExtractedJson;
      } catch {
        return NextResponse.json(
          { error: "Could not parse structured JSON from Sarvam 105B." },
          { status: 502 }
        );
      }

      const textIsEmergency =
        isEmergencyMessage(text) ||
        parsed.symptom === "Chest pain" ||
        parsed.symptom === "Breathing trouble";
      const hasMultiPerson =
        (typeof parsed.people === "number" && parsed.people >= 2) ||
        (typeof parsed.houses === "number" && parsed.houses >= 2);
      const nonOutbreakPersonal = isNonOutbreakPersonalMessage(text);
      const intent: "emergency" | "personal_question" | "community_report" =
        textIsEmergency || parsed.intent === "emergency"
          ? "emergency"
          : nonOutbreakPersonal ||
              parsed.intent === "personal_question" ||
              (!hasMultiPerson && isPersonalCareMessage(text))
            ? "personal_question"
            : "community_report";

      const rawCare =
        typeof parsed.careAnswer === "string" ? parsed.careAnswer.trim() : "";
      const careMatchesLang =
        language === "English"
          ? true
          : detectLanguageFromText(rawCare) === language &&
            (language !== "Telugu" || !hasEnglishWords(rawCare));
      let safeCareAnswer: string | null =
        rawCare && careMatchesLang && checkHealthTextSafety(rawCare).safe
          ? rawCare.slice(0, 500)
          : null;

      if (intent === "emergency" && !safeCareAnswer) {
        safeCareAnswer = EMERGENCY_REPLIES[language];
      } else if (intent === "personal_question" && !safeCareAnswer) {
        safeCareAnswer = getPersonalCareReply(text, language);
      }

      const safeReasoning =
        typeof parsed.reasoning === "string" &&
        checkHealthTextSafety(parsed.reasoning).safe
          ? parsed.reasoning.slice(0, 260)
          : null;

      const rawQuestion =
        typeof parsed.followUpQuestion === "string"
          ? parsed.followUpQuestion.trim()
          : "";
      const questionMatchesLang =
        language === "English"
          ? true
          : detectLanguageFromText(rawQuestion) === language &&
            (language !== "Telugu" || !hasEnglishWords(rawQuestion));
      let safeQuestion =
        rawQuestion &&
        questionMatchesLang &&
        checkHealthTextSafety(rawQuestion).safe
          ? rawQuestion.slice(0, 220)
          : null;

      if (intent === "emergency") {
        safeQuestion = null;
      } else if (intent === "personal_question" && !safeQuestion) {
        safeQuestion = OPTIONAL_FOLLOW_UPS[language];
      }

      return NextResponse.json({
        model: SARVAM_BRAIN_MODEL,
        mode,
        intent,
        detectedLanguage: language,
        careAnswer: safeCareAnswer,
        extracted:
          intent === "personal_question"
            ? {
                village: null,
                symptom: null,
                people: null,
                houses: null,
                context: null,
                severity: false,
              }
            : {
                village:
                  parsed.village && ALLOWED_VILLAGES.has(parsed.village)
                    ? parsed.village
                    : null,
                symptom:
                  parsed.symptom && ALLOWED_SYMPTOMS.has(parsed.symptom)
                    ? parsed.symptom
                    : null,
                people:
                  typeof parsed.people === "number" &&
                  Number.isFinite(parsed.people) &&
                  parsed.people >= 1 &&
                  parsed.people <= 500
                    ? Math.round(parsed.people)
                    : null,
                houses:
                  typeof parsed.houses === "number" &&
                  Number.isFinite(parsed.houses) &&
                  parsed.houses >= 1 &&
                  parsed.houses <= 500
                    ? Math.round(parsed.houses)
                    : null,
                context:
                  parsed.context && ALLOWED_CONTEXTS.has(parsed.context)
                    ? parsed.context
                    : null,
                severity:
                  intent === "emergency"
                    ? true
                    : typeof parsed.severity === "boolean"
                      ? parsed.severity
                      : null,
              },
        reasoning: safeReasoning,
        followUpQuestion: safeQuestion,
        request_id: data.id ?? null,
      });
    }

    const safety = checkHealthTextSafety(rawContent);
    if (!safety.safe) {
      return NextResponse.json(
        { error: safety.reason ?? "Response blocked by safety policy." },
        { status: 422 }
      );
    }

    return NextResponse.json({
      model: SARVAM_BRAIN_MODEL,
      mode,
      text: rawContent.slice(0, 600),
      request_id: data.id ?? null,
    });
  } catch (err) {
    const isTimeout =
      err instanceof Error &&
      (err.name === "TimeoutError" || err.name === "AbortError");
    return NextResponse.json(
      {
        error: isTimeout
          ? "Sarvam 105B request timed out. Please try again."
          : "Unable to reach Sarvam 105B service.",
      },
      { status: isTimeout ? 504 : 502 }
    );
  }
}

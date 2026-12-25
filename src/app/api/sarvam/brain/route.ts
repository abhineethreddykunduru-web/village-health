import { NextResponse } from "next/server";
import { CONTEXTS, SYMPTOMS, VILLAGES } from "@/lib/data";
import { checkHealthTextSafety } from "@/lib/safety";
import {
  getSarvamApiKey,
  readSafeSarvamError,
  SARVAM_BASE_URL,
  SARVAM_BRAIN_MODEL,
  sarvamTimeoutSignal,
} from "@/lib/sarvam";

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
  village?: string | null;
  symptom?: string | null;
  people?: number | null;
  houses?: number | null;
  context?: string | null;
  severity?: boolean | null;
  reasoning?: string | null;
  followUpQuestion?: string | null;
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
        error:
          "Sarvam 105B Brain is not configured. Add SARVAM_API_KEY in .env.local to enable live AI extraction and reasoning.",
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
  const mode = body.mode === "explain" || body.mode === "summarize_note" ? body.mode : "extract";
  const language =
    typeof body.language === "string" && body.language.trim()
      ? body.language.trim().slice(0, 32)
      : "English";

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

  const systemPrompt =
    mode === "extract"
      ? [
          "You are the Village Health structured signal extraction assistant.",
          "Extract ONLY factual disease-signal fields from the user's report or register text.",
          "Return ONLY a valid JSON object with these keys:",
          `{"village": one of [${VILLAGES.map((v) => `"${v.name}"`).join(", ")}] or null,`,
          `"symptom": one of [${SYMPTOMS.map((s) => `"${s}"`).join(", ")}] or null,`,
          '"people": integer >= 1 or null,',
          '"houses": integer >= 1 or null,',
          `"context": one of [${CONTEXTS.map((c) => `"${c}"`).join(", ")}] or null,`,
          '"severity": boolean (true only if blood in stool, fits, confusion, child not drinking, or death is mentioned),',
          '"reasoning": one short plain-language sentence explaining what signal facts were found (in English),',
          `"followUpQuestion": one short question in ${language} if key info (like village, people, or houses) is missing, else null}.`,
          "STRICT SAFETY RULES: Never diagnose a disease. Never name any medicine or drug. Never suggest a dose. Never promise a cure.",
        ].join(" ")
      : mode === "summarize_note"
        ? [
            "You are the Village Health ASHA note assistant.",
            `Rewrite the dictated ASHA field note into one concise, factual, professional English bullet sentence (max 28 words).`,
            "STRICT SAFETY RULES: Never diagnose. Never name any medicine, tablet, syrup, antibiotic, or drug. Never give a dosage. Never promise a cure.",
          ].join(" ")
        : [
            "You are the Village Health early-alert explainer.",
            `Write 2 short, calm, plain-language sentences in ${language} explaining why this community health signal was flagged using ONLY the provided counts, houses, context, and tier.`,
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

      const safeReasoning =
        typeof parsed.reasoning === "string" &&
        checkHealthTextSafety(parsed.reasoning).safe
          ? parsed.reasoning.slice(0, 260)
          : null;

      const safeQuestion =
        typeof parsed.followUpQuestion === "string" &&
        checkHealthTextSafety(parsed.followUpQuestion).safe
          ? parsed.followUpQuestion.slice(0, 220)
          : null;

      return NextResponse.json({
        model: SARVAM_BRAIN_MODEL,
        mode,
        extracted: {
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
            typeof parsed.severity === "boolean" ? parsed.severity : null,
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

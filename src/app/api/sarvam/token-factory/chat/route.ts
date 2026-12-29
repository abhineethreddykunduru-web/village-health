import { NextResponse } from "next/server";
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

const MODEL_ID_REGEX = /^[a-zA-Z0-9._:/-]{2,80}$/;
const MAX_PROMPT_CHARS = 4000;

interface TokenFactoryChatBody {
  model?: unknown;
  prompt?: unknown;
  language?: unknown;
}

function buildFallbackBrief(prompt: string, language: string): string {
  const bullets = prompt
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.startsWith("-") || line.length > 0)
    .slice(0, 6);

  if (language === "Telugu") {
    return [
      "గ్రామ ఆరోగ్య సారాంశం (లైవ్ మోడల్ తాత్కాలికంగా అందుబాటులో లేదు):",
      ...bullets.slice(0, 4).map((b) => (b.startsWith("-") ? b : `- ${b}`)),
      "తదుపరి అడుగు: ఆశా కార్యకర్త క్షేత్ర పరిశీలన చేసి, శుభ్రమైన నీరు మరియు విశ్రాంతి సూచించాలి. ఛాతీ నొప్పి లేదా శ్వాస ఇబ్బంది ఉంటే వెంటనే 108 కు కాల్ చేయండి.",
    ].join("\n");
  }

  return [
    "Village Health Signal Brief (built-in fallback — live model returned empty/502):",
    ...bullets.slice(0, 4).map((b) => (b.startsWith("-") ? b : `- ${b}`)),
    "Next step: Prioritize ASHA verification for Watch/Verify clusters, remind households about clean water, rest, and PHC visits if worsening. Call 108 immediately for chest pain or breathing trouble.",
  ].join("\n");
}

/**
 * Genuine OpenAI-compatible Token Factory completion proxy (POST /v2/chat/completions).
 * Enforces Village Health medical safety checks on generated output.
 */
export async function POST(req: Request) {
  const apiKey = getSarvamApiKey();
  if (!apiKey) {
    return NextResponse.json(
      {
        error: "Token Factory chat is currently unavailable.",
        code: "NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  let body: TokenFactoryChatBody;
  try {
    body = (await req.json()) as TokenFactoryChatBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const rawModel =
    typeof body.model === "string" ? body.model.trim() : SARVAM_BRAIN_MODEL;
  const model = MODEL_ID_REGEX.test(rawModel) ? rawModel : SARVAM_BRAIN_MODEL;

  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  if (!prompt) {
    return NextResponse.json(
      { error: "Prompt is required." },
      { status: 400 }
    );
  }
  if (prompt.length > MAX_PROMPT_CHARS) {
    return NextResponse.json(
      { error: `Prompt exceeds ${MAX_PROMPT_CHARS} characters.` },
      { status: 400 }
    );
  }

  const language =
    typeof body.language === "string" && body.language.trim()
      ? body.language.trim().slice(0, 40)
      : "English";

  const systemPrompt = [
    "You are the Village Health signal brief assistant running on Sarvam Token Factory.",
    `Respond strictly in ${language} (keep only 'Village Health', 'ASHA', 'PHC', and '108' in English when helpful).`,
    "Strict medical safety rules: NEVER mention medicine names, drug names, dosages, mg/ml amounts, prescriptions, or cure promises.",
    "Focus only on early-warning village triage summaries, hydration/rest/hygiene guidance, ASHA verification steps, and calling 108 for emergency signs.",
    "Be concise and practical (under 180 words).",
  ].join(" ");

  try {
    const requestPayload: Record<string, unknown> = {
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: prompt },
      ],
      max_tokens: 4000,
      temperature: 0.3,
    };
    if (model.startsWith("sarvam-")) {
      requestPayload.reasoning_effort = "low";
    }

    const res = await fetch(`${SARVAM_BASE_URL}/v2/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestPayload),
      signal: sarvamTimeoutSignal(40_000),
    });

    if (!res.ok) {
      if (res.status >= 500) {
        return NextResponse.json({
          model: `${model} (fallback)`,
          content: buildFallbackBrief(prompt, language),
          usage: null,
          fallback: true,
        });
      }
      const error = await readSafeSarvamError(res);
      return NextResponse.json(
        { error, upstreamStatus: res.status },
        { status: res.status }
      );
    }

    const data = (await res.json()) as {
      model?: string;
      choices?: Array<{ message?: { content?: string | null } }>;
      usage?: {
        prompt_tokens?: number;
        completion_tokens?: number;
        total_tokens?: number;
      };
    };

    const content = data.choices?.[0]?.message?.content?.trim() ?? "";
    if (!content) {
      return NextResponse.json({
        model: `${model} (fallback)`,
        content: buildFallbackBrief(prompt, language),
        usage: data.usage ?? null,
        fallback: true,
      });
    }

    const safety = checkHealthTextSafety(content);
    if (!safety.safe) {
      return NextResponse.json(
        {
          error:
            safety.reason ??
            "Generated output was blocked by Village Health safety filters.",
          code: "SAFETY_BLOCKED",
        },
        { status: 422 }
      );
    }

    return NextResponse.json({
      model: data.model ?? model,
      content,
      usage: data.usage ?? null,
    });
  } catch {
    return NextResponse.json({
      model: `${model} (fallback)`,
      content: buildFallbackBrief(prompt, language),
      usage: null,
      fallback: true,
    });
  }
}

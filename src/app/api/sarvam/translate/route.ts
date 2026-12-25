import { NextResponse } from "next/server";
import { checkHealthTextSafety } from "@/lib/safety";
import {
  getSarvamApiKey,
  readSafeSarvamError,
  SARVAM_BASE_URL,
  SARVAM_LANG_CODES,
  SARVAM_TRANSLATE_MODEL,
  sarvamTimeoutSignal,
} from "@/lib/sarvam";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_TRANSLATE_CHARS = 1000;

interface TranslateBody {
  input?: unknown;
  source_language_code?: unknown;
  target_language_code?: unknown;
}

export async function POST(req: Request) {
  const apiKey = getSarvamApiKey();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "Sarvam Translate is not configured. Add SARVAM_API_KEY in .env.local to enable live translation.",
        code: "NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  let body: TranslateBody;
  try {
    body = (await req.json()) as TranslateBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const input = typeof body.input === "string" ? body.input.trim() : "";
  if (!input) {
    return NextResponse.json(
      { error: "Input text is required for translation." },
      { status: 400 }
    );
  }
  if (input.length > MAX_TRANSLATE_CHARS) {
    return NextResponse.json(
      { error: `Input text exceeds the ${MAX_TRANSLATE_CHARS} character limit.` },
      { status: 400 }
    );
  }

  const rawSource =
    typeof body.source_language_code === "string"
      ? body.source_language_code.trim()
      : "auto";
  const sourceLanguageCode =
    rawSource === "auto" || SARVAM_LANG_CODES.has(rawSource)
      ? rawSource
      : null;

  const rawTarget =
    typeof body.target_language_code === "string"
      ? body.target_language_code.trim()
      : "";
  const targetLanguageCode = SARVAM_LANG_CODES.has(rawTarget) ? rawTarget : null;

  if (!sourceLanguageCode || !targetLanguageCode) {
    return NextResponse.json(
      { error: "Unsupported source or target language code." },
      { status: 400 }
    );
  }

  if (sourceLanguageCode === targetLanguageCode) {
    return NextResponse.json({
      translated_text: input,
      source_language_code: sourceLanguageCode,
      request_id: null,
    });
  }

  try {
    const res = await fetch(`${SARVAM_BASE_URL}/translate`, {
      method: "POST",
      headers: {
        "api-subscription-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        input,
        source_language_code: sourceLanguageCode,
        target_language_code: targetLanguageCode,
        model: SARVAM_TRANSLATE_MODEL,
        mode: "formal",
        output_script: "fully-native",
        numerals_format: "international",
      }),
      signal: sarvamTimeoutSignal(),
    });

    if (!res.ok) {
      const error = await readSafeSarvamError(res);
      return NextResponse.json({ error }, { status: res.status });
    }

    const data = (await res.json()) as {
      translated_text?: string;
      source_language_code?: string;
      request_id?: string | null;
    };

    const translatedText =
      typeof data.translated_text === "string" ? data.translated_text : "";

    const safety = checkHealthTextSafety(translatedText);
    if (!safety.safe) {
      return NextResponse.json(
        { error: safety.reason ?? "Translated text blocked by safety rules." },
        { status: 422 }
      );
    }

    return NextResponse.json({
      translated_text: translatedText,
      source_language_code: data.source_language_code ?? sourceLanguageCode,
      request_id: data.request_id ?? null,
    });
  } catch (err) {
    const isTimeout =
      err instanceof Error &&
      (err.name === "TimeoutError" || err.name === "AbortError");
    return NextResponse.json(
      {
        error: isTimeout
          ? "Sarvam Translate request timed out. Please try again."
          : "Unable to reach Sarvam Translate service.",
      },
      { status: isTimeout ? 504 : 502 }
    );
  }
}

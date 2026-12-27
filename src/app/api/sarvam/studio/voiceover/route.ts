import { NextResponse } from "next/server";
import {
  detectLanguageFromText,
  LANGUAGE_TO_CODE,
} from "@/lib/language-replies";
import { checkHealthTextSafety } from "@/lib/safety";
import {
  getSarvamApiKey,
  readSafeSarvamError,
  SARVAM_BASE_URL,
  SARVAM_LANG_CODES,
  SARVAM_TTS_V4_DEFAULT_SPEAKER,
  SARVAM_TTS_V4_MODEL,
  sarvamTimeoutSignal,
} from "@/lib/sarvam";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_SCRIPT_CHARS = 2500;
const SPEAKER_REGEX = /^[a-z0-9_]{3,60}$/;

interface VoiceoverBody {
  text?: unknown;
  language_code?: unknown;
  speaker?: unknown;
  pace?: unknown;
}

/**
 * Genuine Sarvam Content Studio voiceover generator using bulbul:v4-flash
 * via POST https://api.sarvam.ai/text-to-speech.
 * Enforces Village Health medical safety checks before synthesis.
 */
export async function POST(req: Request) {
  const apiKey = getSarvamApiKey();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "Sarvam Content Studio voiceover requires SARVAM_API_KEY in .env.local or Vercel environment variables.",
        code: "NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  let body: VoiceoverBody;
  try {
    body = (await req.json()) as VoiceoverBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (!text) {
    return NextResponse.json(
      { error: "Broadcast script text is required." },
      { status: 400 }
    );
  }
  if (text.length > MAX_SCRIPT_CHARS) {
    return NextResponse.json(
      { error: `Script exceeds ${MAX_SCRIPT_CHARS} characters.` },
      { status: 400 }
    );
  }

  const safety = checkHealthTextSafety(text);
  if (!safety.safe) {
    return NextResponse.json(
      { error: safety.reason ?? "Script blocked by safety rules." },
      { status: 422 }
    );
  }

  const rawLang =
    typeof body.language_code === "string" ? body.language_code.trim() : "en-IN";
  const detectedLang = detectLanguageFromText(text);
  const languageCode = detectedLang
    ? LANGUAGE_TO_CODE[detectedLang]
    : SARVAM_LANG_CODES.has(rawLang)
      ? rawLang
      : "en-IN";

  const rawSpeaker =
    typeof body.speaker === "string"
      ? body.speaker.trim().toLowerCase()
      : SARVAM_TTS_V4_DEFAULT_SPEAKER;
  const speaker = SPEAKER_REGEX.test(rawSpeaker)
    ? rawSpeaker
    : SARVAM_TTS_V4_DEFAULT_SPEAKER;

  const rawPace = typeof body.pace === "number" ? body.pace : 1.0;
  const pace = Number.isFinite(rawPace)
    ? Math.min(2.0, Math.max(0.5, rawPace))
    : 1.0;

  try {
    const res = await fetch(`${SARVAM_BASE_URL}/text-to-speech`, {
      method: "POST",
      headers: {
        "api-subscription-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: SARVAM_TTS_V4_MODEL,
        text,
        language_code: languageCode,
        speaker,
        pace,
      }),
      signal: sarvamTimeoutSignal(30_000),
    });

    if (!res.ok) {
      const error = await readSafeSarvamError(res);
      return NextResponse.json(
        { error, upstreamStatus: res.status },
        { status: res.status }
      );
    }

    const data = (await res.json()) as { audios?: string[] };
    const audioBase64 = data.audios?.[0];
    if (!audioBase64) {
      return NextResponse.json(
        { error: "Content Studio voiceover returned no audio." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      model: SARVAM_TTS_V4_MODEL,
      speaker,
      language_code: languageCode,
      audioBase64,
      mimeType: "audio/wav",
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error && err.name === "TimeoutError"
            ? "Content Studio voiceover timed out."
            : "Failed to contact Sarvam Content Studio TTS.",
      },
      { status: 502 }
    );
  }
}

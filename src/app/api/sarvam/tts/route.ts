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
  SARVAM_TTS_MODEL,
  SARVAM_TTS_SPEAKER,
  SARVAM_V3_SPEAKERS,
  sarvamTimeoutSignal,
} from "@/lib/sarvam";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_TTS_CHARS = 2500;
const ALLOWED_SAMPLE_RATES = new Set([8000, 16000, 22050, 24000]);

interface TtsBody {
  text?: unknown;
  language_code?: unknown;
  speaker?: unknown;
  pace?: unknown;
  speech_sample_rate?: unknown;
}

export async function POST(req: Request) {
  const apiKey = getSarvamApiKey();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "Sarvam TTS is not configured. Add SARVAM_API_KEY in .env.local to enable spoken read-back.",
        code: "NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  let body: TtsBody;
  try {
    body = (await req.json()) as TtsBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (!text) {
    return NextResponse.json(
      { error: "Text is required for speech playback." },
      { status: 400 }
    );
  }
  if (text.length > MAX_TTS_CHARS) {
    return NextResponse.json(
      { error: `Text exceeds the ${MAX_TTS_CHARS} character limit.` },
      { status: 400 }
    );
  }

  const safety = checkHealthTextSafety(text);
  if (!safety.safe) {
    return NextResponse.json(
      { error: safety.reason ?? "Text blocked by safety rules." },
      { status: 422 }
    );
  }

  const rawLang =
    typeof body.language_code === "string" ? body.language_code.trim() : "en-IN";
  const detectedLang = detectLanguageFromText(text);
  // Always ensure Bulbul TTS speaks native Telugu/Hindi/Marathi scripts in the matching language code.
  const languageCode = detectedLang
    ? LANGUAGE_TO_CODE[detectedLang]
    : SARVAM_LANG_CODES.has(rawLang)
      ? rawLang
      : "en-IN";

  const rawSpeaker =
    typeof body.speaker === "string"
      ? body.speaker.trim().toLowerCase()
      : SARVAM_TTS_SPEAKER;
  const speaker = SARVAM_V3_SPEAKERS.has(rawSpeaker)
    ? rawSpeaker
    : SARVAM_TTS_SPEAKER;

  const rawPace = typeof body.pace === "number" ? body.pace : 1.0;
  const pace = Number.isFinite(rawPace)
    ? Math.min(2.0, Math.max(0.5, rawPace))
    : 1.0;

  const rawRate =
    typeof body.speech_sample_rate === "number"
      ? body.speech_sample_rate
      : 22050;
  const speechSampleRate = ALLOWED_SAMPLE_RATES.has(rawRate) ? rawRate : 22050;

  try {
    const res = await fetch(`${SARVAM_BASE_URL}/text-to-speech`, {
      method: "POST",
      headers: {
        "api-subscription-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text,
        language_code: languageCode,
        model: SARVAM_TTS_MODEL,
        speaker,
        pace,
        speech_sample_rate: speechSampleRate,
      }),
      signal: sarvamTimeoutSignal(),
    });

    if (!res.ok) {
      const error = await readSafeSarvamError(res);
      return NextResponse.json({ error }, { status: res.status });
    }

    const data = (await res.json()) as {
      audios?: string[];
      request_id?: string | null;
    };

    const audioBase64 = Array.isArray(data.audios) ? data.audios[0] : undefined;
    if (!audioBase64) {
      return NextResponse.json(
        { error: "Sarvam TTS returned no audio data." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      audioBase64,
      mimeType: "audio/wav",
      model: SARVAM_TTS_MODEL,
      speaker,
      request_id: data.request_id ?? null,
    });
  } catch (err) {
    const isTimeout =
      err instanceof Error &&
      (err.name === "TimeoutError" || err.name === "AbortError");
    return NextResponse.json(
      {
        error: isTimeout
          ? "Sarvam TTS request timed out. Please try again."
          : "Unable to reach Sarvam TTS service.",
      },
      { status: isTimeout ? 504 : 502 }
    );
  }
}

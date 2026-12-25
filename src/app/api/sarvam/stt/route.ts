import { NextResponse } from "next/server";
import {
  getSarvamApiKey,
  readSafeSarvamError,
  SARVAM_BASE_URL,
  SARVAM_LANG_CODES,
  SARVAM_STT_MODEL,
  sarvamTimeoutSignal,
} from "@/lib/sarvam";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_AUDIO_BYTES = 15 * 1024 * 1024;
const ALLOWED_MODES = new Set([
  "transcribe",
  "translate",
  "verbatim",
  "translit",
  "codemix",
]);

export async function POST(req: Request) {
  const apiKey = getSarvamApiKey();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "Sarvam STT is not configured. Add SARVAM_API_KEY in .env.local to enable live voice transcription.",
        code: "NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected multipart/form-data containing an audio file." },
      { status: 400 }
    );
  }

  const audio = formData.get("file");
  if (!(audio instanceof File) || audio.size === 0) {
    return NextResponse.json(
      { error: "Please attach a non-empty audio recording." },
      { status: 400 }
    );
  }

  if (audio.size > MAX_AUDIO_BYTES) {
    return NextResponse.json(
      { error: "Audio file is too large. Please keep recordings under 30 seconds." },
      { status: 413 }
    );
  }

  const rawLang = String(formData.get("language_code") ?? "unknown").trim();
  const languageCode =
    rawLang === "unknown" || SARVAM_LANG_CODES.has(rawLang)
      ? rawLang
      : "unknown";

  const rawMode = String(formData.get("mode") ?? "transcribe").trim();
  const mode = ALLOWED_MODES.has(rawMode) ? rawMode : "transcribe";

  // Build a fresh upstream FormData so only validated fields are forwarded.
  const upstreamForm = new FormData();
  upstreamForm.append("file", audio, audio.name || "report.webm");
  upstreamForm.append("model", SARVAM_STT_MODEL);
  upstreamForm.append("mode", mode);
  upstreamForm.append("language_code", languageCode);

  try {
    const res = await fetch(`${SARVAM_BASE_URL}/speech-to-text`, {
      method: "POST",
      headers: {
        "api-subscription-key": apiKey,
      },
      body: upstreamForm,
      signal: sarvamTimeoutSignal(),
    });

    if (!res.ok) {
      const error = await readSafeSarvamError(res);
      return NextResponse.json({ error }, { status: res.status });
    }

    const data = (await res.json()) as {
      transcript?: string;
      language_code?: string | null;
      request_id?: string | null;
    };

    return NextResponse.json({
      transcript: typeof data.transcript === "string" ? data.transcript : "",
      language_code: data.language_code ?? null,
      request_id: data.request_id ?? null,
    });
  } catch (err) {
    const isTimeout =
      err instanceof Error &&
      (err.name === "TimeoutError" || err.name === "AbortError");
    return NextResponse.json(
      {
        error: isTimeout
          ? "Sarvam STT request timed out. Please try a shorter clip."
          : "Unable to reach Sarvam STT service.",
      },
      { status: isTimeout ? 504 : 502 }
    );
  }
}

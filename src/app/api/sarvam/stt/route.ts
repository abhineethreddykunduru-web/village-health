import { NextResponse } from "next/server";
import {
  detectLanguageFromText,
  LANGUAGE_TO_CODE,
} from "@/lib/language-replies";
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

const MIME_MAP: Record<string, { mime: string; ext: string }> = {
  "audio/webm": { mime: "audio/webm", ext: "webm" },
  "video/webm": { mime: "audio/webm", ext: "webm" },
  "audio/ogg": { mime: "audio/ogg", ext: "ogg" },
  "audio/opus": { mime: "audio/ogg", ext: "ogg" },
  "audio/mp4": { mime: "audio/mp4", ext: "mp4" },
  "audio/x-m4a": { mime: "audio/mp4", ext: "m4a" },
  "audio/m4a": { mime: "audio/mp4", ext: "m4a" },
  "video/mp4": { mime: "audio/mp4", ext: "mp4" },
  "audio/wav": { mime: "audio/wav", ext: "wav" },
  "audio/x-wav": { mime: "audio/wav", ext: "wav" },
  "audio/wave": { mime: "audio/wav", ext: "wav" },
  "audio/mpeg": { mime: "audio/mpeg", ext: "mp3" },
  "audio/mp3": { mime: "audio/mpeg", ext: "mp3" },
  "audio/flac": { mime: "audio/flac", ext: "flac" },
  "audio/aac": { mime: "audio/aac", ext: "aac" },
};

const EXT_FALLBACK: Record<string, { mime: string; ext: string }> = {
  webm: { mime: "audio/webm", ext: "webm" },
  ogg: { mime: "audio/ogg", ext: "ogg" },
  opus: { mime: "audio/ogg", ext: "ogg" },
  mp4: { mime: "audio/mp4", ext: "mp4" },
  m4a: { mime: "audio/mp4", ext: "m4a" },
  wav: { mime: "audio/wav", ext: "wav" },
  mp3: { mime: "audio/mpeg", ext: "mp3" },
  flac: { mime: "audio/flac", ext: "flac" },
  aac: { mime: "audio/aac", ext: "aac" },
};

function normalizeUploadAudio(
  rawMime: string,
  filename: string
): { mime: string; filename: string } {
  // Strip MIME parameters such as ";codecs=opus" which Sarvam Saaras rejects.
  const baseMime = (rawMime || "").split(";")[0].trim().toLowerCase();
  const mapped = MIME_MAP[baseMime];
  if (mapped) {
    return { mime: mapped.mime, filename: `report.${mapped.ext}` };
  }
  const extMatch = filename.toLowerCase().match(/\.([a-z0-9]+)$/);
  const extMapped = extMatch ? EXT_FALLBACK[extMatch[1]] : undefined;
  if (extMapped) {
    return { mime: extMapped.mime, filename: `report.${extMapped.ext}` };
  }
  return { mime: "audio/webm", filename: "report.webm" };
}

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

  // Strip codecs/parameters (e.g. "audio/webm;codecs=opus" -> "audio/webm")
  // and create a clean Blob so upstream multipart headers are accepted by Saaras.
  const normalized = normalizeUploadAudio(audio.type, audio.name || "report.webm");
  const cleanBytes = await audio.arrayBuffer();
  const cleanBlob = new Blob([cleanBytes], { type: normalized.mime });

  // Build a fresh upstream FormData so only validated fields are forwarded.
  const upstreamForm = new FormData();
  upstreamForm.append("file", cleanBlob, normalized.filename);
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

    const transcript =
      typeof data.transcript === "string" ? data.transcript : "";
    const scriptLang = detectLanguageFromText(transcript);
    const resolvedLangCode = scriptLang
      ? LANGUAGE_TO_CODE[scriptLang]
      : (data.language_code ?? null);

    return NextResponse.json({
      transcript,
      language_code: resolvedLangCode,
      detected_language: scriptLang,
      request_id: data.request_id ?? null,
      audio_mime: normalized.mime,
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

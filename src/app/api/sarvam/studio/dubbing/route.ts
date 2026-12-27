import { NextResponse } from "next/server";
import {
  getSarvamApiKey,
  readSafeSarvamError,
  SARVAM_DUBBING_BASE,
  SARVAM_LANG_CODES,
  sarvamTimeoutSignal,
} from "@/lib/sarvam";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface DubbingJobBody {
  job_name?: unknown;
  src_lang?: unknown;
  target_langs?: unknown;
  num_speakers?: unknown;
}

/**
 * Genuine Sarvam Content Studio Dubbing API job creator: POST /dubbing/jobs.
 * Returns the real job_id and pre-signed upload_url issued by Sarvam.
 * Never fabricates job IDs or fake dubbing statuses.
 */
export async function POST(req: Request) {
  const apiKey = getSarvamApiKey();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "Sarvam Dubbing API requires SARVAM_API_KEY in .env.local or Vercel environment variables.",
        code: "NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  let body: DubbingJobBody;
  try {
    body = (await req.json()) as DubbingJobBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const rawName = typeof body.job_name === "string" ? body.job_name.trim() : "";
  const jobName = (rawName || `village-health-dub-${Date.now()}`).slice(0, 80);

  const rawSrc =
    typeof body.src_lang === "string" ? body.src_lang.trim() : "auto";
  const srcLang =
    rawSrc === "auto" || SARVAM_LANG_CODES.has(rawSrc) ? rawSrc : "auto";

  const rawTargets = Array.isArray(body.target_langs) ? body.target_langs : [];
  const targetLangs = rawTargets
    .filter((code): code is string => typeof code === "string")
    .map((code) => code.trim())
    .filter((code) => SARVAM_LANG_CODES.has(code));

  if (targetLangs.length === 0) {
    return NextResponse.json(
      { error: "Select at least one valid target language." },
      { status: 400 }
    );
  }

  const rawSpeakers =
    typeof body.num_speakers === "number" ? Math.round(body.num_speakers) : 1;
  const numSpeakers = Math.min(10, Math.max(1, rawSpeakers));

  try {
    const res = await fetch(`${SARVAM_DUBBING_BASE}/jobs`, {
      method: "POST",
      headers: {
        "api-subscription-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        job_name: jobName,
        src_lang: srcLang,
        target_langs: targetLangs,
        num_speakers: numSpeakers,
      }),
      signal: sarvamTimeoutSignal(25_000),
    });

    if (!res.ok) {
      const error = await readSafeSarvamError(res);
      return NextResponse.json(
        { error, upstreamStatus: res.status },
        { status: res.status }
      );
    }

    const data = (await res.json()) as Record<string, unknown>;
    return NextResponse.json({
      endpoint: `${SARVAM_DUBBING_BASE}/jobs`,
      job: data,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error && err.name === "TimeoutError"
            ? "Sarvam Dubbing API request timed out."
            : "Failed to contact Sarvam Dubbing API.",
      },
      { status: 502 }
    );
  }
}

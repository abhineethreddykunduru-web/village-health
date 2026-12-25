import { NextResponse } from "next/server";
import {
  getSarvamApiKey,
  readSafeSarvamError,
  SARVAM_DOC_AI_BASE,
  SARVAM_LANG_CODES,
  sarvamTimeoutSignal,
} from "@/lib/sarvam";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_DOC_BYTES = 10 * 1024 * 1024;
const ALLOWED_MIME_PREFIXES = ["image/", "application/pdf"];

export async function POST(req: Request) {
  const apiKey = getSarvamApiKey();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "Sarvam Document AI is not configured. Add SARVAM_API_KEY in .env.local to scan real register photos.",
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
      { error: "Expected multipart/form-data with a register photo or PDF." },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json(
      { error: "Please upload a non-empty photo or PDF of the register page." },
      { status: 400 }
    );
  }

  if (file.size > MAX_DOC_BYTES) {
    return NextResponse.json(
      { error: "File is too large. Please upload an image or PDF under 10 MB." },
      { status: 413 }
    );
  }

  const mimeOk =
    !file.type ||
    ALLOWED_MIME_PREFIXES.some((prefix) => file.type.startsWith(prefix));
  if (!mimeOk) {
    return NextResponse.json(
      { error: "Unsupported file type. Upload a JPG, PNG, WebP photo, or PDF." },
      { status: 400 }
    );
  }

  const rawLang = String(formData.get("language") ?? "en-IN").trim();
  const language = SARVAM_LANG_CODES.has(rawLang) ? rawLang : "en-IN";

  const upstream = new FormData();
  upstream.append("file", file, file.name || "register-page.jpg");
  upstream.append("language", language);

  try {
    const res = await fetch(`${SARVAM_DOC_AI_BASE}/job/parse`, {
      method: "POST",
      headers: {
        "api-subscription-key": apiKey,
      },
      body: upstream,
      signal: sarvamTimeoutSignal(30_000),
    });

    if (!res.ok) {
      const error = await readSafeSarvamError(res);
      return NextResponse.json({ error }, { status: res.status });
    }

    const data = (await res.json()) as {
      job_id?: string;
      status?: string;
      run_id?: string;
    };

    if (!data.job_id) {
      return NextResponse.json(
        { error: "Document AI did not return a job ID." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      job_id: data.job_id,
      status: data.status ?? "pending",
      run_id: data.run_id ?? null,
    });
  } catch (err) {
    const isTimeout =
      err instanceof Error &&
      (err.name === "TimeoutError" || err.name === "AbortError");
    return NextResponse.json(
      {
        error: isTimeout
          ? "Sarvam Document AI upload timed out. Please try a smaller photo."
          : "Unable to reach Sarvam Document AI service.",
      },
      { status: isTimeout ? 504 : 502 }
    );
  }
}

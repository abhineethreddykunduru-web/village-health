import { NextResponse } from "next/server";
import {
  getSarvamApiKey,
  readSafeSarvamError,
  SARVAM_DOC_AI_BASE,
  sarvamTimeoutSignal,
} from "@/lib/sarvam";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const JOB_ID_PATTERN = /^[A-Za-z0-9_-]{4,128}$/;

interface DocAiBlock {
  text?: string;
  reading_order?: number;
}

interface DocAiPage {
  page_num?: number;
  blocks?: DocAiBlock[];
}

interface DocAiDocument {
  pages?: DocAiPage[];
}

function extractDocumentText(resultJson: unknown): string {
  const docRoot = resultJson as { documents?: DocAiDocument[] };
  if (Array.isArray(docRoot.documents) && docRoot.documents.length > 0) {
    const lines: string[] = [];
    for (const doc of docRoot.documents) {
      if (!Array.isArray(doc.pages)) continue;
      const pages = [...doc.pages].sort(
        (a, b) => (a.page_num ?? 0) - (b.page_num ?? 0)
      );
      for (const page of pages) {
        if (!Array.isArray(page.blocks)) continue;
        const blocks = [...page.blocks].sort(
          (a, b) => (a.reading_order ?? 0) - (b.reading_order ?? 0)
        );
        for (const block of blocks) {
          if (typeof block.text === "string" && block.text.trim()) {
            lines.push(block.text.trim());
          }
        }
      }
    }
    if (lines.length > 0) {
      return lines.join("\n").slice(0, 2500);
    }
  }

  const chunks: string[] = [];
  collectText(resultJson, chunks);
  return Array.from(new Set(chunks)).join("\n").slice(0, 2500);
}

function collectText(node: unknown, out: string[], depth = 0): void {
  if (depth > 8 || out.length > 200 || node == null) return;
  if (typeof node === "string") {
    const cleaned = node.trim();
    if (cleaned.length > 0 && cleaned.length < 1500) {
      out.push(cleaned);
    }
    return;
  }
  if (Array.isArray(node)) {
    for (const item of node) collectText(item, out, depth + 1);
    return;
  }
  if (typeof node === "object") {
    const obj = node as Record<string, unknown>;
    const preferredKeys = [
      "text",
      "markdown",
      "content",
      "ocr_text",
      "extracted_text",
      "blocks",
      "pages",
      "results",
      "data",
      "lines",
    ];
    for (const key of preferredKeys) {
      if (key in obj) {
        collectText(obj[key], out, depth + 1);
      }
    }
  }
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ jobId: string }> }
) {
  const apiKey = getSarvamApiKey();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "Sarvam Document AI is not configured. Add SARVAM_API_KEY in .env.local.",
        code: "NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  const { jobId } = await context.params;
  if (!JOB_ID_PATTERN.test(jobId)) {
    return NextResponse.json({ error: "Invalid job ID." }, { status: 400 });
  }

  try {
    const statusRes = await fetch(
      `${SARVAM_DOC_AI_BASE}/job/${encodeURIComponent(jobId)}/status`,
      {
        headers: { "api-subscription-key": apiKey },
        signal: sarvamTimeoutSignal(20_000),
        cache: "no-store",
      }
    );

    if (!statusRes.ok) {
      const error = await readSafeSarvamError(statusRes);
      return NextResponse.json({ error }, { status: statusRes.status });
    }

    const statusData = (await statusRes.json()) as {
      status?: string;
      job_state?: string;
      error?: string | null;
    };

    const status = String(
      statusData.status ?? statusData.job_state ?? "pending"
    ).toLowerCase();

    if (status === "failed" || status === "rejected") {
      return NextResponse.json({
        job_id: jobId,
        status,
        error: statusData.error ?? "Document parsing failed.",
      });
    }

    if (status !== "completed" && status !== "partially_completed") {
      return NextResponse.json({ job_id: jobId, status });
    }

    const resultRes = await fetch(
      `${SARVAM_DOC_AI_BASE}/job/${encodeURIComponent(jobId)}/results`,
      {
        headers: { "api-subscription-key": apiKey },
        signal: sarvamTimeoutSignal(20_000),
        cache: "no-store",
      }
    );

    if (!resultRes.ok) {
      const error = await readSafeSarvamError(resultRes);
      return NextResponse.json({ error }, { status: resultRes.status });
    }

    const resultJson = (await resultRes.json()) as unknown;
    const extractedText = extractDocumentText(resultJson);

    return NextResponse.json({
      job_id: jobId,
      status,
      extractedText,
    });
  } catch (err) {
    const isTimeout =
      err instanceof Error &&
      (err.name === "TimeoutError" || err.name === "AbortError");
    return NextResponse.json(
      {
        error: isTimeout
          ? "Document AI status check timed out."
          : "Unable to reach Sarvam Document AI service.",
      },
      { status: isTimeout ? 504 : 502 }
    );
  }
}

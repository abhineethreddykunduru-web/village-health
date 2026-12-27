import { NextResponse } from "next/server";
import {
  getSarvamApiKey,
  readSafeSarvamError,
  SARVAM_COWORK_BASE,
  sarvamTimeoutSignal,
} from "@/lib/sarvam";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Genuine Sarvam Cowork / Managed Agents REST proxy:
 * GET https://chat.sarvamclaw.sarvam.ai/v2/agents?limit=20&offset=0
 * Required headers per docs.sarvam.ai: Authorization: Bearer <key> & X-Panja-Origin: managed_agents.
 */
export async function GET() {
  const apiKey = getSarvamApiKey();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "Sarvam Cowork agents require SARVAM_API_KEY in .env.local or Vercel environment variables.",
        code: "NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  try {
    const res = await fetch(`${SARVAM_COWORK_BASE}/v2/agents?limit=20&offset=0`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "X-Panja-Origin": "managed_agents",
        Accept: "application/json",
      },
      signal: sarvamTimeoutSignal(15_000),
      cache: "no-store",
    });

    if (!res.ok) {
      const error = await readSafeSarvamError(res);
      return NextResponse.json(
        {
          error,
          upstreamStatus: res.status,
          endpoint: `${SARVAM_COWORK_BASE}/v2/agents`,
        },
        { status: res.status }
      );
    }

    const data = (await res.json()) as unknown;
    return NextResponse.json({
      endpoint: `${SARVAM_COWORK_BASE}/v2/agents`,
      data,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error && err.name === "TimeoutError"
            ? "Sarvam Cowork Managed Agents request timed out."
            : "Could not reach Sarvam Cowork Managed Agents API.",
      },
      { status: 502 }
    );
  }
}

import { NextResponse } from "next/server";
import {
  readSafeSarvamError,
  SARVAM_BASE_URL,
  sarvamTimeoutSignal,
} from "@/lib/sarvam";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export interface TokenFactoryModel {
  id: string;
  owned_by: string;
  access: string;
  context_length: number | null;
  supports_tools: boolean;
  supports_image_input: boolean;
  pricing: Record<string, unknown> | null;
}

/**
 * Fetches the live, public Token Factory model catalog from Sarvam AI (GET /v2/models).
 * No API key is required by Sarvam for this endpoint.
 */
export async function GET() {
  try {
    const res = await fetch(`${SARVAM_BASE_URL}/v2/models`, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: sarvamTimeoutSignal(15_000),
      cache: "no-store",
    });

    if (!res.ok) {
      const error = await readSafeSarvamError(res);
      return NextResponse.json(
        { error, upstreamStatus: res.status },
        { status: res.status }
      );
    }

    const payload = (await res.json()) as { data?: Array<Record<string, unknown>> };
    const list = Array.isArray(payload.data) ? payload.data : [];

    const models: TokenFactoryModel[] = list
      .filter((item) => typeof item.id === "string" && item.id.trim().length > 0)
      .map((item) => ({
        id: String(item.id),
        owned_by: typeof item.owned_by === "string" ? item.owned_by : "sarvam",
        access: typeof item.access === "string" ? item.access : "standard",
        context_length:
          typeof item.context_length === "number" ? item.context_length : null,
        supports_tools: Boolean(item.supports_tools),
        supports_image_input: Boolean(item.supports_image_input),
        pricing:
          item.pricing && typeof item.pricing === "object"
            ? (item.pricing as Record<string, unknown>)
            : null,
      }));

    return NextResponse.json({
      source: `${SARVAM_BASE_URL}/v2/models`,
      count: models.length,
      models,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error && err.name === "TimeoutError"
            ? "Sarvam Token Factory catalog request timed out."
            : "Could not reach Sarvam Token Factory catalog.",
      },
      { status: 502 }
    );
  }
}

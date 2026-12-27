import { NextResponse } from "next/server";
import {
  getSarvamApiKey,
  readSafeSarvamError,
  SARVAM_BASE_URL,
  SARVAM_PRISM_MODEL,
  sarvamTimeoutSignal,
} from "@/lib/sarvam";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_STATE_CHARS = 4000;

interface PrismBody {
  state?: unknown;
}

/**
 * Genuine Sarvam Prism (System-1 Decisions API) proxy: POST /v2/systemone.
 * Returns calibrated probabilities for emergency risk, triage route, and urgency scale.
 * Never fabricates probabilities when the API key is missing or rejected.
 */
export async function POST(req: Request) {
  const apiKey = getSarvamApiKey();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "Sarvam Prism requires SARVAM_API_KEY in .env.local or Vercel environment variables.",
        code: "NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  let body: PrismBody;
  try {
    body = (await req.json()) as PrismBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const state = typeof body.state === "string" ? body.state.trim() : "";
  if (!state) {
    return NextResponse.json(
      { error: "Report text (state) is required for Prism evaluation." },
      { status: 400 }
    );
  }
  if (state.length > MAX_STATE_CHARS) {
    return NextResponse.json(
      { error: `Input exceeds ${MAX_STATE_CHARS} characters.` },
      { status: 400 }
    );
  }

  try {
    const res = await fetch(`${SARVAM_BASE_URL}/v2/systemone`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: SARVAM_PRISM_MODEL,
        state,
        questions: {
          emergency_risk: {
            type: "noul",
            instructions:
              "Does this village health report describe a life-threatening emergency (chest pain, breathing trouble, seizure, unconsciousness, stroke, or heavy bleeding) requiring an immediate 108 ambulance?",
          },
          triage_route: {
            type: "choice",
            instructions:
              "Which Village Health early-warning tier should handle this report? Remember: no medicine prescriptions are allowed.",
            criteria: {
              log: "Single mild case or routine baseline report; record only.",
              watch: "Slightly rising cases across 2-3 houses; monitor closely.",
              verify:
                "Unusual cluster, same water source, many school children absent, or rash/diarrhoea cluster needing ASHA field verification.",
              alert_108:
                "Severe danger sign or acute emergency requiring immediate 108 ambulance / urgent medical officer alert.",
            },
          },
          severity_scale: {
            type: "score",
            instructions:
              "Rate the public-health urgency level of this report from routine to critical.",
            criteria: ["routine", "mild", "moderate", "high", "critical"],
          },
        },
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

    const data = (await res.json()) as {
      model?: string;
      answers?: Record<string, unknown>;
    };

    return NextResponse.json({
      model: data.model ?? SARVAM_PRISM_MODEL,
      answers: data.answers ?? {},
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error && err.name === "TimeoutError"
            ? "Sarvam Prism decision request timed out."
            : "Failed to contact Sarvam Prism Decisions API.",
      },
      { status: 502 }
    );
  }
}

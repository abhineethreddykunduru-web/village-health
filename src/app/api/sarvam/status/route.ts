import { NextResponse } from "next/server";
import { isSarvamConfigured } from "@/lib/sarvam";

export const dynamic = "force-dynamic";

export async function GET() {
  const configured = isSarvamConfigured();
  return NextResponse.json({
    configured,
    capabilities: {
      stt: configured,
      tts: configured,
      translate: configured,
      brain: configured,
      docAi: configured,
      voiceAgents: "placeholder",
    },
  });
}

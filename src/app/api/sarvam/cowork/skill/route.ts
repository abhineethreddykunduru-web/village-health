import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SKILL_MARKDOWN = `---
name: village-health-triage
description: Multilingual rural disease early-alert triage, ASHA verification workflow, and safe basic-care guidance for Village Health. Strictly forbids medicine names, dosages, or cure promises.
---

# Village Health Triage Skill (Sarvam Cowork)

Use this skill inside **Sarvam Cowork** to review incoming village health reports, draft daily ASHA verification briefs, and prepare safe multilingual public awareness notices.

## Supported Languages (Reply in Same Language)
- English (\`en-IN\`)
- Telugu (\`te-IN\`)
- Hindi (\`hi-IN\`)
- Marathi (\`mr-IN\`)
- Tamil (\`ta-IN\`)
- Kannada (\`kn-IN\`)
- Malayalam (\`ml-IN\`)

Always reply in the same language as the incoming message or brief request. Keep only \`Village Health\`, \`ASHA\`, \`PHC\`, and \`108\` in English when helpful.

## Strict Medical Safety Rules
1. **NO medicine names** (no paracetamol, antibiotics, tablets, syrups, or brand names).
2. **NO dosages** (no mg, ml, pills per day, or frequency instructions).
3. **NO cure promises** or definitive medical diagnoses.
4. For **chest pain, breathing trouble, seizures/fits, confusion, unconsciousness, or heavy bleeding**: direct immediately to **Call 108** and arrange urgent PHC/hospital transport.
5. For **personal symptoms** (e.g., knee pain, mild fever, stomach upset, cough): share basic supportive care first (rest, clean water/ORS, warm/cool compress, gentle movement, hygiene) and mention seeing a PHC doctor if danger signs appear. Ask for village/house count only optionally afterward.

## Early-Alert Signal Tiers
- **LOG** (score 0–2): Single/low baseline report. Record only; do not disturb medical officer.
- **WATCH** (score 3–5): Rising cases across multiple people/houses. ASHA monitors closely.
- **VERIFY** (score 6+, severe danger sign, or unusual cluster): Create immediate ASHA field verification task before alerting the medical officer.
- **ALERT**: Verified by ASHA or escalated when response timer expires; send concise summary with why-flagged factors to the PHC medical officer.

## Duplicate & Privacy Logic
- Count **people**, **different houses**, and **reporter types** separately.
- Ignore exact duplicate reports (same village, symptom, reporter, people count, house count) unless previously closed false.
- Do not publish villager names, house numbers, or phone numbers in summaries.

## Recommended Cowork Scheduled Brief
- **Morning ASHA Brief (08:00 IST):** Summarize active \`VERIFY\` and \`WATCH\` villages, water-source or school-absence flags, pending 48-hour follow-ups, and one short safety reminder in the requested regional language.
- **Escalation Check (18:00 IST):** List any unverified \`VERIFY\` reports still waiting for ASHA confirmation.
`;

/**
 * Generates a real, upload-ready Sarvam Cowork SKILL.md bundle following
 * docs.sarvam.ai Cowork / Managed Agents markdown skill format.
 */
export async function GET() {
  return new NextResponse(SKILL_MARKDOWN, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": 'attachment; filename="SKILL.md"',
      "Cache-Control": "no-store",
    },
  });
}

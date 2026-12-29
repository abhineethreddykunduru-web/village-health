import { EMERGENCY_SYMPTOMS, VILLAGES } from "./data";
import type {
  ContextType,
  HealthReport,
  ReportInput,
  Symptom,
  Tier,
  TriageResult,
  VillageAggregate,
} from "./types";

const TIER_COLORS: Record<Tier, string> = {
  Log: "#34d399",
  Watch: "#fde047",
  Verify: "#fb923c",
  Alert: "#ef4444",
};

export function tierColor(tier: Tier): string {
  return TIER_COLORS[tier];
}

export function aggregateVillage(
  villageName: string,
  reports: HealthReport[]
): VillageAggregate {
  const active = reports.filter(
    (r) => r.village === villageName && r.status !== "Closed false"
  );
  return {
    people: active.reduce((sum, r) => sum + r.people, 0),
    houses: active.reduce((sum, r) => sum + r.houses, 0),
    reporters: new Set(active.map((r) => r.reporter)).size,
    reportCount: active.length,
  };
}

export function getVillageTier(
  villageName: string,
  reports: HealthReport[]
): Tier {
  const active = reports.filter(
    (r) => r.village === villageName && r.status !== "Closed false"
  );
  if (active.some((r) => r.tier === "Alert")) return "Alert";
  if (active.some((r) => r.tier === "Verify")) return "Verify";
  if (active.some((r) => r.tier === "Watch")) return "Watch";
  return "Log";
}

export function findDuplicateReport(
  candidate: ReportInput,
  reports: HealthReport[]
): HealthReport | undefined {
  return reports.find(
    (r) =>
      r.status !== "Closed false" &&
      r.village === candidate.village &&
      r.symptom === candidate.symptom &&
      r.reporter === candidate.reporter &&
      r.people === candidate.people &&
      r.houses === candidate.houses
  );
}

function peopleWord(n: number): string {
  return n === 1 ? "person" : "people";
}

function housesWord(n: number): string {
  return n === 1 ? "house" : "houses";
}

function reporterTypeWord(n: number): string {
  return n === 1 ? "reporter type" : "reporter types";
}

export function evaluateTier(
  report: ReportInput,
  agg: VillageAggregate
): TriageResult {
  const factors: string[] = [];

  if (report.severity || EMERGENCY_SYMPTOMS.includes(report.symptom)) {
    const why = report.severity
      ? "Danger sign reported (immediate verify)"
      : `${report.symptom} reported (emergency escalation)`;
    return {
      tier: "Verify",
      score: 99,
      factors: [why],
      summary: `VERIFY — ${agg.people} ${peopleWord(agg.people)}, ${agg.houses} different ${housesWord(agg.houses)}, ${agg.reporters} ${reporterTypeWord(agg.reporters)}, ${report.symptom} in ${report.village}, context: ${report.context}${report.severity ? ", danger sign present" : ""}.`,
      guidance:
        "Unusual or severe signal. ASHA verification task created immediately; use 108 for emergency signs.",
    };
  }

  let score = 0;
  if (agg.people >= 5) {
    score += 3;
    factors.push(`${agg.people} people sick (+3)`);
  } else if (agg.people >= 4) {
    score += 2;
    factors.push(`${agg.people} people sick (+2)`);
  } else if (agg.people >= 3) {
    score += 1;
    factors.push(`${agg.people} people sick (+1)`);
  }

  if (agg.houses >= 4) {
    score += 3;
    factors.push(`${agg.houses} different houses (+3)`);
  } else if (agg.houses >= 3) {
    score += 2;
    factors.push(`${agg.houses} different houses (+2)`);
  } else if (agg.houses >= 2) {
    score += 1;
    factors.push(`${agg.houses} different houses (+1)`);
  }

  if (report.context === "Same water source") {
    score += 3;
    factors.push("Same water source (+3)");
  } else if (report.context === "Many school children absent") {
    score += 2;
    factors.push("Many school children absent (+2)");
  } else if (report.context === "Nearby villages also rising") {
    score += 2;
    factors.push("Nearby villages also rising (+2)");
  } else if (report.context === "Festival / migration crowd") {
    score -= 1;
    factors.push("Festival / migration crowd (-1)");
  }

  if (report.symptom === "Diarrhoea" && agg.people >= 4) {
    score += 2;
    factors.push("Diarrhoea cluster of 4+ people (+2)");
  }
  if (report.symptom === "Fever + rash") {
    score += 2;
    factors.push("Fever + rash pattern (+2)");
  }

  if (factors.length === 0) {
    factors.push("Low single-report baseline (+0)");
  }

  const tier: Tier = score >= 6 ? "Verify" : score >= 3 ? "Watch" : "Log";
  const summary = `${tier.toUpperCase()} — ${agg.people} ${peopleWord(agg.people)}, ${agg.houses} different ${housesWord(agg.houses)}, ${agg.reporters} ${reporterTypeWord(agg.reporters)}, ${report.symptom} in ${report.village}, context: ${report.context}.`;
  const guidance =
    tier === "Log"
      ? "Routine level. Record only — medical officer not disturbed."
      : tier === "Watch"
        ? "Rising pattern. ASHA rechecks; no officer alarm yet."
        : "Unusual pattern. ASHA verification task created before officer alert.";

  return { tier, score, factors, summary, guidance };
}

function normalizeDigits(input: string): string {
  // Convert Devanagari (०-९) and Telugu (౦-౯) digits to ASCII
  return input
    .replace(/[\u0966-\u096F]/g, (d) => String(d.charCodeAt(0) - 0x0966))
    .replace(/[\u0C66-\u0C6F]/g, (d) => String(d.charCodeAt(0) - 0x0C66));
}

export interface ParsedFields {
  village?: string;
  symptom?: Symptom;
  people?: number;
  houses?: number;
  context?: ContextType;
  severity?: boolean;
}

export function parseReportText(rawText: string): ParsedFields {
  const text = normalizeDigits(rawText);
  const low = text.toLowerCase();
  const parsed: ParsedFields = {};

  const villageByName = VILLAGES.find((v) =>
    low.includes(v.name.toLowerCase())
  );
  if (villageByName) {
    parsed.village = villageByName.name;
  } else if (/మహబూబ్|महबूब/.test(text)) {
    parsed.village = "Mahbubnagar";
  } else if (/సూర్యా|सूर्या|सूर्यापेट/.test(text)) {
    parsed.village = "Suryapet";
  } else if (/నల్గొండ|नलगोंडा/.test(text)) {
    parsed.village = "Nalgonda";
  } else if (/వరంగల్|वारंगल|वरंगल/.test(text)) {
    parsed.village = "Warangal";
  } else if (/కరీంనగర్|करीमनगर/.test(text)) {
    parsed.village = "Karimnagar";
  } else if (/వికారాబాద్|विकाराबाद/.test(text)) {
    parsed.village = "Vikarabad";
  } else if (/సంగారెడ్డి|संगारेड्डी/.test(text)) {
    parsed.village = "Sangareddy";
  } else if (/ఖమ్మం|खम्मम/.test(text)) {
    parsed.village = "Khammam";
  }

  if (/chest|ఛాతీ|छाती|छातीत|நெஞ்சு|ಎದೆ|നെഞ്ച്|നെഞ്ചു/.test(low)) {
    parsed.symptom = "Chest pain";
  } else if (
    /breath|breathing|శ్వాస|सांस|श्वास|மூச்சு|ಉಸಿರು|ശ്വാസം/.test(low)
  ) {
    parsed.symptom = "Breathing trouble";
  } else if (
    /diarrh|loose motion|విరేచన|दस्त|जुलाब|வயிற்றுப்போக்கு|ಭೇದಿ|വയറിളക്കം/.test(low)
  ) {
    parsed.symptom = "Diarrhoea";
  } else if (/rash|దద్దుర్|चकत्ते|पुरळ|தடிப்பு|ದದ್ದು|ചുണങ്ങ്/.test(low)) {
    parsed.symptom = "Fever + rash";
  } else if (
    /(fever|జ్వరం|बुखार|ताप|காய்ச்சல்|ಜ್ವರ|പനി)/.test(low) &&
    /(cough|దగ్గు|खांसी|खोकला|இருமல்|ಕೆಮ್ಮು|ചുമ)/.test(low)
  ) {
    parsed.symptom = "Fever + cough";
  } else if (/vomit|వాంత|उल्टी|उलट|வாந்தி|ವಾಂತಿ|ഛർദ്ദി/.test(low)) {
    parsed.symptom = "Vomiting";
  } else if (/fever|జ్వరం|बुखार|ताप|காய்ச்சல்|ಜ್ವರ|പനി/.test(low)) {
    parsed.symptom = "Fever";
  }

  const textWithoutDurations = text.replace(
    /\b\d+\s*(?:days?|weeks?|months?|years?|hours?|hrs?|minutes?|mins?|రోజులు|రోజుల|వారాలు|నెలలు|గంటలు|दिन|हफ्ते|महीने|घंटे|दिवस|நாட்கள்|ದಿನ|ദിവസം)\b/gi,
    " "
  );
  const nums = textWithoutDurations.match(/\d+/g);
  if (nums && nums.length > 0) {
    const p = Number(nums[0]);
    if (Number.isFinite(p) && p >= 1 && p <= 500) {
      parsed.people = p;
    }
    if (nums.length > 1) {
      const h = Number(nums[1]);
      if (Number.isFinite(h) && h >= 1 && h <= 500) {
        parsed.houses = h;
      }
    }
  }

  if (/water|నీటి|पानी|पाण्य|पाणी|நீர்|ನೀರಿನ|കുടിവെള്ള|വെള്ള/.test(low)) {
    parsed.context = "Same water source";
  } else if (/school|పాఠశాల|स्कूल|शाळा|பள்ளி|ಶಾಲೆ|സ്കൂൾ/.test(low)) {
    parsed.context = "Many school children absent";
  } else if (/nearby|సమీప|आसपास|जवळ|அருகில்|ಹತ್ತಿರ|സമീപ/.test(low)) {
    parsed.context = "Nearby villages also rising";
  } else if (/festival|crowd|జాతర|त्योहार|उत्सव|यात्रा|திருவிழா|ಜಾತ್ರೆ|ഉത്സവം/.test(low)) {
    parsed.context = "Festival / migration crowd";
  }

  if (
    /blood in stool|fits|seizure|confusion|unconscious|not drinking|death|రక్తం|మూర్ఛ|खून|दौरे|बेहोश/.test(
      low
    )
  ) {
    parsed.severity = true;
  }

  return parsed;
}

export function formatReadbackText(input: ReportInput): string {
  const danger = input.severity ? " Danger sign noted." : "";
  return `${input.village}, ${input.people} ${peopleWord(input.people)}, ${input.symptom}, ${input.houses} ${housesWord(input.houses)}. Reporter: ${input.reporter}. Context: ${input.context}.${danger} Is this correct?`;
}

export function formatPreviewGuidance(tier: Tier): string {
  if (tier === "Log") {
    return "Preview only: will be recorded as routine Log when saved.";
  }
  if (tier === "Watch") {
    return "Preview only: will be recorded as Watch when saved.";
  }
  return "Preview only: will create an ASHA verification task when saved.";
}

export function isEmergencySymptom(symptom: Symptom): boolean {
  return EMERGENCY_SYMPTOMS.includes(symptom);
}

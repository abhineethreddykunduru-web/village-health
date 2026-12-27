export type LanguageName =
  | "English"
  | "Telugu"
  | "Hindi"
  | "Marathi"
  | "Tamil"
  | "Kannada"
  | "Malayalam";

export type SarvamLangCode =
  | "en-IN"
  | "te-IN"
  | "hi-IN"
  | "mr-IN"
  | "ta-IN"
  | "kn-IN"
  | "ml-IN";

export type Symptom =
  | "Fever"
  | "Diarrhoea"
  | "Fever + cough"
  | "Fever + rash"
  | "Vomiting"
  | "Chest pain"
  | "Breathing trouble";

export type ReporterType =
  | "ASHA worker"
  | "Villager"
  | "School teacher"
  | "Anganwadi worker";

export type ContextType =
  | "None"
  | "Same water source"
  | "Many school children absent"
  | "Nearby villages also rising"
  | "Festival / migration crowd";

export type Tier = "Log" | "Watch" | "Verify" | "Alert";

export type FollowUpOutcome = "better" | "same" | "worse" | "hospital";

export type TabId =
  | "report"
  | "map"
  | "asha"
  | "emergency"
  | "wellness"
  | "firstaid"
  | "sarvam";

export interface Village {
  name: string;
  x: number;
  y: number;
  corridor: string;
}

export interface MapLane {
  id: string;
  from: string;
  to: string;
  label?: string;
  kind: "nh" | "sh" | "feeder";
  path: string;
}

export interface AshaNote {
  id: string;
  text: string;
  originalText?: string;
  createdAt: string;
  language: LanguageName;
}

export interface ReportInput {
  village: string;
  symptom: Symptom;
  people: number;
  houses: number;
  reporter: ReporterType;
  context: ContextType;
  severity: boolean;
  rawTranscript?: string;
  translatedTranscript?: string;
  sourceLang?: string;
  sourceChannel?: "voice" | "register" | "phone" | "manual";
  brainReasoning?: string;
  followUpQuestion?: string;
}

export interface HealthReport extends ReportInput {
  id: string;
  tier: Tier;
  status: string;
  createdAt: string;
  whyFactors: string[];
  whySummary: string;
  whyGuidance: string;
  followUp?: FollowUpOutcome;
  ashaNotes?: AshaNote[];
}

export interface VillageAggregate {
  people: number;
  houses: number;
  reporters: number;
  reportCount: number;
}

export interface TriageResult {
  tier: Tier;
  score: number;
  factors: string[];
  summary: string;
  guidance: string;
}

export interface LanguageMeta {
  name: LanguageName;
  nativeLabel: string;
  code: SarvamLangCode;
  speak: string;
  listening: string;
  samples: [string, string, string];
}

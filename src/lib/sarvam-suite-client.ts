import type { LanguageName, SarvamLangCode } from "./types";

export interface TokenFactoryModelItem {
  id: string;
  owned_by: string;
  access: string;
  context_length: number | null;
  supports_tools: boolean;
  supports_image_input: boolean;
  pricing: Record<string, unknown> | null;
}

export interface TokenFactoryCatalogResponse {
  source: string;
  count: number;
  models: TokenFactoryModelItem[];
}

export interface TokenFactoryChatResponse {
  model: string;
  content: string;
  usage: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  } | null;
}

export interface PrismAnswerNoul {
  noul?: number;
}

export interface PrismAnswerChoice {
  choice?: string;
  probabilities?: Record<string, number>;
}

export interface PrismAnswerScore {
  score?: number;
  probabilities?: Record<string, number>;
}

export interface PrismResponse {
  model: string;
  answers: {
    emergency_risk?: PrismAnswerNoul;
    triage_route?: PrismAnswerChoice;
    severity_scale?: PrismAnswerScore;
    [key: string]: unknown;
  };
}

export interface StudioVoiceoverResponse {
  model: string;
  speaker: string;
  language_code: string;
  audioBase64: string;
  mimeType: string;
}

export interface DubbingCreateResponse {
  endpoint: string;
  job: Record<string, unknown>;
}

export interface CoworkAgentsResponse {
  endpoint: string;
  data: unknown;
}

async function readApiError(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string };
    if (typeof data.error === "string" && data.error.trim()) {
      return `${data.error} (HTTP ${res.status})`;
    }
  } catch {
    // ignore JSON parse failure
  }
  return `${fallback} (HTTP ${res.status})`;
}

export async function fetchTokenFactoryModels(): Promise<TokenFactoryCatalogResponse> {
  const res = await fetch("/api/sarvam/token-factory/models", {
    method: "GET",
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(
      await readApiError(res, "Could not load Token Factory model catalog")
    );
  }
  return (await res.json()) as TokenFactoryCatalogResponse;
}

export async function runTokenFactoryBrief(
  model: string,
  prompt: string,
  language: LanguageName
): Promise<TokenFactoryChatResponse> {
  const res = await fetch("/api/sarvam/token-factory/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model, prompt, language }),
  });
  if (!res.ok) {
    throw new Error(
      await readApiError(res, "Token Factory completion failed")
    );
  }
  return (await res.json()) as TokenFactoryChatResponse;
}

export async function runPrismDecision(state: string): Promise<PrismResponse> {
  const res = await fetch("/api/sarvam/prism", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ state }),
  });
  if (!res.ok) {
    throw new Error(await readApiError(res, "Sarvam Prism decision failed"));
  }
  return (await res.json()) as PrismResponse;
}

export async function generateStudioVoiceover(
  text: string,
  languageCode: SarvamLangCode,
  speaker: string,
  pace: number
): Promise<StudioVoiceoverResponse> {
  const res = await fetch("/api/sarvam/studio/voiceover", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text,
      language_code: languageCode,
      speaker,
      pace,
    }),
  });
  if (!res.ok) {
    throw new Error(
      await readApiError(res, "Content Studio voiceover failed")
    );
  }
  return (await res.json()) as StudioVoiceoverResponse;
}

export async function createDubbingJob(
  jobName: string,
  srcLang: string,
  targetLangs: string[],
  numSpeakers: number
): Promise<DubbingCreateResponse> {
  const res = await fetch("/api/sarvam/studio/dubbing", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      job_name: jobName,
      src_lang: srcLang,
      target_langs: targetLangs,
      num_speakers: numSpeakers,
    }),
  });
  if (!res.ok) {
    throw new Error(await readApiError(res, "Dubbing job creation failed"));
  }
  return (await res.json()) as DubbingCreateResponse;
}

export async function fetchCoworkAgents(): Promise<CoworkAgentsResponse> {
  const res = await fetch("/api/sarvam/cowork/agents", {
    method: "GET",
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(
      await readApiError(res, "Could not fetch Sarvam Cowork agents")
    );
  }
  return (await res.json()) as CoworkAgentsResponse;
}

export function triggerDownloadBase64Wav(
  base64: string,
  filename: string
): void {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: "audio/wav" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

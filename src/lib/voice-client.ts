import type {
  ContextType,
  LanguageName,
  SarvamLangCode,
  Symptom,
} from "./types";

export interface BrainExtractResult {
  model: string;
  extracted: {
    village: string | null;
    symptom: Symptom | null;
    people: number | null;
    houses: number | null;
    context: ContextType | null;
    severity: boolean | null;
  };
  reasoning: string | null;
  followUpQuestion: string | null;
}

export interface DocAiJobResult {
  job_id: string;
  status: string;
  extractedText?: string;
  error?: string;
}

export interface SttResponse {
  transcript: string;
  language_code: string | null;
  request_id: string | null;
}

export interface TranslateResponse {
  translated_text: string;
  source_language_code: string;
  request_id: string | null;
}

export interface TtsResponse {
  audioBase64: string;
  mimeType: string;
  model: string;
  speaker: string;
  request_id: string | null;
}

export class SarvamClientError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "SarvamClientError";
    this.status = status;
    this.code = code;
  }
}

export async function fetchSarvamStatus(): Promise<boolean> {
  try {
    const res = await fetch("/api/sarvam/status", { cache: "no-store" });
    if (!res.ok) return false;
    const data = (await res.json()) as { configured?: boolean };
    return Boolean(data.configured);
  } catch {
    return false;
  }
}

export async function transcribeAudio(
  audioBlob: Blob,
  languageCode: SarvamLangCode | "unknown",
  filename: string
): Promise<SttResponse> {
  const form = new FormData();
  form.append("file", audioBlob, filename);
  form.append("language_code", languageCode);
  form.append("mode", "transcribe");

  const res = await fetch("/api/sarvam/stt", {
    method: "POST",
    body: form,
  });

  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    code?: string;
    transcript?: string;
    language_code?: string | null;
    request_id?: string | null;
  };

  if (!res.ok) {
    throw new SarvamClientError(
      data.error ?? "Voice transcription failed.",
      res.status,
      data.code
    );
  }

  return {
    transcript: data.transcript ?? "",
    language_code: data.language_code ?? null,
    request_id: data.request_id ?? null,
  };
}

export async function translateText(
  input: string,
  sourceLanguageCode: SarvamLangCode | "auto",
  targetLanguageCode: SarvamLangCode
): Promise<TranslateResponse> {
  if (sourceLanguageCode === targetLanguageCode) {
    return {
      translated_text: input,
      source_language_code: sourceLanguageCode,
      request_id: null,
    };
  }

  const res = await fetch("/api/sarvam/translate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      input,
      source_language_code: sourceLanguageCode,
      target_language_code: targetLanguageCode,
    }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    code?: string;
    translated_text?: string;
    source_language_code?: string;
    request_id?: string | null;
  };

  if (!res.ok) {
    throw new SarvamClientError(
      data.error ?? "Translation failed.",
      res.status,
      data.code
    );
  }

  return {
    translated_text: data.translated_text ?? input,
    source_language_code: data.source_language_code ?? sourceLanguageCode,
    request_id: data.request_id ?? null,
  };
}

export async function synthesizeSpeech(
  text: string,
  languageCode: SarvamLangCode,
  pace = 1.0
): Promise<TtsResponse> {
  const res = await fetch("/api/sarvam/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text,
      language_code: languageCode,
      speaker: "shubh",
      pace,
    }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    code?: string;
    audioBase64?: string;
    mimeType?: string;
    model?: string;
    speaker?: string;
    request_id?: string | null;
  };

  if (!res.ok || !data.audioBase64) {
    throw new SarvamClientError(
      data.error ?? "Speech playback failed.",
      res.status,
      data.code
    );
  }

  return {
    audioBase64: data.audioBase64,
    mimeType: data.mimeType ?? "audio/wav",
    model: data.model ?? "bulbul:v3",
    speaker: data.speaker ?? "shubh",
    request_id: data.request_id ?? null,
  };
}

export function playBase64Audio(
  base64: string,
  mimeType = "audio/wav"
): Promise<void> {
  return new Promise((resolve, reject) => {
    const audio = new Audio(`data:${mimeType};base64,${base64}`);
    audio.onended = () => resolve();
    audio.onerror = () => reject(new Error("Could not play generated audio."));
    audio.play().catch(reject);
  });
}

export function pickAudioMimeType(): { mimeType: string; extension: string } {
  if (typeof MediaRecorder === "undefined") {
    return { mimeType: "audio/webm", extension: "webm" };
  }
  const candidates = [
    { mimeType: "audio/webm;codecs=opus", extension: "webm" },
    { mimeType: "audio/webm", extension: "webm" },
    { mimeType: "audio/mp4", extension: "m4a" },
    { mimeType: "audio/ogg;codecs=opus", extension: "ogg" },
  ];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: "", extension: "webm" };
}

export async function analyzeWithBrain(
  text: string,
  language: LanguageName
): Promise<BrainExtractResult> {
  const res = await fetch("/api/sarvam/brain", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, mode: "extract", language }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    code?: string;
    model?: string;
    extracted?: BrainExtractResult["extracted"];
    reasoning?: string | null;
    followUpQuestion?: string | null;
  };

  if (!res.ok || !data.extracted) {
    throw new SarvamClientError(
      data.error ?? "Sarvam 105B analysis failed.",
      res.status,
      data.code
    );
  }

  return {
    model: data.model ?? "sarvam-105b",
    extracted: data.extracted,
    reasoning: data.reasoning ?? null,
    followUpQuestion: data.followUpQuestion ?? null,
  };
}

export async function summarizeAshaNoteWithBrain(
  noteText: string
): Promise<string> {
  const res = await fetch("/api/sarvam/brain", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text: noteText,
      mode: "summarize_note",
      language: "English",
    }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    code?: string;
    text?: string;
  };

  if (!res.ok || !data.text) {
    throw new SarvamClientError(
      data.error ?? "Could not summarize ASHA note.",
      res.status,
      data.code
    );
  }
  return data.text;
}

export async function explainSignalWithBrain(
  language: LanguageName,
  contextData: {
    village: string;
    symptom: string;
    people: number;
    houses: number;
    context: string;
    tier: string;
    severity: boolean;
  }
): Promise<string> {
  const res = await fetch("/api/sarvam/brain", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      mode: "explain",
      language,
      text: "Explain this village signal tier calmly in plain words.",
      contextData,
    }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    code?: string;
    text?: string;
  };

  if (!res.ok || !data.text) {
    throw new SarvamClientError(
      data.error ?? "Could not generate explanation.",
      res.status,
      data.code
    );
  }
  return data.text;
}

export async function uploadRegisterPhoto(
  file: File,
  languageCode: SarvamLangCode
): Promise<{ job_id: string; status: string }> {
  const form = new FormData();
  form.append("file", file, file.name || "register.jpg");
  form.append("language", languageCode);

  const res = await fetch("/api/sarvam/doc-ai", {
    method: "POST",
    body: form,
  });

  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    code?: string;
    job_id?: string;
    status?: string;
  };

  if (!res.ok || !data.job_id) {
    throw new SarvamClientError(
      data.error ?? "Document AI upload failed.",
      res.status,
      data.code
    );
  }

  return { job_id: data.job_id, status: data.status ?? "pending" };
}

export async function pollRegisterJob(jobId: string): Promise<DocAiJobResult> {
  const res = await fetch(`/api/sarvam/doc-ai/${encodeURIComponent(jobId)}`, {
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    code?: string;
    job_id?: string;
    status?: string;
    extractedText?: string;
  };

  if (!res.ok) {
    throw new SarvamClientError(
      data.error ?? "Document AI status check failed.",
      res.status,
      data.code
    );
  }

  return {
    job_id: data.job_id ?? jobId,
    status: data.status ?? "pending",
    extractedText: data.extractedText,
    error: data.error,
  };
}

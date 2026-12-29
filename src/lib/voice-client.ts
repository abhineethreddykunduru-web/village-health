import type {
  ContextType,
  LanguageName,
  SarvamLangCode,
  Symptom,
} from "./types";

export type BrainIntent =
  | "emergency"
  | "personal_question"
  | "community_report";

export interface BrainExtractResult {
  model: string;
  intent: BrainIntent;
  detectedLanguage?: LanguageName;
  careAnswer: string | null;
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

export function normalizeRecordingMime(
  rawMime: string,
  fallbackExt = "webm"
): { mimeType: string; extension: string } {
  // Always strip ";codecs=opus" etc. before attaching to FormData / Blob.
  const base = (rawMime || "").split(";")[0].trim().toLowerCase();
  switch (base) {
    case "audio/webm":
    case "video/webm":
      return { mimeType: "audio/webm", extension: "webm" };
    case "audio/ogg":
    case "audio/opus":
      return { mimeType: "audio/ogg", extension: "ogg" };
    case "audio/mp4":
    case "audio/m4a":
    case "audio/x-m4a":
    case "video/mp4":
      return { mimeType: "audio/mp4", extension: "m4a" };
    case "audio/wav":
    case "audio/x-wav":
    case "audio/wave":
      return { mimeType: "audio/wav", extension: "wav" };
    case "audio/mpeg":
    case "audio/mp3":
      return { mimeType: "audio/mpeg", extension: "mp3" };
    case "audio/aac":
      return { mimeType: "audio/aac", extension: "aac" };
    default:
      return {
        mimeType: fallbackExt === "m4a" ? "audio/mp4" : "audio/webm",
        extension: fallbackExt,
      };
  }
}

function encodeMonoPcmWav(samples: Float32Array, sampleRate: number): Blob {
  const numChannels = 1;
  const bytesPerSample = 2;
  const dataSize = samples.length * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeString = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i++) {
      view.setUint8(offset + i, value.charCodeAt(i));
    }
  };

  writeString(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true);
  view.setUint16(32, numChannels * bytesPerSample, true);
  view.setUint16(34, 16, true); // bits per sample
  writeString(36, "data");
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: "audio/wav" });
}

/**
 * Converts recorded browser audio (WebM/Opus, OGG/Opus, MP4/AAC) into a clean
 * 16 kHz mono 16-bit PCM WAV blob so Sarvam Saaras accepts every device cleanly.
 */
export async function convertAudioBlobToWav(blob: Blob): Promise<Blob | null> {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx || typeof OfflineAudioContext === "undefined") return null;

  let decodeCtx: AudioContext | null = null;
  try {
    const arrayBuffer = await blob.arrayBuffer();
    decodeCtx = new AudioCtx();
    const decoded = await decodeCtx.decodeAudioData(arrayBuffer.slice(0));

    const targetRate = 16000;
    const frameCount = Math.max(1, Math.ceil(decoded.duration * targetRate));
    const offline = new OfflineAudioContext(1, frameCount, targetRate);
    const source = offline.createBufferSource();
    source.buffer = decoded;
    source.connect(offline.destination);
    source.start(0);
    const rendered = await offline.startRendering();
    return encodeMonoPcmWav(rendered.getChannelData(0), targetRate);
  } catch {
    return null;
  } finally {
    await decodeCtx?.close().catch(() => {});
  }
}

export async function transcribeAudio(
  audioBlob: Blob,
  languageCode: SarvamLangCode | "unknown",
  filename: string
): Promise<SttResponse> {
  // Always strip ";codecs=..." first so mobile containers never pass invalid MIME types.
  const extFromName = filename.split(".").pop() || "webm";
  const cleanInfo = normalizeRecordingMime(audioBlob.type, extFromName);
  let uploadBlob = new Blob([await audioBlob.arrayBuffer()], {
    type: cleanInfo.mimeType,
  });
  let uploadName = `village-report.${cleanInfo.extension}`;

  // Prefer clean 16 kHz mono PCM WAV for cross-browser (iOS/Android/Desktop) compatibility.
  if (cleanInfo.mimeType !== "audio/wav") {
    const wavBlob = await convertAudioBlobToWav(uploadBlob);
    if (wavBlob && wavBlob.size > 44) {
      uploadBlob = wavBlob;
      uploadName = "village-report.wav";
    }
  }

  const form = new FormData();
  form.append("file", uploadBlob, uploadName);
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

let activeAudio: HTMLAudioElement | null = null;
let activeAudioUrl: string | null = null;

// Tiny 1-sample silent WAV used to unlock mobile autoplay inside a click/tap gesture.
const SILENT_WAV_DATA_URL =
  "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";

export function primeMobileAudio(): void {
  if (typeof window === "undefined") return;
  try {
    if (!activeAudio) {
      activeAudio = new Audio();
      activeAudio.preload = "auto";
      activeAudio.setAttribute("playsinline", "true");
    }
    activeAudio.src = SILENT_WAV_DATA_URL;
    activeAudio.volume = 0;
    const p = activeAudio.play();
    if (p) {
      p.then(() => {
        activeAudio?.pause();
        if (activeAudio) activeAudio.volume = 1;
      }).catch(() => {
        if (activeAudio) activeAudio.volume = 1;
      });
    }
  } catch {
    // Best-effort gesture unlock
  }
}

export function stopActiveAudio() {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.volume = 1;
  }
  if (activeAudioUrl) {
    URL.revokeObjectURL(activeAudioUrl);
    activeAudioUrl = null;
  }
}

export function playBase64Audio(
  base64: string,
  mimeType = "audio/wav"
): Promise<void> {
  return new Promise((resolve, reject) => {
    try {
      stopActiveAudio();
      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const cleanMime = mimeType.split(";")[0].trim() || "audio/wav";
      const blob = new Blob([bytes], { type: cleanMime });
      const url = URL.createObjectURL(blob);
      const audio = activeAudio ?? new Audio();
      audio.src = url;
      audio.volume = 1;
      audio.preload = "auto";
      audio.setAttribute("playsinline", "true");
      activeAudio = audio;
      activeAudioUrl = url;

      const cleanup = () => {
        if (activeAudioUrl === url) {
          URL.revokeObjectURL(url);
          activeAudioUrl = null;
        }
      };

      audio.onended = () => {
        cleanup();
        resolve();
      };
      audio.onerror = () => {
        cleanup();
        reject(new Error("Could not play generated audio."));
      };
      audio.play().catch((err) => {
        cleanup();
        reject(err);
      });
    } catch (err) {
      reject(err);
    }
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
    intent?: BrainIntent;
    detectedLanguage?: LanguageName;
    careAnswer?: string | null;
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
    intent: data.intent ?? "community_report",
    detectedLanguage: data.detectedLanguage,
    careAnswer: data.careAnswer ?? null,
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

// --- Persistent mic stream reuse (prevents browser re-prompting permission every tap) ---
let cachedMicStream: MediaStream | null = null;

function isStreamLive(stream: MediaStream | null): stream is MediaStream {
  if (!stream) return false;
  const tracks = stream.getAudioTracks();
  return tracks.length > 0 && tracks.some((t) => t.readyState === "live");
}

export async function acquireMicStream(): Promise<MediaStream> {
  if (isStreamLive(cachedMicStream)) {
    cachedMicStream.getAudioTracks().forEach((t) => {
      t.enabled = true;
    });
    return cachedMicStream;
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
  });
  cachedMicStream = stream;
  return stream;
}

/**
 * Mutes the cached microphone track between recordings instead of calling track.stop(),
 * so mobile/desktop browsers do NOT ask for microphone permission on every single tap.
 */
export function muteMicStream(stream: MediaStream | null): void {
  const target = stream ?? cachedMicStream;
  if (!target) return;
  target.getAudioTracks().forEach((t) => {
    t.enabled = false;
  });
}

/**
 * Releases the cached mic stream completely (call only on unexpected error / revocation).
 */
export function releaseMicStream(): void {
  if (!cachedMicStream) return;
  cachedMicStream.getTracks().forEach((t) => t.stop());
  cachedMicStream = null;
}

/**
 * Starts lightweight Web Audio RMS silence detection.
 * Waits until speech is heard, then calls onSilence() after continuous silence.
 */
export function createSilenceDetector(
  stream: MediaStream,
  onSilence: () => void,
  options?: {
    silenceMs?: number;
    noSpeechMs?: number;
    speechThreshold?: number;
    silenceThreshold?: number;
  }
): () => void {
  if (typeof window === "undefined") return () => {};
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return () => {};

  const silenceMs = options?.silenceMs ?? 1700;
  const noSpeechMs = options?.noSpeechMs ?? 7500;
  const speechThreshold = options?.speechThreshold ?? 0.03;
  const silenceThreshold = options?.silenceThreshold ?? 0.02;

  let ctx: AudioContext | null = null;
  let interval: ReturnType<typeof setInterval> | null = null;
  let stopped = false;

  try {
    ctx = new AudioCtx();
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    source.connect(analyser);
    const buffer = new Uint8Array(analyser.fftSize);

    let hasSpoken = false;
    let silenceStart: number | null = null;
    const startedAt = Date.now();

    interval = setInterval(() => {
      if (stopped) return;
      analyser.getByteTimeDomainData(buffer);
      let sumSquares = 0;
      for (let i = 0; i < buffer.length; i++) {
        const norm = (buffer[i] - 128) / 128;
        sumSquares += norm * norm;
      }
      const rms = Math.sqrt(sumSquares / buffer.length);
      const now = Date.now();

      if (rms >= speechThreshold) {
        hasSpoken = true;
        silenceStart = null;
      } else if (hasSpoken && rms < silenceThreshold) {
        if (silenceStart === null) {
          silenceStart = now;
        } else if (now - silenceStart >= silenceMs) {
          stopped = true;
          onSilence();
        }
      } else if (!hasSpoken && now - startedAt >= noSpeechMs) {
        stopped = true;
        onSilence();
      }
    }, 120);
  } catch {
    // Graceful fallback if AudioContext cannot attach
  }

  return () => {
    stopped = true;
    if (interval) {
      clearInterval(interval);
      interval = null;
    }
    ctx?.close().catch(() => {});
    ctx = null;
  };
}

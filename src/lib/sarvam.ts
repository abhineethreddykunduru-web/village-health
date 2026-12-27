import "server-only";

export const SARVAM_BASE_URL = "https://api.sarvam.ai";
export const SARVAM_STT_MODEL = "saaras:v4";
export const SARVAM_TTS_MODEL = "bulbul:v3";
export const SARVAM_TTS_V4_MODEL = "bulbul:v4-flash";
export const SARVAM_TTS_V4_DEFAULT_SPEAKER = "shubh_enhi_ads";
export const SARVAM_TTS_SPEAKER = "shubh";
export const SARVAM_TRANSLATE_MODEL = "mayura:v1";
export const SARVAM_BRAIN_MODEL = "sarvam-105b";
export const SARVAM_PRISM_MODEL = "sarvam-prism";
export const SARVAM_DOC_AI_BASE = `${SARVAM_BASE_URL}/doc-ai/v1`;
export const SARVAM_DUBBING_BASE = `${SARVAM_BASE_URL}/dubbing`;
export const SARVAM_COWORK_BASE = "https://chat.sarvamclaw.sarvam.ai";

export const SARVAM_LANG_CODES = new Set([
  "en-IN",
  "hi-IN",
  "bn-IN",
  "ta-IN",
  "te-IN",
  "mr-IN",
  "gu-IN",
  "kn-IN",
  "ml-IN",
  "pa-IN",
  "od-IN",
]);

export const SARVAM_V3_SPEAKERS = new Set([
  "shubh",
  "aditya",
  "ritu",
  "priya",
  "neha",
  "rahul",
  "pooja",
  "rohan",
  "simran",
  "kavya",
  "amit",
  "dev",
  "ishita",
  "shreya",
  "ratan",
  "varun",
  "manan",
  "sumit",
  "roopa",
  "kabir",
  "aayan",
  "ashutosh",
  "advait",
  "amelia",
  "sophia",
  "anand",
  "tanya",
  "tarun",
  "sunny",
  "mani",
  "gokul",
  "vijay",
  "shruti",
  "suhani",
  "mohit",
  "kavitha",
  "rehan",
  "soham",
  "rupali",
]);

const PLACEHOLDER_KEY = "your_sarvam_api_key_here";

/**
 * Reads SARVAM_API_KEY exclusively from the server environment (.env.local / Vercel env).
 * Never logs, prints, or returns the key value.
 */
export function getSarvamApiKey(): string | null {
  const raw = process.env.SARVAM_API_KEY?.trim();
  if (!raw || raw === PLACEHOLDER_KEY) {
    return null;
  }
  return raw;
}

export function isSarvamConfigured(): boolean {
  return getSarvamApiKey() !== null;
}

export function sarvamTimeoutSignal(ms = 25_000): AbortSignal {
  return AbortSignal.timeout(ms);
}

/**
 * Extracts a safe, user-facing error message without ever exposing credentials or headers.
 */
export async function readSafeSarvamError(res: Response): Promise<string> {
  try {
    const contentType = res.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      const data = (await res.json()) as {
        error?: { message?: string } | string;
        message?: string;
        detail?: string;
      };
      if (typeof data.error === "string" && data.error.trim()) {
        return data.error.slice(0, 200);
      }
      if (
        typeof data.error === "object" &&
        data.error?.message &&
        data.error.message.trim()
      ) {
        return data.error.message.slice(0, 200);
      }
      if (typeof data.message === "string" && data.message.trim()) {
        return data.message.slice(0, 200);
      }
      if (typeof data.detail === "string" && data.detail.trim()) {
        return data.detail.slice(0, 200);
      }
    }
  } catch {
    // Fall back to generic status error below.
  }
  if (res.status === 401 || res.status === 403) {
    return "Sarvam API authentication failed. Please check SARVAM_API_KEY in .env.local.";
  }
  if (res.status === 429) {
    return "Sarvam API rate limit reached. Please wait a moment and try again.";
  }
  return `Sarvam API request failed (${res.status}).`;
}

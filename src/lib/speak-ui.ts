import { LANGUAGE_CONFIG } from "./data";
import type { LanguageName } from "./types";
import { playBase64Audio, synthesizeSpeech } from "./voice-client";

/**
 * Plays a short phrase in the chosen language via Sarvam Bulbul TTS when live,
 * falling back to the browser's built-in SpeechSynthesis so language buttons
 * always give audible feedback even before a key is configured.
 */
export async function speakPhrase(
  text: string,
  lang: LanguageName,
  sarvamLive: boolean | null
): Promise<void> {
  const code = LANGUAGE_CONFIG[lang].code;

  if (sarvamLive) {
    try {
      const tts = await synthesizeSpeech(text, code);
      await playBase64Audio(tts.audioBase64, tts.mimeType);
      return;
    } catch {
      // Fall through to browser speechSynthesis
    }
  }

  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    await new Promise<void>((resolve) => {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = code;
        utter.rate = 0.92;
        utter.onend = () => resolve();
        utter.onerror = () => resolve();
        window.speechSynthesis.speak(utter);
        // Safety timeout so UI never hangs if speechSynthesis doesn't fire onend
        setTimeout(resolve, 4500);
      } catch {
        resolve();
      }
    });
  }
}

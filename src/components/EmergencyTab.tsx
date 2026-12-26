"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertOctagon, BellRing, PhoneCall, Volume2 } from "lucide-react";
import { LANGUAGE_CONFIG } from "@/lib/data";
import type { LanguageName } from "@/lib/types";
import {
  playBase64Audio,
  synthesizeSpeech,
  translateText,
} from "@/lib/voice-client";

interface EmergencyTabProps {
  lang: LanguageName;
  sarvamLive: boolean | null;
  autoSpeakTrigger?: number;
  autoSpeakText?: string | null;
  onToast: (message: string) => void;
}

const EMERGENCY_SCRIPT =
  "Emergency. Sit down. Do not walk. Call 108 now. Tell the ambulance your age, the problem, your village, a landmark, and your phone number. Alert family or the nearby ASHA worker.";

export function EmergencyTab({
  lang,
  sarvamLive,
  autoSpeakTrigger = 0,
  autoSpeakText = null,
  onToast,
}: EmergencyTabProps) {
  const [speaking, setSpeaking] = useState(false);
  const lastTriggerRef = useRef(0);

  const speakEmergency = useCallback(
    async (customText?: string | null) => {
      if (!sarvamLive) {
        onToast(
          "Demo Voice Mode: add SARVAM_API_KEY in .env.local for spoken 108 guidance."
        );
        return;
      }
      setSpeaking(true);
      try {
        const targetCode = LANGUAGE_CONFIG[lang].code;
        let textToSpeak = customText?.trim() || EMERGENCY_SCRIPT;
        if (!customText && targetCode !== "en-IN") {
          const translated = await translateText(
            EMERGENCY_SCRIPT,
            "en-IN",
            targetCode
          );
          textToSpeak = translated.translated_text;
        }
        const tts = await synthesizeSpeech(textToSpeak, targetCode);
        await playBase64Audio(tts.audioBase64, tts.mimeType);
      } catch (err) {
        onToast(
          err instanceof Error
            ? err.message
            : "Could not play 108 voice guidance. Tap Listen."
        );
      } finally {
        setSpeaking(false);
      }
    },
    [lang, onToast, sarvamLive]
  );

  useEffect(() => {
    if (autoSpeakTrigger > 0 && autoSpeakTrigger !== lastTriggerRef.current) {
      lastTriggerRef.current = autoSpeakTrigger;
      void speakEmergency(autoSpeakText);
    }
  }, [autoSpeakTrigger, autoSpeakText, speakEmergency]);

  function handleSpeak() {
    void speakEmergency(autoSpeakText);
  }

  return (
    <section className="vh-emergency-card p-5 text-center sm:p-8">
      <div className="mx-auto mb-3 inline-flex h-16 w-16 items-center justify-center rounded-full bg-red-600/25 text-red-300 ring-2 ring-red-500/60">
        <AlertOctagon className="h-9 w-9" aria-hidden="true" />
      </div>
      <h2 className="m-0 text-2xl font-black text-white sm:text-3xl">
        Emergency Mode
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-red-100 sm:text-base">
        Chest pain, breathing trouble, fits, confusion, or heavy bleeding?
      </p>
      <p className="mt-2 text-lg font-black text-red-200">
        Sit down. Do not walk. Call 108 now.
      </p>

      <a
        href="tel:108"
        className="mx-auto my-5 flex max-w-md items-center justify-center gap-3 rounded-2xl bg-red-600 px-6 py-5 text-3xl font-black text-white shadow-[0_16px_40px_rgba(220,38,38,0.45)] transition hover:bg-red-500 active:scale-[0.98]"
      >
        <PhoneCall className="h-8 w-8" aria-hidden="true" />
        CALL 108
      </a>

      <div className="mx-auto max-w-md rounded-2xl border border-red-500/30 bg-black/25 p-4 text-left text-sm leading-relaxed text-red-100">
        <p className="m-0 font-extrabold text-red-200">Tell the ambulance:</p>
        <ul className="mb-0 mt-1.5 list-disc space-y-1 pl-5">
          <li>Age and main problem</li>
          <li>Village name and nearest landmark</li>
          <li>Your phone number</li>
        </ul>
        <p className="mb-0 mt-3 text-xs text-red-200/80">
          Websites cannot silently auto-call — one huge tap is the safe design.
        </p>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() =>
            onToast(
              "Demo: family + ASHA alert prepared with village and landmark."
            )
          }
          className="inline-flex min-h-12 items-center gap-2 rounded-full bg-amber-600 px-5 py-3 text-sm font-extrabold text-white transition hover:bg-amber-500 active:scale-95"
        >
          <BellRing className="h-4 w-4" aria-hidden="true" />
          Alert family + ASHA (demo)
        </button>

        <button
          type="button"
          onClick={handleSpeak}
          disabled={speaking}
          className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#12365e] px-5 py-3 text-sm font-extrabold text-[#dbeafe] transition hover:bg-[#194678] disabled:opacity-60"
        >
          <Volume2 className="h-4 w-4" aria-hidden="true" />
          {speaking ? "Speaking…" : `Listen (${lang})`}
        </button>
      </div>
    </section>
  );
}

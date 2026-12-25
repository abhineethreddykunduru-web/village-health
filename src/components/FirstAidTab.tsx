"use client";

import { useState } from "react";
import { Bandage, Volume2 } from "lucide-react";
import { FIRST_AID_ITEMS, LANGUAGE_CONFIG } from "@/lib/data";
import type { LanguageName } from "@/lib/types";
import {
  playBase64Audio,
  synthesizeSpeech,
  translateText,
} from "@/lib/voice-client";

interface FirstAidTabProps {
  lang: LanguageName;
  sarvamLive: boolean | null;
  onToast: (message: string) => void;
}

export function FirstAidTab({ lang, sarvamLive, onToast }: FirstAidTabProps) {
  const [speaking, setSpeaking] = useState(false);

  async function handleListen() {
    if (!sarvamLive) {
      onToast(
        "Demo Voice Mode: add SARVAM_API_KEY in .env.local for spoken first aid steps."
      );
      return;
    }
    setSpeaking(true);
    try {
      const englishText = FIRST_AID_ITEMS.map(
        (item) => `${item.title}: ${item.text}`
      ).join(" ");
      const targetCode = LANGUAGE_CONFIG[lang].code;
      const textToSpeak =
        targetCode === "en-IN"
          ? englishText
          : (await translateText(englishText, "en-IN", targetCode))
              .translated_text;
      const tts = await synthesizeSpeech(textToSpeak, targetCode);
      await playBase64Audio(tts.audioBase64, tts.mimeType);
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : "Could not play first aid audio."
      );
    } finally {
      setSpeaking(false);
    }
  }

  return (
    <section className="vh-card p-4 sm:p-5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="m-0 flex items-center gap-2 text-xl font-black">
          <Bandage className="h-5 w-5 text-sky-400" aria-hidden="true" />
          First Aid
        </h2>
        <button
          type="button"
          onClick={handleListen}
          disabled={speaking}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#12365e] px-3.5 py-2 text-xs font-extrabold text-[#dbeafe] transition hover:bg-[#1a497d] disabled:opacity-60"
        >
          <Volume2 className="h-4 w-4" aria-hidden="true" />
          {speaking ? "Speaking…" : `Listen (${lang})`}
        </button>
      </div>
      <p className="mb-4 text-sm text-[#a9c3e8]">
        Basic immediate steps only. No medicine name, no dose, no cure promise.
        For danger signs, go to the PHC or call 108 right away.
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        {FIRST_AID_ITEMS.map((item, idx) => {
          const isUrgent = idx === FIRST_AID_ITEMS.length - 1;
          return (
            <article
              key={item.title}
              className={`rounded-2xl border p-4 ${
                isUrgent
                  ? "border-red-500/60 bg-red-950/35 sm:col-span-2"
                  : "border-[#1e3a5f] bg-[#0a1d33]"
              }`}
            >
              <h3
                className={`m-0 text-base font-black ${
                  isUrgent ? "text-red-300" : "text-sky-300"
                }`}
              >
                {item.title}
              </h3>
              <p className="mb-0 mt-1.5 text-sm leading-relaxed text-[#dbeafe]">
                {item.text}
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}

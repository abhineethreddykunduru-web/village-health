"use client";

import { useState } from "react";
import { Salad, Volume2 } from "lucide-react";
import { LANGUAGE_CONFIG } from "@/lib/data";
import { WELLNESS_ITEMS_BY_LANG } from "@/lib/language-replies";
import { UI_TEXT } from "@/lib/ui-i18n";
import type { LanguageName } from "@/lib/types";
import { playBase64Audio, synthesizeSpeech } from "@/lib/voice-client";

interface WellnessTabProps {
  lang: LanguageName;
  sarvamLive: boolean | null;
  onToast: (message: string) => void;
}

export function WellnessTab({ lang, sarvamLive, onToast }: WellnessTabProps) {
  const [speaking, setSpeaking] = useState(false);
  const items = WELLNESS_ITEMS_BY_LANG[lang];
  const t = UI_TEXT[lang].wellness;

  async function handleListen() {
    if (!sarvamLive) {
      onToast(
        "Demo Voice Mode: add SARVAM_API_KEY in .env.local for spoken wellness tips."
      );
      return;
    }
    setSpeaking(true);
    try {
      const textToSpeak = items
        .map((item) => `${item.title}: ${item.text}`)
        .join(" ");
      const targetCode = LANGUAGE_CONFIG[lang].code;
      const tts = await synthesizeSpeech(textToSpeak, targetCode);
      await playBase64Audio(tts.audioBase64, tts.mimeType);
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : "Could not play wellness audio."
      );
    } finally {
      setSpeaking(false);
    }
  }

  return (
    <section className="vh-card p-4 sm:p-5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="m-0 flex items-center gap-2 text-xl font-black">
          <Salad className="h-5 w-5 text-emerald-400" aria-hidden="true" />
          {t.title}
        </h2>
        <button
          type="button"
          onClick={handleListen}
          disabled={speaking}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#12365e] px-3.5 py-2 text-xs font-extrabold text-[#dbeafe] transition hover:bg-[#1a497d] disabled:opacity-60"
        >
          <Volume2 className="h-4 w-4" aria-hidden="true" />
          {speaking ? t.speaking : `${t.listen} (${LANGUAGE_CONFIG[lang].nativeLabel})`}
        </button>
      </div>
      <p className="mb-4 text-sm text-[#a9c3e8]">{t.subtitle}</p>

      <div className="grid gap-3 sm:grid-cols-2">
        {items.map((item) => (
          <article
            key={item.title}
            className="rounded-2xl border border-[#1e3a5f] bg-[#0a1d33] p-4"
          >
            <h3 className="m-0 text-base font-black text-emerald-300">
              {item.title}
            </h3>
            <p className="mb-0 mt-1.5 text-sm leading-relaxed text-[#dbeafe]">
              {item.text}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}

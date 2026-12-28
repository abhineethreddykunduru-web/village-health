"use client";

import { useState } from "react";
import { Salad, Volume2 } from "lucide-react";
import { LANGUAGE_CONFIG } from "@/lib/data";
import { localizeMsg, WELLNESS_ITEMS_BY_LANG } from "@/lib/language-replies";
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
        localizeMsg(
          lang,
          "Demo voice mode: spoken wellness tips unavailable.",
          "డెమో వాయిస్ మోడ్‌లో ఆరోగ్య సూచనల ఆడియో లేదు."
        )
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
    <section className="vh-card p-5 sm:p-6">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="m-0 flex items-center gap-2 text-2xl font-black tracking-[-0.02em] text-[#131F17]">
          <Salad className="h-5 w-5 text-[#165A38]" aria-hidden="true" />
          {t.title}
        </h2>
        <button
          type="button"
          onClick={handleListen}
          disabled={speaking}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[#B4D1BD] bg-[#E6F1E9] px-3.5 py-1.5 text-xs font-extrabold text-[#145032] transition hover:bg-[#D5E9DB] disabled:opacity-60"
        >
          <Volume2 className="h-4 w-4" aria-hidden="true" />
          {speaking
            ? t.speaking
            : `${t.listen} (${LANGUAGE_CONFIG[lang].nativeLabel})`}
        </button>
      </div>
      <p className="mb-4 text-[15px] font-semibold text-[#38463A]">{t.subtitle}</p>

      <div className="grid gap-3 sm:grid-cols-2">
        {items.map((item, idx) => (
          <article
            key={item.title}
            className={`vh-enter-snap vh-stagger-${Math.min(4, idx + 1)} rounded-2xl border border-[#DDD5C4] bg-[#FBF9F4] p-4`}
          >
            <h3 className="m-0 text-lg font-black text-[#165A38]">
              {item.title}
            </h3>
            <p className="mb-0 mt-1.5 text-[15px] font-medium leading-relaxed text-[#1F2E22]">
              {item.text}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}

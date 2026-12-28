"use client";

import { useState } from "react";
import { Bandage, Volume2 } from "lucide-react";
import { LANGUAGE_CONFIG } from "@/lib/data";
import { FIRST_AID_ITEMS_BY_LANG, localizeMsg } from "@/lib/language-replies";
import { UI_TEXT } from "@/lib/ui-i18n";
import type { LanguageName } from "@/lib/types";
import { playBase64Audio, synthesizeSpeech } from "@/lib/voice-client";

interface FirstAidTabProps {
  lang: LanguageName;
  sarvamLive: boolean | null;
  onToast: (message: string) => void;
}

export function FirstAidTab({ lang, sarvamLive, onToast }: FirstAidTabProps) {
  const [speaking, setSpeaking] = useState(false);
  const items = FIRST_AID_ITEMS_BY_LANG[lang];
  const t = UI_TEXT[lang].firstaid;

  async function handleListen() {
    if (!sarvamLive) {
      onToast(
        localizeMsg(
          lang,
          "Demo voice mode: spoken first aid unavailable.",
          "డెమో వాయిస్ మోడ్‌లో ప్రథమ చికిత్స ఆడియో లేదు."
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
        err instanceof Error ? err.message : "Could not play first aid audio."
      );
    } finally {
      setSpeaking(false);
    }
  }

  return (
    <section className="vh-card p-5 sm:p-6">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="m-0 flex items-center gap-2 text-2xl font-black tracking-[-0.02em] text-[#131F17]">
          <Bandage className="h-5 w-5 text-[#1D4E5F]" aria-hidden="true" />
          {t.title}
        </h2>
        <button
          type="button"
          onClick={handleListen}
          disabled={speaking}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[#B2CDD6] bg-[#E6F0F3] px-3.5 py-1.5 text-xs font-extrabold text-[#1D4E5F] transition hover:bg-[#D5E6EC] disabled:opacity-60"
        >
          <Volume2 className="h-4 w-4" aria-hidden="true" />
          {speaking
            ? t.speaking
            : `${t.listen} (${LANGUAGE_CONFIG[lang].nativeLabel})`}
        </button>
      </div>
      <p className="mb-4 text-[15px] font-semibold text-[#38463A]">{t.subtitle}</p>

      <div className="grid gap-3 sm:grid-cols-2">
        {items.map((item, idx) => {
          const isUrgent = idx === items.length - 1;
          return (
            <article
              key={item.title}
              className={`vh-enter-snap vh-stagger-${Math.min(4, idx + 1)} rounded-2xl border p-4 ${
                isUrgent
                  ? "border-[#E9B5B0] bg-[#FDECEC] sm:col-span-2"
                  : "border-[#DDD5C4] bg-[#FBF9F4]"
              }`}
            >
              <h3
                className={`m-0 text-lg font-black ${
                  isUrgent ? "text-[#B42318]" : "text-[#1D4E5F]"
                }`}
              >
                {item.title}
              </h3>
              <p
                className={`mb-0 mt-1.5 text-[15px] font-medium leading-relaxed ${
                  isUrgent ? "text-[#7A1810]" : "text-[#1F2E22]"
                }`}
              >
                {item.text}
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}

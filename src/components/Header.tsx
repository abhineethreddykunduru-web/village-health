"use client";

import { Mic, Radio } from "lucide-react";
import { LANGUAGE_CONFIG, LANGUAGE_LIST } from "@/lib/data";
import { UI_TEXT } from "@/lib/ui-i18n";
import type { LanguageName } from "@/lib/types";

interface HeaderProps {
  lang: LanguageName;
  onLangChange: (lang: LanguageName) => void;
  sarvamLive: boolean | null;
}

export function Header({ lang, onLangChange, sarvamLive }: HeaderProps) {
  const t = UI_TEXT[lang];

  return (
    <header className="sticky top-0 z-30 border-b border-[#DDD5C4] bg-[#F7F3EA] shadow-[0_2px_10px_rgba(19,31,23,0.06)]">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#165A38] text-[#F7F3EA] shadow-sm">
              <Mic className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="m-0 text-2xl font-black leading-tight tracking-[-0.025em] text-[#131F17] sm:text-[28px]">
                Village <span className="text-[#165A38]">Health</span>
              </h1>
              <p className="m-0 text-sm font-semibold text-[#38463A] sm:text-[15px]">
                {t.subtitle}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-end gap-1 sm:hidden">
            <span className="rounded-full border border-[#E0B973] bg-[#FCF0DA] px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide text-[#8A4F07]">
              {t.demoBadgeShort}
            </span>
            <VoiceStatusBadge lang={lang} sarvamLive={sarvamLive} compact />
          </div>
        </div>

        <div className="hidden shrink-0 items-center gap-2 sm:flex">
          <span className="hidden rounded-full border border-[#DDD5C4] bg-white px-3 py-1 text-[10px] font-bold tracking-wide text-[#2F3E32] lg:inline-flex">
            Saaras · 105B · Prism · Bulbul · Mayura
          </span>
          <VoiceStatusBadge lang={lang} sarvamLive={sarvamLive} />
          <span className="rounded-full border border-[#E0B973] bg-[#FCF0DA] px-3 py-1 text-[11px] font-extrabold tracking-wide text-[#8A4F07]">
            {t.demoBadge}
          </span>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 pb-3">
        <div
          className="no-scrollbar flex gap-1.5 overflow-x-auto"
          role="group"
          aria-label="Language selection"
        >
          {LANGUAGE_LIST.map((name) => {
            const meta = LANGUAGE_CONFIG[name];
            const active = name === lang;
            return (
              <button
                key={name}
                type="button"
                onClick={() => onLangChange(name)}
                className={`min-h-11 shrink-0 rounded-full border px-4 py-2 text-[15px] font-extrabold transition active:scale-[0.96] ${
                  active
                    ? "border-[#165A38] bg-[#165A38] text-[#F7F3EA] shadow-sm"
                    : "border-[#D6CEBC] bg-white text-[#1F2E22] hover:border-[#B4D1BD] hover:bg-[#EAF3EC]"
                }`}
              >
                {meta.nativeLabel}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}

function VoiceStatusBadge({
  lang,
  sarvamLive,
  compact = false,
}: {
  lang: LanguageName;
  sarvamLive: boolean | null;
  compact?: boolean;
}) {
  const t = UI_TEXT[lang];

  if (sarvamLive === null) {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full border border-[#D6CEBC] bg-[#F0EBE0] text-[#38463A] ${
          compact ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-[11px]"
        } font-bold`}
      >
        <Radio className="h-3 w-3" aria-hidden="true" />
        {t.checkingVoice}
      </span>
    );
  }
  if (sarvamLive) {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full border border-[#9CC5AA] bg-[#E6F1E9] text-[#145032] ${
          compact ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-[11px]"
        } font-bold`}
      >
        <Radio className="h-3 w-3 text-[#165A38]" aria-hidden="true" />
        {t.sarvamLive}
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-[#B2CDD6] bg-[#E6F0F3] text-[#1D4E5F] ${
        compact ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-[11px]"
      } font-bold`}
    >
      <Radio className="h-3 w-3 text-[#1D4E5F]" aria-hidden="true" />
      {compact ? t.simVoice : t.demoVoice}
    </span>
  );
}

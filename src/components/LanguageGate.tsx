"use client";

import { useState } from "react";
import Link from "next/link";
import { Mic, Radio, Stethoscope, Volume2 } from "lucide-react";
import { LANGUAGE_CONFIG, LANGUAGE_LIST, VILLAGER_VOICE_COPY } from "@/lib/data";
import { speakPhrase } from "@/lib/speak-ui";
import type { LanguageName } from "@/lib/types";

interface LanguageGateProps {
  sarvamLive: boolean | null;
  onSelectLanguage: (lang: LanguageName) => void;
}

export function LanguageGate({
  sarvamLive,
  onSelectLanguage,
}: LanguageGateProps) {
  const [speakingLang, setSpeakingLang] = useState<LanguageName | "all" | null>(
    null
  );

  async function handleChoose(lang: LanguageName) {
    const copy = VILLAGER_VOICE_COPY[lang];
    setSpeakingLang(lang);
    // Speak immediately while transitioning cleanly to the big-mic screen
    void speakPhrase(copy.tapMicPrompt, lang, sarvamLive).finally(() =>
      setSpeakingLang(null)
    );
    onSelectLanguage(lang);
  }

  async function handleSpeakOnly(
    e: React.MouseEvent,
    lang: LanguageName
  ) {
    e.stopPropagation();
    const copy = VILLAGER_VOICE_COPY[lang];
    setSpeakingLang(lang);
    try {
      await speakPhrase(copy.spokenName, lang, sarvamLive);
    } finally {
      setSpeakingLang(null);
    }
  }

  async function handleHearAll() {
    if (speakingLang === "all") return;
    setSpeakingLang("all");
    try {
      for (const lang of LANGUAGE_LIST) {
        await speakPhrase(VILLAGER_VOICE_COPY[lang].spokenName, lang, sarvamLive);
      }
    } finally {
      setSpeakingLang(null);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col justify-between px-4 py-5 sm:px-6 sm:py-8">
      {/* Top minimal bar */}
      <header className="mx-auto flex w-full max-w-2xl items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-emerald-600/20 text-emerald-300 ring-1 ring-emerald-500/40">
            <Mic className="h-6 w-6" aria-hidden="true" />
          </span>
          <span className="text-xl font-black tracking-tight text-white sm:text-2xl">
            Village <span className="text-emerald-400">Health</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`hidden items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold sm:inline-flex ${
              sarvamLive
                ? "border-emerald-500/60 bg-emerald-950/80 text-emerald-200"
                : "border-sky-500/50 bg-sky-950/80 text-sky-200"
            }`}
          >
            <Radio className="h-3 w-3" aria-hidden="true" />
            {sarvamLive ? "Sarvam Live" : sarvamLive === false ? "Demo Voice" : "…"}
          </span>

          <Link
            href="/asha"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-white/15 bg-[#12365e] px-4 py-2 text-xs font-black text-white shadow-sm transition hover:bg-[#194678] active:scale-95"
          >
            <Stethoscope className="h-4 w-4 text-emerald-300" aria-hidden="true" />
            ASHA
          </Link>
        </div>
      </header>

      {/* Center giant 2x2 language buttons */}
      <main className="mx-auto my-6 w-full max-w-2xl">
        <div className="mb-6 flex flex-col items-center text-center">
          <button
            type="button"
            onClick={() => void handleHearAll()}
            aria-label="Hear all language names"
            className={`inline-flex h-16 w-16 items-center justify-center rounded-full border border-emerald-400/50 bg-emerald-600/20 text-emerald-200 transition hover:bg-emerald-600/30 active:scale-95 ${
              speakingLang === "all" ? "animate-pulse ring-4 ring-emerald-500/30" : ""
            }`}
          >
            <Volume2 className="h-8 w-8" aria-hidden="true" />
          </button>
        </div>

        <div
          className="grid grid-cols-2 gap-4 sm:gap-5"
          role="group"
          aria-label="Select your language"
        >
          {LANGUAGE_LIST.map((lang) => {
            const meta = LANGUAGE_CONFIG[lang];
            const copy = VILLAGER_VOICE_COPY[lang];
            const isSpeaking = speakingLang === lang;

            return (
              <div
                key={lang}
                role="button"
                tabIndex={0}
                onClick={() => void handleChoose(lang)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    void handleChoose(lang);
                  }
                }}
                aria-label={`${lang} — ${meta.nativeLabel}`}
                className={`group relative flex min-h-40 cursor-pointer flex-col items-center justify-center rounded-[28px] border-2 bg-gradient-to-br p-5 text-center shadow-[0_18px_40px_rgba(0,0,0,0.35)] transition active:scale-[0.97] sm:min-h-48 ${copy.accentBg} ${copy.accentRing} ${
                  isSpeaking ? "ring-4 ring-white/30" : ""
                }`}
              >
                <button
                  type="button"
                  onClick={(e) => void handleSpeakOnly(e, lang)}
                  aria-label={`Speak ${lang}`}
                  className={`absolute right-3 top-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 ${
                    isSpeaking ? "animate-pulse bg-emerald-500/40" : ""
                  }`}
                >
                  <Volume2 className="h-5 w-5" aria-hidden="true" />
                </button>

                <span className="text-3xl font-black tracking-tight text-white sm:text-5xl">
                  {meta.nativeLabel}
                </span>
                {lang !== "English" && (
                  <span className="mt-2 text-xs font-bold tracking-wider text-white/60">
                    {lang}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Direct 108 icon bar for emergencies without even picking language */}
        <div className="mt-6 flex justify-center">
          <a
            href="tel:108"
            className="inline-flex min-h-14 items-center gap-3 rounded-full bg-red-600 px-8 py-3 text-xl font-black text-white shadow-[0_12px_32px_rgba(220,38,38,0.45)] transition hover:bg-red-500 active:scale-95"
          >
            <span className="text-2xl" aria-hidden="true">
              🚑
            </span>
            108
          </a>
        </div>
      </main>

      <footer className="mx-auto w-full max-w-2xl text-center text-[11px] font-semibold text-[#8fb0d8]/80">
        SYNTHETIC DEMO DATA · 108
      </footer>
    </div>
  );
}

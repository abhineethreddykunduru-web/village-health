"use client";

import Link from "next/link";
import { ArrowLeft, Mic, Radio } from "lucide-react";
import { LANGUAGE_CONFIG, LANGUAGE_LIST } from "@/lib/data";
import type { LanguageName } from "@/lib/types";

interface HeaderProps {
  lang: LanguageName;
  onLangChange: (lang: LanguageName) => void;
  sarvamLive: boolean | null;
}

export function Header({ lang, onLangChange, sarvamLive }: HeaderProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-[#1e3a5f] bg-[#07111f]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-600/20 text-emerald-300 ring-1 ring-emerald-500/40">
              <Mic className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="m-0 text-xl font-black leading-tight tracking-tight sm:text-2xl">
                ASHA <span className="text-emerald-400">Dashboard</span>
              </h1>
              <p className="m-0 text-xs text-[#a9c3e8] sm:text-sm">
                Verification queue, corridor map, register OCR &amp; officer alerts.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-end gap-1 sm:hidden">
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#12365e] px-2.5 py-1 text-[10px] font-extrabold text-white"
            >
              <ArrowLeft className="h-3 w-3" aria-hidden="true" />
              Villager
            </Link>
            <VoiceStatusBadge sarvamLive={sarvamLive} compact />
          </div>
        </div>

        <div className="hidden shrink-0 items-center gap-2 sm:flex">
          <Link
            href="/"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-white/15 bg-[#12365e] px-3 py-1 text-xs font-extrabold text-white transition hover:bg-[#194678]"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
            Villager Voice
          </Link>
          <span className="hidden rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[10px] font-bold tracking-wide text-sky-200 xl:inline-flex">
            Saaras · 105B · Doc AI · Bulbul · Mayura
          </span>
          <VoiceStatusBadge sarvamLive={sarvamLive} />
          <span className="rounded-full border border-amber-500 bg-amber-950 px-3 py-1 text-[11px] font-extrabold tracking-wide text-amber-200">
            SYNTHETIC DEMO DATA
          </span>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 pb-3">
        <div
          className="no-scrollbar flex gap-2 overflow-x-auto"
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
                className={`min-h-10 shrink-0 rounded-full px-4 py-2 text-sm font-bold transition active:scale-[0.98] ${
                  active
                    ? "bg-emerald-600 text-white shadow-sm shadow-emerald-950"
                    : "bg-[#12365e] text-[#dbeafe] hover:bg-[#194678]"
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
  sarvamLive,
  compact = false,
}: {
  sarvamLive: boolean | null;
  compact?: boolean;
}) {
  if (sarvamLive === null) {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full border border-slate-600 bg-slate-900 text-slate-300 ${
          compact ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-[11px]"
        } font-bold`}
      >
        <Radio className="h-3 w-3" aria-hidden="true" />
        Checking voice…
      </span>
    );
  }
  if (sarvamLive) {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full border border-emerald-500/70 bg-emerald-950/80 text-emerald-200 ${
          compact ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-[11px]"
        } font-bold`}
      >
        <Radio className="h-3 w-3 text-emerald-400" aria-hidden="true" />
        Sarvam Live
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-sky-500/60 bg-sky-950/80 text-sky-200 ${
        compact ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-[11px]"
      } font-bold`}
      title="Add SARVAM_API_KEY in .env.local to activate live Sarvam STT, TTS, and Translate"
    >
      <Radio className="h-3 w-3 text-sky-300" aria-hidden="true" />
      {compact ? "Sim Voice" : "Demo Voice Mode"}
    </span>
  );
}

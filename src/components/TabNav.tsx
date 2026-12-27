"use client";

import {
  Bandage,
  ClipboardCheck,
  MapPin,
  Mic,
  PhoneCall,
  Salad,
  Sparkles,
} from "lucide-react";
import { SARVAM_SUITE_TEXT } from "@/lib/sarvam-suite-i18n";
import { UI_TEXT } from "@/lib/ui-i18n";
import type { LanguageName, TabId } from "@/lib/types";

interface TabNavProps {
  lang: LanguageName;
  activeTab: TabId;
  queueCount: number;
  onSelectTab: (tab: TabId) => void;
}

export function TabNav({
  lang,
  activeTab,
  queueCount,
  onSelectTab,
}: TabNavProps) {
  const t = UI_TEXT[lang].tabs;

  const tabs: Array<{
    id: TabId;
    label: string;
    shortLabel: string;
    icon: typeof Mic;
    danger?: boolean;
  }> = [
    { id: "report", label: t.report, shortLabel: t.reportShort, icon: Mic },
    { id: "map", label: t.map, shortLabel: t.mapShort, icon: MapPin },
    {
      id: "asha",
      label: t.asha,
      shortLabel: t.ashaShort,
      icon: ClipboardCheck,
    },
    {
      id: "emergency",
      label: t.emergency,
      shortLabel: "108",
      icon: PhoneCall,
      danger: true,
    },
    {
      id: "wellness",
      label: t.wellness,
      shortLabel: t.wellnessShort,
      icon: Salad,
    },
    {
      id: "firstaid",
      label: t.firstaid,
      shortLabel: t.firstaidShort,
      icon: Bandage,
    },
    {
      id: "sarvam",
      label: SARVAM_SUITE_TEXT[lang].tabLabel,
      shortLabel: SARVAM_SUITE_TEXT[lang].tabShort,
      icon: Sparkles,
    },
  ];

  return (
    <>
      <nav
        className="mb-4 hidden flex-wrap gap-2 md:flex"
        aria-label="Main sections"
      >
        {tabs.map(({ id, label, icon: Icon, danger }) => {
          const active = id === activeTab;
          const base = active
            ? danger
              ? "bg-red-600 text-white"
              : "bg-emerald-600 text-white"
            : danger
              ? "bg-red-950/70 text-red-200 ring-1 ring-red-500/40 hover:bg-red-900/70"
              : "bg-[#12365e] text-[#dbeafe] hover:bg-[#194678]";

          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              className={`relative inline-flex min-h-11 items-center gap-2 rounded-full px-4 py-2 text-sm font-extrabold transition active:scale-[0.98] ${base}`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{label}</span>
              {id === "asha" && queueCount > 0 && (
                <span className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-400 px-1.5 text-[11px] font-black text-slate-950">
                  {queueCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#1e3a5f] bg-[#07111f]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
        aria-label="Mobile navigation"
      >
        <div className="grid grid-cols-7 gap-0.5 px-1 py-1.5">
          {tabs.map(({ id, shortLabel, icon: Icon, danger }) => {
            const active = id === activeTab;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                className={`relative flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-extrabold transition active:scale-95 ${
                  active
                    ? danger
                      ? "bg-red-600/25 text-red-300 ring-1 ring-red-500/50"
                      : "bg-emerald-600/20 text-emerald-300 ring-1 ring-emerald-500/40"
                    : danger
                      ? "text-red-300/90"
                      : "text-[#a9c3e8]"
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="truncate">{shortLabel}</span>
                {id === "asha" && queueCount > 0 && (
                  <span className="absolute right-1.5 top-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-400 px-1 text-[9px] font-black text-slate-950">
                    {queueCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}

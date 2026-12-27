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
        className="mb-4 hidden flex-wrap gap-1.5 md:flex"
        aria-label="Main sections"
      >
        {tabs.map(({ id, label, icon: Icon, danger }) => {
          const active = id === activeTab;
          const base = active
            ? danger
              ? "border-[#B42318] bg-[#B42318] text-white shadow-sm"
              : "border-[#165A38] bg-[#165A38] text-[#F7F3EA] shadow-sm"
            : danger
              ? "border-[#E9B5B0] bg-[#FDECEC] text-[#9A1D14] hover:bg-[#FADADA]"
              : "border-[#D6CEBC] bg-white text-[#1F2E22] hover:border-[#B4D1BD] hover:bg-[#EAF3EC]";

          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              className={`relative inline-flex min-h-11 items-center gap-2 rounded-full border px-4 py-2 text-[15px] font-extrabold transition active:scale-[0.98] ${base}`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{label}</span>
              {id === "asha" && queueCount > 0 && (
                <span
                  className={`ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-black ${
                    active
                      ? "bg-[#FCF0DA] text-[#8A4F07]"
                      : "bg-[#B45309] text-white"
                  }`}
                >
                  {queueCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#DDD5C4] bg-[#F7F3EA]/96 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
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
                className={`relative flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-extrabold transition active:scale-95 ${
                  active
                    ? danger
                      ? "bg-[#FDECEC] text-[#B42318] ring-1 ring-[#E9B5B0]"
                      : "bg-[#E6F1E9] text-[#165A38] ring-1 ring-[#B4D1BD]"
                    : danger
                      ? "text-[#B42318]"
                      : "text-[#38463A]"
                }`}
              >
                <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                <span className="max-w-full truncate">{shortLabel}</span>
                {id === "asha" && queueCount > 0 && (
                  <span className="absolute right-1 top-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#B45309] px-1 text-[9px] font-black text-white">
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

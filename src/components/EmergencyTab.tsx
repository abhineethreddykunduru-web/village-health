"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertOctagon, BellRing, PhoneCall, Volume2 } from "lucide-react";
import { LANGUAGE_CONFIG } from "@/lib/data";
import { EMERGENCY_REPLIES, localizeMsg } from "@/lib/language-replies";
import { UI_TEXT } from "@/lib/ui-i18n";
import type { LanguageName } from "@/lib/types";
import { playBase64Audio, stopActiveAudio, synthesizeSpeech } from "@/lib/voice-client";

interface EmergencyTabProps {
  lang: LanguageName;
  replyLang?: LanguageName | null;
  sarvamLive: boolean | null;
  autoSpeakTrigger?: number;
  autoSpeakText?: string | null;
  onToast: (message: string) => void;
}

export function EmergencyTab({
  lang,
  replyLang = null,
  sarvamLive,
  autoSpeakTrigger = 0,
  autoSpeakText = null,
  onToast,
}: EmergencyTabProps) {
  const [speaking, setSpeaking] = useState(false);
  const lastTriggerRef = useRef(0);
  const activeLang: LanguageName = lang ?? replyLang ?? "English";
  const t = UI_TEXT[activeLang].emergency;

  const speakEmergency = useCallback(
    async (customText?: string | null, overrideLang?: LanguageName | null) => {
      const targetLang: LanguageName = overrideLang ?? activeLang;
      const textToSpeak = customText?.trim() || EMERGENCY_REPLIES[targetLang];

      if (!sarvamLive) {
        onToast(
          localizeMsg(
            targetLang,
            "Demo voice mode: spoken 108 guidance unavailable.",
            "డెమో వాయిస్ మోడ్‌లో 108 ఆడియో లేదు."
          )
        );
        return;
      }
      setSpeaking(true);
      try {
        const targetCode = LANGUAGE_CONFIG[targetLang].code;
        const tts = await synthesizeSpeech(textToSpeak, targetCode);
        await playBase64Audio(tts.audioBase64, tts.mimeType);
      } catch (err) {
        onToast(
          localizeMsg(
            targetLang,
            err instanceof Error
              ? err.message
              : "Could not play 108 voice guidance.",
            "108 ఆడియో ప్లే కాలేదు. మళ్లీ ప్రయత్నించండి."
          )
        );
      } finally {
        setSpeaking(false);
      }
    },
    [activeLang, onToast, sarvamLive]
  );

  useEffect(() => {
    if (autoSpeakTrigger > 0 && autoSpeakTrigger !== lastTriggerRef.current) {
      lastTriggerRef.current = autoSpeakTrigger;
      void speakEmergency(
        activeLang === replyLang ? autoSpeakText : null,
        activeLang
      );
    }
  }, [autoSpeakTrigger, autoSpeakText, replyLang, activeLang, speakEmergency]);

  function handleSpeak() {
    if (speaking) {
      stopActiveAudio();
      setSpeaking(false);
      return;
    }
    void speakEmergency(
      activeLang === replyLang ? autoSpeakText : null,
      activeLang
    );
  }

  return (
    <section className="vh-emergency-card p-5 text-center sm:p-8">
      <div className="mx-auto mb-3 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FDECEC] text-[#B42318] ring-2 ring-[#E9B5B0]">
        <AlertOctagon className="h-9 w-9" aria-hidden="true" />
      </div>
      <h2 className="m-0 text-2xl font-black tracking-[-0.02em] text-[#7A1810] sm:text-3xl">
        {t.title}
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm font-medium text-[#7F2922] sm:text-base">
        {t.subtitle}
      </p>
      <p className="mt-2 text-lg font-black text-[#9A1D14]">
        {EMERGENCY_REPLIES[activeLang]}
      </p>

      <a
        href="tel:108"
        className="mx-auto my-5 flex max-w-md items-center justify-center gap-3 rounded-2xl bg-[#B42318] px-6 py-5 text-3xl font-black text-white shadow-[0_14px_30px_rgba(180,35,24,0.28)] transition hover:bg-[#991B12] active:scale-[0.98]"
      >
        <PhoneCall className="h-8 w-8" aria-hidden="true" />
        {t.call108}
      </a>

      <div className="mx-auto max-w-md rounded-2xl border border-[#ECC2BE] bg-white p-4 text-left text-sm leading-relaxed text-[#3F2A28]">
        <p className="m-0 font-extrabold text-[#9A1D14]">{t.tellAmbulance}</p>
        <ul className="mb-0 mt-1.5 list-disc space-y-1 pl-5">
          {t.tellItems.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="mb-0 mt-3 text-xs text-[#6E5250]">{t.safeDesignNote}</p>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => onToast(t.alertFamilyDemo)}
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#D4973A] bg-[#B45309] px-5 py-2.5 text-sm font-extrabold text-white transition hover:bg-[#92400E] active:scale-95"
        >
          <BellRing className="h-4 w-4" aria-hidden="true" />
          {t.alertFamilyDemo}
        </button>

        <button
          type="button"
          onClick={handleSpeak}
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#D6CEBC] bg-white px-5 py-2.5 text-sm font-extrabold text-[#131F17] transition hover:bg-[#EAF3EC]"
        >
          <Volume2 className="h-4 w-4 text-[#165A38]" aria-hidden="true" />
          {speaking
            ? localizeMsg(activeLang, "Stop", "ఆపండి")
            : `${t.listen} (${LANGUAGE_CONFIG[activeLang].nativeLabel})`}
        </button>
      </div>
    </section>
  );
}

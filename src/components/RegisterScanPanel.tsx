"use client";

import { useRef, useState } from "react";
import { Camera, FileText, Loader2, Sparkles, Upload } from "lucide-react";
import { LANGUAGE_CONFIG, SAMPLE_REGISTER_OCR } from "@/lib/data";
import { localizeMsg } from "@/lib/language-replies";
import { UI_TEXT } from "@/lib/ui-i18n";
import type { LanguageName } from "@/lib/types";
import {
  pollRegisterJob,
  SarvamClientError,
  uploadRegisterPhoto,
} from "@/lib/voice-client";

interface RegisterScanPanelProps {
  lang: LanguageName;
  sarvamLive: boolean | null;
  onExtracted: (text: string, source: "register") => void;
  onToast: (message: string) => void;
}

const MAX_POLL_ATTEMPTS = 14;

export function RegisterScanPanel({
  lang,
  sarvamLive,
  onExtracted,
  onToast,
}: RegisterScanPanelProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [statusLabel, setStatusLabel] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [ocrText, setOcrText] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const t = UI_TEXT[lang].register;

  async function runDemoScan(label: string) {
    setBusy(true);
    setErrorMsg(null);
    setStatusLabel(
      localizeMsg(lang, "Running demo register scan…", "నమూనా రిజిస్టర్ స్కాన్ అవుతోంది…")
    );
    await new Promise((r) => setTimeout(r, 700));
    setOcrText(SAMPLE_REGISTER_OCR);
    setStatusLabel(null);
    setBusy(false);
    onToast(
      localizeMsg(
        lang,
        `${label} Loaded synthetic ASHA register page.`,
        "నమూనా ఆశా రిజిస్టర్ పేజీ లోడ్ అయింది."
      )
    );
    onExtracted(SAMPLE_REGISTER_OCR, "register");
  }

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setErrorMsg(null);
    if (file.size === 0) {
      const msg = localizeMsg(
        lang,
        "Selected file is empty. Choose a clear register photo.",
        "ఎంచుకున్న ఫైల్ ఖాళీగా ఉంది. స్పష్టమైన రిజిస్టర్ ఫోటో ఎంచుకోండి."
      );
      setErrorMsg(msg);
      onToast(msg);
      event.target.value = "";
      return;
    }

    setFileName(file.name);
    if (file.type.startsWith("image/")) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    } else {
      setPreviewUrl(null);
    }
    setOcrText(null);

    if (!sarvamLive) {
      await runDemoScan("Demo mode:");
      event.target.value = "";
      return;
    }

    setBusy(true);
    setStatusLabel(
      localizeMsg(
        lang,
        "Uploading register photo to Sarvam Document AI…",
        "రిజిస్టర్ ఫోటో అప్‌లోడ్ అవుతోంది…"
      )
    );
    try {
      const { job_id } = await uploadRegisterPhoto(
        file,
        LANGUAGE_CONFIG[lang].code
      );

      let resultText = "";
      for (let attempt = 1; attempt <= MAX_POLL_ATTEMPTS; attempt++) {
        setStatusLabel(
          localizeMsg(
            lang,
            `Parsing register page… (check ${attempt}/${MAX_POLL_ATTEMPTS})`,
            `రిజిస్టర్ పేజీ చదువుతోంది… (${attempt}/${MAX_POLL_ATTEMPTS})`
          )
        );
        await new Promise((r) => setTimeout(r, 1800));
        const poll = await pollRegisterJob(job_id);
        if (poll.status === "failed" || poll.status === "rejected") {
          throw new Error(
            poll.error ??
              localizeMsg(
                lang,
                "Document AI could not read this photo.",
                "ఈ ఫోటోను చదవలేకపోయాము."
              )
          );
        }
        if (
          poll.status === "completed" ||
          poll.status === "partially_completed"
        ) {
          resultText = (poll.extractedText ?? "").trim();
          break;
        }
      }

      if (!resultText) {
        throw new Error(
          localizeMsg(
            lang,
            "Register page returned empty text. Try a clearer photo.",
            "రిజిస్టర్ పేజీలో పాఠ్యం కనిపించలేదు. స్పష్టమైన ఫోటో ప్రయత్నించండి."
          )
        );
      }

      setOcrText(resultText);
      setStatusLabel(null);
      onToast(
        localizeMsg(
          lang,
          "Register photo parsed with Sarvam Document AI.",
          "రిజిస్టర్ ఫోటో విజయవంతంగా చదవబడింది."
        )
      );
      onExtracted(resultText, "register");
    } catch (err) {
      setStatusLabel(null);
      if (err instanceof SarvamClientError && err.code === "NOT_CONFIGURED") {
        await runDemoScan("Demo mode:");
      } else {
        const msg =
          err instanceof Error
            ? err.message
            : localizeMsg(
                lang,
                "Could not scan register photo.",
                "రిజిస్టర్ ఫోటోను స్కాన్ చేయలేకపోయాము."
              );
        setErrorMsg(msg);
        onToast(msg);
      }
    } finally {
      event.target.value = "";
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-[#DDD5C4] bg-[#FBF9F4] p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="m-0 flex items-center gap-2 text-lg font-black text-[#131F17]">
            <FileText className="h-4 w-4 text-[#165A38]" aria-hidden="true" />
            {t.title}
          </h3>
          <p className="mb-0 mt-1 text-sm font-semibold leading-relaxed text-[#38463A]">
            {t.subtitle}
          </p>
        </div>
        <span className="rounded-full border border-[#B2CDD6] bg-[#E6F0F3] px-2.5 py-0.5 text-[10px] font-extrabold text-[#1D4E5F]">
          {sarvamLive ? t.liveOcr : t.demoOcr}
        </span>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,application/pdf"
        capture="environment"
        className="hidden"
        onChange={(e) => void handleFileChange(e)}
      />

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#165A38] px-4 py-2.5 text-sm font-extrabold text-[#F7F3EA] transition hover:bg-[#124A2E] active:scale-[0.98] disabled:opacity-60"
        >
          {busy ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Camera className="h-4 w-4" aria-hidden="true" />
          )}
          {t.uploadBtn}
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => void runDemoScan("Sample ready.")}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#D6CEBC] bg-white px-4 py-2.5 text-sm font-extrabold text-[#131F17] transition hover:bg-[#EAF3EC] active:scale-[0.98] disabled:opacity-60"
        >
          <Sparkles className="h-4 w-4 text-[#B45309]" aria-hidden="true" />
          {t.sampleBtn}
        </button>
      </div>

      {statusLabel && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#B2CDD6] bg-[#E6F0F3] px-3 py-2 text-xs font-bold text-[#1D4E5F]">
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          {statusLabel}
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="mt-3 rounded-xl border border-[#E0B3AD] bg-[#FDECEC] px-3 py-2 text-xs font-bold text-[#B3261E]"
        >
          {errorMsg}
        </div>
      )}

      {previewUrl && (
        <div className="mt-3 overflow-hidden rounded-xl border border-[#DDD5C4] bg-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt="Uploaded register page preview"
            className="max-h-48 w-full object-contain"
          />
          {fileName && (
            <div className="flex items-center gap-1.5 border-t border-[#DDD5C4] px-3 py-1.5 text-[11px] text-[#38463A]">
              <Upload className="h-3 w-3" aria-hidden="true" />
              {fileName}
            </div>
          )}
        </div>
      )}

      {ocrText && (
        <div className="mt-3 rounded-xl border border-[#B4D1BD] bg-[#E6F1E9] p-3">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#165A38]">
            {t.extractedTitle}
          </div>
          <pre className="mb-0 mt-1 whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#131F17]">
            {ocrText}
          </pre>
        </div>
      )}
    </div>
  );
}

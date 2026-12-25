"use client";

import { useRef, useState } from "react";
import { Camera, FileText, Loader2, Sparkles, Upload } from "lucide-react";
import { LANGUAGE_CONFIG, SAMPLE_REGISTER_OCR } from "@/lib/data";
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
  const [ocrText, setOcrText] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function runDemoScan(label: string) {
    setBusy(true);
    setStatusLabel("Running demo register scan…");
    await new Promise((r) => setTimeout(r, 700));
    setOcrText(SAMPLE_REGISTER_OCR);
    setStatusLabel(null);
    setBusy(false);
    onToast(`${label} Loaded synthetic ASHA register page.`);
    onExtracted(SAMPLE_REGISTER_OCR, "register");
  }

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    if (file.type.startsWith("image/")) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    } else {
      setPreviewUrl(null);
    }
    setOcrText(null);

    if (!sarvamLive) {
      await runDemoScan(
        "Demo mode (add SARVAM_API_KEY in .env.local for live Document AI)."
      );
      return;
    }

    setBusy(true);
    setStatusLabel("Uploading register photo to Sarvam Document AI…");
    try {
      const { job_id } = await uploadRegisterPhoto(
        file,
        LANGUAGE_CONFIG[lang].code
      );

      let resultText = "";
      for (let attempt = 1; attempt <= MAX_POLL_ATTEMPTS; attempt++) {
        setStatusLabel(
          `Parsing register page… (check ${attempt}/${MAX_POLL_ATTEMPTS})`
        );
        await new Promise((r) => setTimeout(r, 1800));
        const poll = await pollRegisterJob(job_id);
        if (poll.status === "failed" || poll.status === "rejected") {
          throw new Error(poll.error ?? "Document AI could not read this photo.");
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
          "Register page is still processing or returned empty text. Try a clearer photo."
        );
      }

      setOcrText(resultText);
      setStatusLabel(null);
      onToast("Register photo parsed with Sarvam Document AI.");
      onExtracted(resultText, "register");
    } catch (err) {
      setStatusLabel(null);
      if (err instanceof SarvamClientError && err.code === "NOT_CONFIGURED") {
        await runDemoScan("Demo mode:");
      } else {
        onToast(
          err instanceof Error
            ? err.message
            : "Could not scan register photo."
        );
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-[#07182c]/80 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="m-0 flex items-center gap-2 text-base font-black text-[#eef6ff]">
            <FileText className="h-4 w-4 text-sky-300" aria-hidden="true" />
            Document AI · Register Photo
          </h3>
          <p className="mb-0 mt-1 text-xs leading-relaxed text-[#a9c3e8]">
            Snap an ASHA / sub-centre register page or upload a PDF. Sarvam{" "}
            <code className="rounded bg-white/10 px-1 text-[11px]">
              /doc-ai/v1
            </code>{" "}
            reads the rows and passes them to Sarvam 105B to pre-fill the alert.
          </p>
        </div>
        <span className="rounded-full border border-sky-400/35 bg-sky-950/60 px-2.5 py-0.5 text-[10px] font-extrabold text-sky-200">
          {sarvamLive ? "LIVE OCR" : "DEMO OCR"}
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
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-sky-600 px-4 py-3 text-sm font-extrabold text-white transition hover:bg-sky-500 active:scale-[0.98] disabled:opacity-60"
        >
          {busy ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Camera className="h-4 w-4" aria-hidden="true" />
          )}
          Snap / Upload Register
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => void runDemoScan("Sample ready.")}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-white/15 bg-[#12365e] px-4 py-3 text-sm font-extrabold text-[#dbeafe] transition hover:bg-[#194678] active:scale-[0.98] disabled:opacity-60"
        >
          <Sparkles className="h-4 w-4 text-amber-300" aria-hidden="true" />
          Try Sample Register
        </button>
      </div>

      {statusLabel && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-sky-500/40 bg-sky-950/50 px-3 py-2 text-xs font-bold text-sky-100">
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          {statusLabel}
        </div>
      )}

      {previewUrl && (
        <div className="mt-3 overflow-hidden rounded-xl border border-white/10 bg-black/30">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt="Uploaded register page preview"
            className="max-h-48 w-full object-contain"
          />
          {fileName && (
            <div className="flex items-center gap-1.5 border-t border-white/10 px-3 py-1.5 text-[11px] text-[#a9c3e8]">
              <Upload className="h-3 w-3" aria-hidden="true" />
              {fileName}
            </div>
          )}
        </div>
      )}

      {ocrText && (
        <div className="mt-3 rounded-xl border border-emerald-500/35 bg-emerald-950/35 p-3">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
            Extracted register text
          </div>
          <pre className="mb-0 mt-1 whitespace-pre-wrap font-sans text-xs leading-relaxed text-emerald-50">
            {ocrText}
          </pre>
        </div>
      )}
    </div>
  );
}

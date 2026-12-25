"use client";

import { useState } from "react";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  PhoneIncoming,
  PhoneOff,
  Radio,
  ShieldAlert,
} from "lucide-react";
import { SAMPLE_PHONE_CALL_SCRIPT, SAMPLE_PHONE_TRANSCRIPT } from "@/lib/data";

interface VoiceAgentPanelProps {
  onUseCallReport: (transcript: string) => void;
}

const PIPELINE_STEPS = [
  { label: "Feature Phone", sub: "No smartphone needed" },
  { label: "Samvaad Inbound", sub: "Sarvam Voice Agent" },
  { label: "Saaras STT", sub: "22 Indic languages" },
  { label: "Sarvam 105B", sub: "Structured extraction" },
  { label: "ASHA Queue", sub: "Human verifies" },
];

export function VoiceAgentPanel({ onUseCallReport }: VoiceAgentPanelProps) {
  const [simActive, setSimActive] = useState(false);

  return (
    <div className="rounded-2xl border border-violet-400/30 bg-[linear-gradient(150deg,rgba(46,16,101,0.45),rgba(7,24,44,0.92))] p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="m-0 flex items-center gap-2 text-base font-black text-white">
            <PhoneIncoming
              className="h-4 w-4 text-violet-300"
              aria-hidden="true"
            />
            Voice Agents · Phone Report Line
          </h3>
          <p className="mb-0 mt-1 text-xs leading-relaxed text-violet-100/80">
            Placeholder integration for <strong>Sarvam Voice Agents (Samvaad)</strong>{" "}
            so villagers with basic keypad phones can dial in and report symptoms
            by voice in their own language.
          </p>
        </div>
        <span className="rounded-full border border-violet-400/50 bg-violet-950/80 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide text-violet-200">
          PLACEHOLDER · SAMVAAD
        </span>
      </div>

      {/* Inbound number placeholder */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/25 px-3.5 py-3">
        <div>
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-violet-300">
            Inbound Toll-Free Number (Configure in Samvaad)
          </div>
          <div className="mt-0.5 font-mono text-lg font-black tracking-wide text-white">
            +91 1800-XXX-XXXX
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-950/60 px-3 py-1 text-[11px] font-bold text-amber-200">
          <Radio className="h-3 w-3" aria-hidden="true" />
          Not connected yet
        </span>
      </div>

      {/* Pipeline flow */}
      <div className="no-scrollbar mt-3 flex items-center gap-1.5 overflow-x-auto pb-1">
        {PIPELINE_STEPS.map((step, idx) => (
          <div key={step.label} className="flex shrink-0 items-center gap-1.5">
            <div className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-center">
              <div className="text-[11px] font-extrabold text-white">
                {step.label}
              </div>
              <div className="text-[10px] text-[#a9c3e8]">{step.sub}</div>
            </div>
            {idx < PIPELINE_STEPS.length - 1 && (
              <ArrowRight
                className="h-3.5 w-3.5 shrink-0 text-violet-300/70"
                aria-hidden="true"
              />
            )}
          </div>
        ))}
      </div>

      {/* Simulated call preview */}
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSimActive((v) => !v)}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-violet-600 px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-violet-500 active:scale-[0.98]"
        >
          {simActive ? (
            <>
              <PhoneOff className="h-4 w-4" aria-hidden="true" />
              Hide Call Preview
            </>
          ) : (
            <>
              <Bot className="h-4 w-4" aria-hidden="true" />
              Preview Sample Call
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => onUseCallReport(SAMPLE_PHONE_TRANSCRIPT)}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-emerald-400/40 bg-emerald-950/50 px-4 py-2.5 text-sm font-extrabold text-emerald-200 transition hover:bg-emerald-900/50 active:scale-[0.98]"
        >
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          Load Call into Alert Form
        </button>
      </div>

      {simActive && (
        <div className="mt-3 space-y-2 rounded-2xl border border-white/10 bg-[#050f1d] p-3">
          {SAMPLE_PHONE_CALL_SCRIPT.map((turn, i) => (
            <div
              key={i}
              className={`rounded-xl px-3 py-2 text-xs leading-relaxed ${
                turn.role === "agent"
                  ? "border border-violet-500/30 bg-violet-950/40 text-violet-100"
                  : "border border-emerald-500/30 bg-emerald-950/35 text-emerald-100"
              }`}
            >
              <span className="mr-1.5 text-[10px] font-black uppercase tracking-wider opacity-80">
                {turn.role === "agent" ? "Samvaad Agent" : "Villager Caller"}:
              </span>
              {turn.text}
            </div>
          ))}
        </div>
      )}

      <div className="mt-3 flex items-start gap-2 rounded-xl border border-white/10 bg-black/20 p-2.5 text-[11px] leading-relaxed text-[#a9c3e8]">
        <ShieldAlert
          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300"
          aria-hidden="true"
        />
        <span>
          <strong>Connect live later:</strong> Provision an inbound number in
          Sarvam Samvaad, attach a POST tool webhook, and configure your org /
          workspace / app IDs on the server. Safety rules stay identical: no
          medicine name, no dose, no cure promise; chest pain / breathing
          trouble triggers 108 guidance immediately.
        </span>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import {
  Bot,
  Cpu,
  Download,
  Film,
  Loader2,
  Play,
  RefreshCw,
  Scale,
  Sparkles,
  Volume2,
} from "lucide-react";
import { LANGUAGE_CONFIG, LANGUAGE_LIST } from "@/lib/data";
import {
  createDubbingJob,
  fetchCoworkAgents,
  fetchTokenFactoryModels,
  generateStudioVoiceover,
  runPrismDecision,
  runTokenFactoryBrief,
  triggerDownloadBase64Wav,
  type PrismResponse,
  type StudioVoiceoverResponse,
  type TokenFactoryChatResponse,
  type TokenFactoryModelItem,
} from "@/lib/sarvam-suite-client";
import { SARVAM_SUITE_TEXT } from "@/lib/sarvam-suite-i18n";
import type { HealthReport, LanguageName } from "@/lib/types";
import { playBase64Audio, primeMobileAudio } from "@/lib/voice-client";

interface SarvamSuiteTabProps {
  lang: LanguageName;
  reports: HealthReport[];
  onToast: (message: string) => void;
}

type SuiteSection = "tokenFactory" | "prism" | "studio" | "cowork";

function formatContext(tokens: number | null): string {
  if (!tokens) return "—";
  if (tokens >= 1_000_000) return `${Math.round(tokens / 100_000) / 10}M`;
  return `${Math.round(tokens / 1000)}K`;
}

export function SarvamSuiteTab({
  lang,
  reports,
  onToast,
}: SarvamSuiteTabProps) {
  const s = SARVAM_SUITE_TEXT[lang];
  const [section, setSection] = useState<SuiteSection>("tokenFactory");

  // Token Factory state
  const [tfModels, setTfModels] = useState<TokenFactoryModelItem[]>([]);
  const [tfCatalogSource, setTfCatalogSource] = useState<string | null>(null);
  const [tfLoadingModels, setTfLoadingModels] = useState(true);
  const [tfModelsError, setTfModelsError] = useState<string | null>(null);
  const [tfModelId, setTfModelId] = useState("sarvam-105b");
  const [tfPrompt, setTfPrompt] = useState("");
  const [tfBusy, setTfBusy] = useState(false);
  const [tfError, setTfError] = useState<string | null>(null);
  const [tfResult, setTfResult] = useState<TokenFactoryChatResponse | null>(
    null
  );

  // Prism state
  const [prismInput, setPrismInput] = useState("");
  const [prismBusy, setPrismBusy] = useState(false);
  const [prismError, setPrismError] = useState<string | null>(null);
  const [prismResult, setPrismResult] = useState<PrismResponse | null>(null);

  // Content Studio state
  const [studioScriptState, setStudioScriptState] = useState<{
    lang: LanguageName;
    value: string;
  }>({ lang, value: s.defaultBroadcastScript });
  const studioScript =
    studioScriptState.lang === lang
      ? studioScriptState.value
      : s.defaultBroadcastScript;
  const [studioSpeaker, setStudioSpeaker] = useState("shubh_enhi_ads");
  const [studioPace, setStudioPace] = useState(1.0);
  const [studioBusy, setStudioBusy] = useState(false);
  const [studioError, setStudioError] = useState<string | null>(null);
  const [studioAudio, setStudioAudio] =
    useState<StudioVoiceoverResponse | null>(null);
  const [dubJobName, setDubJobName] = useState("village-health-awareness");
  const [dubSrcLang, setDubSrcLang] = useState("en-IN");
  const [dubTargets, setDubTargets] = useState<string[]>([
    LANGUAGE_CONFIG[lang].code,
  ]);
  const [dubBusy, setDubBusy] = useState(false);
  const [dubError, setDubError] = useState<string | null>(null);
  const [dubResult, setDubResult] = useState<Record<string, unknown> | null>(
    null
  );

  // Cowork state
  const [cwBusy, setCwBusy] = useState(false);
  const [cwError, setCwError] = useState<string | null>(null);
  const [cwEndpoint, setCwEndpoint] = useState<string | null>(null);
  const [cwAgentsData, setCwAgentsData] = useState<unknown>(null);

  async function loadModels() {
    setTfLoadingModels(true);
    setTfModelsError(null);
    try {
      const catalog = await fetchTokenFactoryModels();
      setTfModels(catalog.models);
      setTfCatalogSource(catalog.source);
      if (
        catalog.models.length > 0 &&
        !catalog.models.some((m) => m.id === tfModelId)
      ) {
        const preferred =
          catalog.models.find((m) => m.id === "sarvam-105b") ??
          catalog.models[0];
        setTfModelId(preferred.id);
      }
    } catch (err) {
      setTfModelsError(
        err instanceof Error ? err.message : "Failed to load models."
      );
    } finally {
      setTfLoadingModels(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    fetchTokenFactoryModels()
      .then((catalog) => {
        if (cancelled) return;
        setTfModels(catalog.models);
        setTfCatalogSource(catalog.source);
        setTfModelId((prev) => {
          if (
            catalog.models.length > 0 &&
            !catalog.models.some((m) => m.id === prev)
          ) {
            const preferred =
              catalog.models.find((m) => m.id === "sarvam-105b") ??
              catalog.models[0];
            return preferred.id;
          }
          return prev;
        });
      })
      .catch((err) => {
        if (cancelled) return;
        setTfModelsError(
          err instanceof Error ? err.message : "Failed to load models."
        );
      })
      .finally(() => {
        if (!cancelled) setTfLoadingModels(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function buildReportPrompt(): string {
    const active = reports.filter((r) => r.status !== "Closed false");
    if (active.length === 0) {
      return "Summarize current baseline village health readiness.";
    }
    const lines = active
      .slice(-8)
      .map(
        (r) =>
          `- ${r.village}: ${r.symptom}, ${r.people} people, ${r.houses} houses, tier ${r.tier}, context: ${r.context}`
      )
      .join("\n");
    return `Prepare a concise ASHA verification signal brief from these active Village Health reports:\n${lines}`;
  }

  function fillFromReports() {
    setTfError(null);
    setTfPrompt(buildReportPrompt());
  }

  async function handleRunTokenFactory() {
    const prompt = tfPrompt.trim() || buildReportPrompt();
    if (!tfPrompt.trim()) {
      setTfPrompt(prompt);
    }
    setTfBusy(true);
    setTfError(null);
    setTfResult(null);
    try {
      const res = await runTokenFactoryBrief(tfModelId, prompt, lang);
      setTfResult(res);
    } catch (err) {
      setTfError(
        err instanceof Error ? err.message : "Token Factory request failed."
      );
    } finally {
      setTfBusy(false);
    }
  }

  async function handleRunPrism() {
    const state = prismInput.trim();
    if (!state) {
      setPrismError("Enter a report or message first.");
      return;
    }
    setPrismBusy(true);
    setPrismError(null);
    setPrismResult(null);
    try {
      const res = await runPrismDecision(state);
      setPrismResult(res);
    } catch (err) {
      setPrismError(err instanceof Error ? err.message : "Prism call failed.");
    } finally {
      setPrismBusy(false);
    }
  }

  async function handleGenerateVoiceover() {
    primeMobileAudio();
    const text = studioScript.trim();
    if (!text) return;
    setStudioBusy(true);
    setStudioError(null);
    setStudioAudio(null);
    try {
      const res = await generateStudioVoiceover(
        text,
        LANGUAGE_CONFIG[lang].code,
        studioSpeaker.trim() || "shubh_enhi_ads",
        studioPace
      );
      setStudioAudio(res);
      await playBase64Audio(res.audioBase64, res.mimeType);
    } catch (err) {
      setStudioError(
        err instanceof Error ? err.message : "Voiceover generation failed."
      );
    } finally {
      setStudioBusy(false);
    }
  }

  function toggleDubTarget(code: string) {
    setDubTargets((prev) =>
      prev.includes(code)
        ? prev.length > 1
          ? prev.filter((c) => c !== code)
          : prev
        : [...prev, code]
    );
  }

  async function handleCreateDubJob() {
    setDubBusy(true);
    setDubError(null);
    setDubResult(null);
    try {
      const res = await createDubbingJob(
        dubJobName.trim() || "village-health-awareness",
        dubSrcLang,
        dubTargets,
        1
      );
      setDubResult(res.job);
      onToast("Real Sarvam Dubbing job created.");
    } catch (err) {
      setDubError(
        err instanceof Error ? err.message : "Could not create dubbing job."
      );
    } finally {
      setDubBusy(false);
    }
  }

  async function handleLoadCoworkAgents() {
    setCwBusy(true);
    setCwError(null);
    setCwAgentsData(null);
    try {
      const res = await fetchCoworkAgents();
      setCwEndpoint(res.endpoint);
      setCwAgentsData(res.data);
    } catch (err) {
      setCwError(
        err instanceof Error ? err.message : "Could not reach Cowork agents."
      );
    } finally {
      setCwBusy(false);
    }
  }

  const emergencyProb =
    typeof prismResult?.answers?.emergency_risk?.noul === "number"
      ? prismResult.answers.emergency_risk.noul
      : null;
  const routeProbs = prismResult?.answers?.triage_route?.probabilities ?? null;
  const topRoute = prismResult?.answers?.triage_route?.choice ?? null;
  const severityScore =
    typeof prismResult?.answers?.severity_scale?.score === "number"
      ? prismResult.answers.severity_scale.score
      : null;

  const coworkList = (() => {
    if (!cwAgentsData) return [];
    if (Array.isArray(cwAgentsData)) return cwAgentsData;
    const obj = cwAgentsData as Record<string, unknown>;
    if (Array.isArray(obj.agents)) return obj.agents;
    if (Array.isArray(obj.data)) return obj.data;
    return [];
  })();

  return (
    <section className="vh-card p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="m-0 flex items-center gap-2 text-2xl font-black tracking-[-0.02em] text-[#131F17]">
            <Sparkles className="h-5 w-5 text-[#165A38]" aria-hidden="true" />
            {s.heading}
          </h2>
          <p className="m-0 mt-1 text-sm font-semibold leading-relaxed text-[#38463A]">
            {s.subtitle}
          </p>
        </div>
        <span className="rounded-full border border-[#B4D1BD] bg-[#E6F1E9] px-3 py-1 text-[10px] font-black tracking-wide text-[#145032]">
          {s.liveOnlyBadge}
        </span>
      </div>

      {/* Sub-section switcher */}
      <div
        className="mb-4 grid grid-cols-2 gap-1.5 rounded-2xl border border-[#DDD5C4] bg-[#F0EBE0] p-1 sm:grid-cols-4"
        role="tablist"
        aria-label="Sarvam AI Platform Features"
      >
        {(
          [
            { id: "tokenFactory", label: s.sections.tokenFactory, icon: Cpu },
            { id: "prism", label: s.sections.prism, icon: Scale },
            { id: "studio", label: s.sections.studio, icon: Film },
            { id: "cowork", label: s.sections.cowork, icon: Bot },
          ] as const
        ).map(({ id, label, icon: Icon }) => {
          const active = section === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setSection(id);
                setTfError(null);
                setPrismError(null);
                setStudioError(null);
                setDubError(null);
                setCwError(null);
              }}
              className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-extrabold transition ${
                active
                  ? "bg-[#165A38] text-[#F7F3EA] shadow-sm"
                  : "text-[#2F3E32] hover:bg-white/70 hover:text-[#131F17]"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. Token Factory */}
      {section === "tokenFactory" && (
        <div className="vh-enter-snap space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="m-0 text-base font-black text-[#131F17]">
                {s.tf.title}
              </h3>
              <p className="m-0 mt-0.5 text-xs text-[#38463A]">{s.tf.desc}</p>
            </div>
            <button
              type="button"
              onClick={() => void loadModels()}
              disabled={tfLoadingModels}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[#D6CEBC] bg-white px-3 py-1.5 text-xs font-bold text-[#131F17] transition hover:bg-[#EAF3EC] disabled:opacity-60"
            >
              {tfLoadingModels ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {tfLoadingModels ? s.tf.loading : s.tf.loadCatalog}
            </button>
          </div>

          {tfModelsError && (
            <div className="rounded-xl border border-[#E9B5B0] bg-[#FDECEC] px-3.5 py-2.5 text-xs font-semibold text-[#9A1D14]">
              {tfModelsError}
            </div>
          )}

          {tfModels.length > 0 && (
            <div className="rounded-2xl border border-[#DDD5C4] bg-[#FBF9F4] p-3">
              <div className="mb-2 text-[11px] font-bold text-[#165A38]">
                {tfModels.length} {s.tf.catalogCount}
                {tfCatalogSource ? ` · ${tfCatalogSource}` : ""}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {tfModels.slice(0, 12).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setTfModelId(m.id)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                      tfModelId === m.id
                        ? "border-[#165A38] bg-[#165A38] text-white"
                        : "border-[#D6CEBC] bg-white text-[#1F2E22] hover:border-[#B4D1BD] hover:bg-[#EAF3EC]"
                    }`}
                  >
                    {m.id} · {formatContext(m.context_length)}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-[0.9fr_1.1fr]">
            <div>
              <label
                htmlFor="tf-model"
                className="text-xs font-extrabold uppercase tracking-wider text-[#38463A]"
              >
                {s.tf.modelLabel}
              </label>
              <input
                id="tf-model"
                value={tfModelId}
                onChange={(e) => setTfModelId(e.target.value)}
                className="vh-input mt-1"
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={fillFromReports}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[#D6CEBC] bg-white px-4 py-2 text-xs font-extrabold text-[#131F17] transition hover:bg-[#EAF3EC]"
              >
                <Play className="h-3.5 w-3.5 text-[#165A38]" aria-hidden="true" />
                {s.tf.fillReports}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="tf-prompt"
              className="text-xs font-extrabold uppercase tracking-wider text-[#38463A]"
            >
              {s.tf.promptLabel}
            </label>
            <textarea
              id="tf-prompt"
              rows={3}
              value={tfPrompt}
              onChange={(e) => setTfPrompt(e.target.value)}
              placeholder="Summarize active Village Health signals safely..."
              className="vh-input mt-1 resize-y"
            />
          </div>

          <button
            type="button"
            onClick={() => void handleRunTokenFactory()}
            disabled={tfBusy}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-[#165A38] px-5 py-3 text-sm font-black text-white transition hover:bg-[#124A2E] disabled:opacity-60 sm:w-auto"
          >
            {tfBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Cpu className="h-4 w-4" aria-hidden="true" />
            )}
            {tfBusy ? s.tf.running : s.tf.runBtn}
          </button>

          {tfError && (
            <div className="rounded-xl border border-[#E9B5B0] bg-[#FDECEC] px-3.5 py-2.5 text-xs font-semibold text-[#9A1D14]">
              {tfError}
            </div>
          )}

          {tfResult && (
            <div className="rounded-2xl border border-[#B4D1BD] bg-[#E6F1E9] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold text-[#165A38]">
                <span>
                  {s.tf.outputTitle} · {tfResult.model}
                </span>
                {tfResult.usage?.total_tokens != null && (
                  <span>
                    {s.tf.tokensLabel}: {tfResult.usage.total_tokens}
                  </span>
                )}
              </div>
              <p className="mb-0 mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#131F17]">
                {tfResult.content}
              </p>
            </div>
          )}
        </div>
      )}

      {/* 2. Prism Decisions API */}
      {section === "prism" && (
        <div className="vh-enter-snap space-y-4">
          <div>
            <h3 className="m-0 text-base font-black text-[#131F17]">
              {s.prism.title}
            </h3>
            <p className="m-0 mt-0.5 text-xs text-[#38463A]">{s.prism.desc}</p>
          </div>

          <div>
            <label
              htmlFor="prism-state"
              className="text-xs font-extrabold uppercase tracking-wider text-[#38463A]"
            >
              {s.prism.inputLabel}
            </label>
            <textarea
              id="prism-state"
              rows={3}
              value={prismInput}
              onChange={(e) => {
                setPrismInput(e.target.value);
                setPrismError(null);
              }}
              placeholder={s.prism.placeholder}
              className="vh-input mt-1 resize-y"
            />
          </div>

          <button
            type="button"
            onClick={() => void handleRunPrism()}
            disabled={prismBusy}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-[#165A38] px-5 py-3 text-sm font-black text-white transition hover:bg-[#124A2E] disabled:opacity-60 sm:w-auto"
          >
            {prismBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Scale className="h-4 w-4" aria-hidden="true" />
            )}
            {prismBusy ? s.prism.running : s.prism.runBtn}
          </button>

          {prismError && (
            <div className="rounded-xl border border-[#E9B5B0] bg-[#FDECEC] px-3.5 py-2.5 text-xs font-semibold text-[#9A1D14]">
              {prismError}
            </div>
          )}

          {prismResult && (
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#DDD5C4] bg-[#FBF9F4] p-4">
                <div className="text-[11px] font-extrabold uppercase text-[#38463A]">
                  {s.prism.emergencyRisk}
                </div>
                <div className="mt-1 text-3xl font-black tabular-nums text-[#131F17]">
                  {emergencyProb !== null
                    ? `${Math.round(emergencyProb * 100)}%`
                    : "—"}
                </div>
                <div className="mt-1 text-[11px] font-semibold text-[#1D4E5F]">
                  {prismResult.model}
                </div>
              </div>

              <div className="rounded-2xl border border-[#DDD5C4] bg-[#FBF9F4] p-4">
                <div className="text-[11px] font-extrabold uppercase text-[#38463A]">
                  {s.prism.triageRoute}
                </div>
                <div className="mt-1 text-xl font-black uppercase text-[#165A38]">
                  {topRoute ?? "—"}
                </div>
                {routeProbs && (
                  <div className="mt-2 space-y-1">
                    {Object.entries(routeProbs).map(([k, v]) => (
                      <div key={k} className="text-[11px]">
                        <div className="flex justify-between text-[#1F2E22]">
                          <span>{k}</span>
                          <span>{Math.round(v * 100)}%</span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-[#E5DEC9]">
                          <div
                            className="h-full bg-[#165A38]"
                            style={{
                              width: `${Math.min(100, Math.round(v * 100))}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-[#DDD5C4] bg-[#FBF9F4] p-4">
                <div className="text-[11px] font-extrabold uppercase text-[#38463A]">
                  {s.prism.severityScale}
                </div>
                <div className="mt-1 text-3xl font-black tabular-nums text-[#B45309]">
                  {severityScore !== null
                    ? `${severityScore.toFixed(2)} / 4`
                    : "—"}
                </div>
                <div className="mt-1 text-[11px] text-[#38463A]">
                  routine → critical
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. Content Studio */}
      {section === "studio" && (
        <div className="vh-enter-snap space-y-5">
          <div className="space-y-3 rounded-2xl border border-[#DDD5C4] bg-[#FBF9F4] p-4">
            <div>
              <h3 className="m-0 text-base font-black text-[#131F17]">
                {s.studio.title}
              </h3>
              <p className="m-0 mt-0.5 text-xs text-[#38463A]">
                {s.studio.desc}
              </p>
            </div>

            <div>
              <label
                htmlFor="studio-script"
                className="text-xs font-extrabold uppercase tracking-wider text-[#38463A]"
              >
                {s.studio.scriptLabel}
              </label>
              <textarea
                id="studio-script"
                rows={3}
                value={studioScript}
                onChange={(e) =>
                  setStudioScriptState({ lang, value: e.target.value })
                }
                className="vh-input mt-1 resize-y"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="studio-speaker"
                  className="text-xs font-extrabold uppercase tracking-wider text-[#38463A]"
                >
                  {s.studio.speakerLabel}
                </label>
                <input
                  id="studio-speaker"
                  value={studioSpeaker}
                  onChange={(e) => setStudioSpeaker(e.target.value)}
                  className="vh-input mt-1"
                />
              </div>
              <div>
                <label
                  htmlFor="studio-pace"
                  className="text-xs font-extrabold uppercase tracking-wider text-[#38463A]"
                >
                  {s.studio.paceLabel}: {studioPace.toFixed(1)}x
                </label>
                <input
                  id="studio-pace"
                  type="range"
                  min={0.7}
                  max={1.4}
                  step={0.1}
                  value={studioPace}
                  onChange={(e) => setStudioPace(Number(e.target.value))}
                  className="mt-3 w-full accent-[#165A38]"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleGenerateVoiceover()}
                disabled={studioBusy}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#165A38] px-4 py-2 text-xs font-black text-white transition hover:bg-[#124A2E] disabled:opacity-60"
              >
                {studioBusy ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                )}
                {studioBusy ? s.studio.generating : s.studio.generateBtn}
              </button>

              {studioAudio && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      void playBase64Audio(
                        studioAudio.audioBase64,
                        studioAudio.mimeType
                      )
                    }
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[#D6CEBC] bg-white px-4 py-2 text-xs font-extrabold text-[#131F17] hover:bg-[#EAF3EC]"
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    {s.studio.playBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      triggerDownloadBase64Wav(
                        studioAudio.audioBase64,
                        `village-health-${studioAudio.language_code}.wav`
                      )
                    }
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#1D4E5F] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#163D4B]"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    {s.studio.downloadWav}
                  </button>
                </>
              )}
            </div>

            {studioError && (
              <div className="rounded-xl border border-[#E9B5B0] bg-[#FDECEC] px-3.5 py-2.5 text-xs font-semibold text-[#9A1D14]">
                {studioError}
              </div>
            )}
          </div>

          <div className="space-y-3 rounded-2xl border border-[#DDD5C4] bg-[#FBF9F4] p-4">
            <div>
              <h4 className="m-0 text-sm font-black text-[#131F17]">
                {s.studio.dubbingTitle}
              </h4>
              <p className="m-0 mt-0.5 text-xs text-[#38463A]">
                {s.studio.dubbingDesc}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="dub-name"
                  className="text-xs font-extrabold uppercase tracking-wider text-[#38463A]"
                >
                  {s.studio.jobNameLabel}
                </label>
                <input
                  id="dub-name"
                  value={dubJobName}
                  onChange={(e) => setDubJobName(e.target.value)}
                  className="vh-input mt-1"
                />
              </div>
              <div>
                <label
                  htmlFor="dub-src"
                  className="text-xs font-extrabold uppercase tracking-wider text-[#38463A]"
                >
                  {s.studio.srcLangLabel}
                </label>
                <select
                  id="dub-src"
                  value={dubSrcLang}
                  onChange={(e) => setDubSrcLang(e.target.value)}
                  className="vh-input mt-1"
                >
                  <option value="auto">auto</option>
                  {LANGUAGE_LIST.map((name) => (
                    <option key={name} value={LANGUAGE_CONFIG[name].code}>
                      {LANGUAGE_CONFIG[name].nativeLabel} ({LANGUAGE_CONFIG[name].code})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {LANGUAGE_LIST.map((name) => {
                const code = LANGUAGE_CONFIG[name].code;
                const active = dubTargets.includes(code);
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => toggleDubTarget(code)}
                    className={`rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                      active
                        ? "border-[#1D4E5F] bg-[#1D4E5F] text-white"
                        : "border-[#D6CEBC] bg-white text-[#2F3E32]"
                    }`}
                  >
                    {LANGUAGE_CONFIG[name].nativeLabel}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => void handleCreateDubJob()}
              disabled={dubBusy}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#1D4E5F] px-4 py-2 text-xs font-black text-white transition hover:bg-[#163D4B] disabled:opacity-60"
            >
              {dubBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Film className="h-4 w-4" aria-hidden="true" />
              )}
              {dubBusy ? s.studio.creatingJob : s.studio.createJobBtn}
            </button>

            {dubError && (
              <div className="rounded-xl border border-[#E9B5B0] bg-[#FDECEC] px-3.5 py-2.5 text-xs font-semibold text-[#9A1D14]">
                {dubError}
              </div>
            )}

            {dubResult && (
              <div className="rounded-xl border border-[#B4D1BD] bg-white p-3 text-xs text-[#131F17]">
                <div className="font-black text-[#165A38]">
                  {s.studio.jobCreated}
                </div>
                <pre className="mb-0 mt-1 overflow-x-auto whitespace-pre-wrap break-all text-[11px] text-[#1F2E22]">
                  {JSON.stringify(dubResult, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. Cowork */}
      {section === "cowork" && (
        <div className="vh-enter-snap space-y-4">
          <div>
            <h3 className="m-0 text-base font-black text-[#131F17]">
              {s.cowork.title}
            </h3>
            <p className="m-0 mt-0.5 text-xs text-[#38463A]">{s.cowork.desc}</p>
          </div>

          <div className="rounded-2xl border border-[#B4D1BD] bg-[#E6F1E9] p-4">
            <h4 className="m-0 text-sm font-black text-[#145032]">
              {s.cowork.skillTitle}
            </h4>
            <p className="m-0 mt-1 text-xs leading-relaxed text-[#1F2E22]">
              {s.cowork.skillDesc}
            </p>
            <a
              href="/api/sarvam/cowork/skill"
              download="SKILL.md"
              className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-full bg-[#165A38] px-4 py-2 text-xs font-black text-white no-underline transition hover:bg-[#124A2E]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              {s.cowork.downloadSkill}
            </a>
          </div>

          <div className="rounded-2xl border border-[#DDD5C4] bg-[#FBF9F4] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="m-0 text-sm font-black text-[#131F17]">
                {s.cowork.agentsTitle}
              </h4>
              <button
                type="button"
                onClick={() => void handleLoadCoworkAgents()}
                disabled={cwBusy}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[#D6CEBC] bg-white px-3.5 py-1.5 text-xs font-extrabold text-[#131F17] transition hover:bg-[#EAF3EC] disabled:opacity-60"
              >
                {cwBusy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {cwBusy ? s.cowork.loadingAgents : s.cowork.loadAgents}
              </button>
            </div>

            {cwEndpoint && (
              <div className="mt-1 text-[10px] text-[#38463A]">{cwEndpoint}</div>
            )}

            {cwError && (
              <div className="mt-3 rounded-xl border border-[#E9B5B0] bg-[#FDECEC] px-3.5 py-2.5 text-xs font-semibold text-[#9A1D14]">
                {cwError}
              </div>
            )}

            {cwAgentsData !== null && (
              <div className="mt-3 text-xs text-[#131F17]">
                {coworkList.length === 0 ? (
                  <div className="text-[#38463A]">{s.cowork.emptyAgents}</div>
                ) : (
                  <pre className="m-0 overflow-x-auto rounded-xl border border-[#DDD5C4] bg-white p-3 text-[11px]">
                    {JSON.stringify(coworkList, null, 2)}
                  </pre>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

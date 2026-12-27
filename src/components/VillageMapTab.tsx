"use client";

import { useMemo, useState } from "react";
import { Building2, Route, ShieldAlert, Users } from "lucide-react";
import { MAP_HUB, MAP_LANES, VILLAGES } from "@/lib/data";
import { aggregateVillage, getVillageTier, tierColor } from "@/lib/triage";
import { translateReportStatus, UI_TEXT } from "@/lib/ui-i18n";
import type { HealthReport, LanguageName, Symptom, Tier } from "@/lib/types";

interface VillageMapTabProps {
  lang: LanguageName;
  reports: HealthReport[];
}

function isElevated(tier: Tier): boolean {
  return tier === "Watch" || tier === "Verify" || tier === "Alert";
}

export function VillageMapTab({ lang, reports }: VillageMapTabProps) {
  const [selected, setSelected] = useState<string>("Mahbubnagar");
  const t = UI_TEXT[lang];

  const villageStats = useMemo(() => {
    const map = new Map<
      string,
      {
        people: number;
        houses: number;
        reporters: number;
        tier: Tier;
        topSymptom: string;
        latestStatus: string;
      }
    >();
    for (const v of VILLAGES) {
      const agg = aggregateVillage(v.name, reports);
      const tier = getVillageTier(v.name, reports);
      const active = reports.filter(
        (r) => r.village === v.name && r.status !== "Closed false"
      );
      const latest = active[active.length - 1];
      map.set(v.name, {
        people: agg.people,
        houses: agg.houses,
        reporters: agg.reporters,
        tier,
        topSymptom: latest?.symptom
          ? t.symptoms[latest.symptom as Symptom] ?? latest.symptom
          : t.map.noneYet,
        latestStatus: latest?.status
          ? translateReportStatus(latest.status, lang)
          : t.map.noneYet,
      });
    }
    return map;
  }, [reports, lang, t.symptoms, t.map.noneYet]);

  const selectedVillage = VILLAGES.find((v) => v.name === selected) ?? VILLAGES[0];
  const selectedStat = villageStats.get(selectedVillage.name)!;
  const connectedLanes = MAP_LANES.filter(
    (l) => l.from === selectedVillage.name || l.to === selectedVillage.name
  );

  return (
    <section className="vh-card p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="m-0 text-xl font-black">{t.map.title}</h2>
          <p className="m-0 mt-0.5 text-xs text-[#a9c3e8]">
            {t.map.subtitle}
          </p>
        </div>
        <span className="rounded-full border border-white/10 bg-[#12365e] px-3 py-1 text-[11px] font-extrabold text-[#dbeafe]">
          {t.map.privacyPill}
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.45fr_0.55fr]">
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#051223] shadow-inner">
          <svg
            viewBox="0 0 700 340"
            role="img"
            aria-label="Telangana village corridor map with highway lanes and signal levels"
            className="block h-[270px] w-full sm:h-[370px]"
          >
            <defs>
              <radialGradient id="vh-map-bg" cx="50%" cy="46%" r="65%">
                <stop offset="0%" stopColor="#0f2f52" />
                <stop offset="100%" stopColor="#051120" />
              </radialGradient>
              <pattern
                id="vh-map-grid"
                width="35"
                height="35"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 35 0 L 0 0 0 35"
                  fill="none"
                  stroke="#93c5fd"
                  strokeOpacity="0.06"
                  strokeWidth="1"
                />
              </pattern>
              <filter id="vh-pin-glow" x="-60%" y="-60%" width="220%" height="220%">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Background + grid */}
            <rect width="700" height="340" fill="url(#vh-map-bg)" />
            <rect width="700" height="340" fill="url(#vh-map-grid)" />

            {/* Subtle stylized regional district boundary silhouette */}
            <path
              d="M 165 135 Q 245 48 395 42 Q 525 56 595 142 Q 668 212 630 282 Q 548 318 420 302 Q 290 325 198 292 Q 112 248 165 135 Z"
              fill="#0c2644"
              fillOpacity="0.58"
              stroke="#3b82f6"
              strokeOpacity="0.22"
              strokeWidth="1.5"
            />

            {/* River corridor (stylized Musi / Krishna curve) */}
            <path
              d="M 110 218 Q 215 192 318 205 T 535 268 T 680 285"
              fill="none"
              stroke="#0ea5e9"
              strokeOpacity="0.22"
              strokeWidth="9"
              strokeLinecap="round"
            />
            <path
              d="M 110 218 Q 215 192 318 205 T 535 268 T 680 285"
              fill="none"
              stroke="#38bdf8"
              strokeOpacity="0.32"
              strokeWidth="1.6"
              strokeDasharray="6 6"
            />

            {/* Compass rose */}
            <g transform="translate(52, 48)" opacity="0.7">
              <circle r="16" fill="#07182c" stroke="#3b82f6" strokeOpacity="0.35" />
              <path d="M 0 -10 L 3 2 L 0 0 L -3 2 Z" fill="#34d399" />
              <path d="M 0 10 L 3 -2 L 0 0 L -3 -2 Z" fill="#94a3b8" opacity="0.6" />
              <text
                y="-19"
                fill="#a9c3e8"
                fontSize="8"
                fontWeight="800"
                textAnchor="middle"
              >
                N
              </text>
            </g>

            {/* Road/highway lanes (casing + dashed lane markings + risk highlight) */}
            {MAP_LANES.map((lane) => {
              const fromStat = villageStats.get(lane.from);
              const toStat = villageStats.get(lane.to);
              const riskCorridor = Boolean(
                fromStat &&
                  toStat &&
                  isElevated(fromStat.tier) &&
                  isElevated(toStat.tier)
              );
              const isConnectedToSelected =
                lane.from === selected || lane.to === selected;

              const casingWidth =
                lane.kind === "nh" ? 8 : lane.kind === "sh" ? 6 : 4;
              const centerStroke = riskCorridor
                ? "#fb923c"
                : isConnectedToSelected
                  ? "#34d399"
                  : lane.kind === "nh"
                    ? "#93c5fd"
                    : lane.kind === "sh"
                      ? "#64748b"
                      : "#475569";

              return (
                <g key={lane.id}>
                  <path
                    d={lane.path}
                    fill="none"
                    stroke={riskCorridor ? "#7c2d12" : "#0b1a2f"}
                    strokeWidth={casingWidth + 2}
                    strokeLinecap="round"
                    opacity={riskCorridor ? 0.75 : 0.9}
                  />
                  <path
                    d={lane.path}
                    fill="none"
                    stroke={riskCorridor ? "#ea580c" : "#1e3a5f"}
                    strokeWidth={casingWidth}
                    strokeLinecap="round"
                    opacity={isConnectedToSelected || riskCorridor ? 0.95 : 0.85}
                  />
                  <path
                    d={lane.path}
                    fill="none"
                    stroke={centerStroke}
                    strokeWidth={lane.kind === "nh" ? 1.8 : 1.2}
                    strokeDasharray={riskCorridor ? "6 4" : "5 6"}
                    strokeLinecap="round"
                    opacity={riskCorridor || isConnectedToSelected ? 1 : 0.75}
                    className={riskCorridor ? "vh-corridor-pulse" : undefined}
                  />
                </g>
              );
            })}

            {/* Route shield badges along major highways */}
            {[
              { x: 288, y: 147, text: "NH-65" },
              { x: 279, y: 232, text: "NH-44" },
              { x: 422, y: 189, text: "NH-65" },
              { x: 560, y: 229, text: "NH-365A" },
              { x: 416, y: 142, text: "NH-163" },
              { x: 348, y: 121, text: "SH-1" },
            ].map((badge) => (
              <g key={`${badge.text}-${badge.x}`}>
                <rect
                  x={badge.x - 19}
                  y={badge.y - 8}
                  width="38"
                  height="15"
                  rx="4"
                  fill="#061629"
                  stroke="#38bdf8"
                  strokeOpacity="0.45"
                  strokeWidth="0.9"
                />
                <text
                  x={badge.x}
                  y={badge.y + 3}
                  fill="#bae6fd"
                  fontSize="7.5"
                  fontWeight="800"
                  textAnchor="middle"
                >
                  {badge.text}
                </text>
              </g>
            ))}

            {/* Central PHC Hub */}
            <g>
              <circle
                cx={MAP_HUB.x}
                cy={MAP_HUB.y}
                r="14"
                fill="#0f172a"
                stroke="#38bdf8"
                strokeWidth="2.5"
              />
              <path
                d={`M ${MAP_HUB.x - 5} ${MAP_HUB.y} H ${MAP_HUB.x + 5} M ${MAP_HUB.x} ${MAP_HUB.y - 5} V ${MAP_HUB.y + 5}`}
                stroke="#38bdf8"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <rect
                x={MAP_HUB.x - 28}
                y={MAP_HUB.y + 18}
                width="56"
                height="15"
                rx="7"
                fill="#061526"
                fillOpacity="0.92"
                stroke="#38bdf8"
                strokeOpacity="0.4"
              />
              <text
                x={MAP_HUB.x}
                y={MAP_HUB.y + 28.5}
                fill="#bae6fd"
                fontSize="8.5"
                fontWeight="800"
                textAnchor="middle"
              >
                PHC HUB
              </text>
            </g>

            {/* Village pins */}
            {VILLAGES.map((village) => {
              const stat = villageStats.get(village.name)!;
              const isSelected = selected === village.name;
              const radius = 14 + Math.min(stat.people, 9);
              const color = tierColor(stat.tier);
              const pillWidth = Math.max(66, village.name.length * 6.8 + 14);

              return (
                <g
                  key={village.name}
                  onClick={() => setSelected(village.name)}
                  className="cursor-pointer"
                  role="button"
                  tabIndex={0}
                  aria-label={`${village.name}: ${stat.people} people, tier ${stat.tier}`}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelected(village.name);
                    }
                  }}
                >
                  {isElevated(stat.tier) && (
                    <circle
                      cx={village.x}
                      cy={village.y}
                      r={radius + 7}
                      fill={color}
                      opacity={0.18}
                      className="vh-pin-halo"
                    />
                  )}
                  {isSelected && (
                    <circle
                      cx={village.x}
                      cy={village.y}
                      r={radius + 9}
                      fill="none"
                      stroke="#eef6ff"
                      strokeWidth="2"
                      strokeDasharray="4 3"
                    />
                  )}
                  <circle
                    cx={village.x}
                    cy={village.y}
                    r={radius}
                    fill={color}
                    stroke="#07111f"
                    strokeWidth="2.5"
                    filter={isSelected ? "url(#vh-pin-glow)" : undefined}
                  />
                  <text
                    x={village.x}
                    y={village.y + 4.5}
                    fill="#07111f"
                    fontSize="12"
                    fontWeight="900"
                    textAnchor="middle"
                  >
                    {stat.people}
                  </text>
                  <rect
                    x={village.x - pillWidth / 2}
                    y={village.y + radius + 5}
                    width={pillWidth}
                    height="17"
                    rx="8.5"
                    fill="#061426"
                    fillOpacity="0.92"
                    stroke={isSelected ? color : "#334155"}
                    strokeWidth={isSelected ? "1.3" : "0.8"}
                  />
                  <text
                    x={village.x}
                    y={village.y + radius + 16.5}
                    fill="#eef6ff"
                    fontSize="9.5"
                    fontWeight="800"
                    textAnchor="middle"
                  >
                    {village.name}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected village detail panel */}
        <aside className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#07182c]/90 p-4">
          <div>
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#a9c3e8]">
                  {t.map.selectedVillage}
                </div>
                <h3 className="m-0 mt-0.5 text-lg font-black text-white">
                  {selectedVillage.name}
                </h3>
                <div className="mt-0.5 flex items-center gap-1 text-xs text-sky-300">
                  <Route className="h-3.5 w-3.5" aria-hidden="true" />
                  {selectedVillage.corridor}
                </div>
              </div>
              <span
                className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-black text-slate-950"
                style={{ backgroundColor: tierColor(selectedStat.tier) }}
              >
                {t.tiers[selectedStat.tier].label}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-white/10 bg-white/5 p-2">
                <Users className="mx-auto h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                <div className="mt-1 text-lg font-black text-white">
                  {selectedStat.people}
                </div>
                <div className="text-[10px] text-[#a9c3e8]">{t.map.people}</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-2">
                <Building2 className="mx-auto h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                <div className="mt-1 text-lg font-black text-white">
                  {selectedStat.houses}
                </div>
                <div className="text-[10px] text-[#a9c3e8]">{t.map.houses}</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-2">
                <ShieldAlert className="mx-auto h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                <div className="mt-1 text-lg font-black text-white">
                  {selectedStat.reporters}
                </div>
                <div className="text-[10px] text-[#a9c3e8]">{t.map.reporters}</div>
              </div>
            </div>

            <div className="mt-3 rounded-xl border border-white/10 bg-black/25 p-3 text-xs leading-relaxed">
              <div>
                <span className="font-bold text-[#a9c3e8]">{t.map.topSymptom}: </span>
                <span className="font-extrabold text-white">
                  {selectedStat.topSymptom}
                </span>
              </div>
              <div className="mt-1">
                <span className="font-bold text-[#a9c3e8]">{t.map.status}: </span>
                <span className="text-emerald-200">
                  {selectedStat.latestStatus}
                </span>
              </div>
              <div className="mt-2 border-t border-white/10 pt-2">
                <span className="font-bold text-[#a9c3e8]">
                  {t.map.connectedLanes} ({connectedLanes.length}):{" "}
                </span>
                <span className="text-sky-200">
                  {connectedLanes
                    .map((l) =>
                      l.from === selectedVillage.name ? l.to : l.from
                    )
                    .join(" · ")}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#a9c3e8]">
            {(["Log", "Watch", "Verify", "Alert"] as const).map((tier) => (
              <span key={tier} className="inline-flex items-center gap-1 font-bold">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: tierColor(tier) }}
                />
                {t.tiers[tier].label}
              </span>
            ))}
            <span className="inline-flex items-center gap-1 font-bold text-orange-300">
              <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-orange-400" />
              {t.map.activeCorridor}
            </span>
          </div>
        </aside>
      </div>

      {/* Village list */}
      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {VILLAGES.map((village) => {
          const stat = villageStats.get(village.name)!;
          const active = selected === village.name;

          return (
            <button
              key={village.name}
              type="button"
              onClick={() => setSelected(village.name)}
              className={`flex w-full items-center justify-between gap-2 rounded-2xl border p-3 text-left transition ${
                active
                  ? "border-emerald-400/80 bg-[#102b4a]"
                  : "border-white/10 bg-[#0a1d33] hover:border-white/25"
              }`}
            >
              <span className="min-w-0">
                <span className="flex items-center gap-2 text-sm font-extrabold text-[#eef6ff]">
                  <span
                    className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: tierColor(stat.tier) }}
                  />
                  <span className="truncate">{village.name}</span>
                </span>
                <span className="mt-0.5 block text-[11px] text-[#a9c3e8]">
                  {stat.people}p · {stat.houses}h · {village.corridor}
                </span>
              </span>
              <span
                className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black text-slate-950"
                style={{ backgroundColor: tierColor(stat.tier) }}
              >
                {t.tiers[stat.tier].label}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

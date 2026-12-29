"use client";

import { useMemo, useState } from "react";
import { Building2, Route, ShieldAlert, Users } from "lucide-react";
import { MAP_HUB, MAP_LANES, VILLAGES } from "@/lib/data";
import { getStatePreset, STATE_DISTRICT_PRESETS } from "@/lib/states-data";
import { aggregateVillage, getVillageTier, tierColor } from "@/lib/triage";
import { translateReportStatus, UI_TEXT } from "@/lib/ui-i18n";
import type { HealthReport, LanguageName, Symptom, Tier } from "@/lib/types";

interface VillageMapTabProps {
  lang: LanguageName;
  stateId?: string;
  onStateChange?: (stateId: string) => void;
  reports: HealthReport[];
}

function isElevated(tier: Tier): boolean {
  return tier === "Watch" || tier === "Verify" || tier === "Alert";
}

function atlasTierColor(tier: Tier, people = 1): string {
  if (people <= 0) return "#7C847E";
  if (tier === "Alert") return "#B42318";
  if (tier === "Verify") return "#C2600A";
  if (tier === "Watch") return "#A87408";
  return "#1F6E47";
}

export function VillageMapTab({
  lang,
  stateId = "telangana",
  onStateChange,
  reports,
}: VillageMapTabProps) {
  const activePreset = getStatePreset(stateId);
  const activeDistricts = activePreset.demoDistricts;
  const [selected, setSelected] = useState<string>(activeDistricts[0].name);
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
    for (const v of activeDistricts) {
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
  }, [activeDistricts, reports, lang, t.symptoms, t.map.noneYet]);

  const selectedVillage =
    activeDistricts.find((v) => v.name === selected) ?? activeDistricts[0];
  const selectedStat = villageStats.get(selectedVillage.name)!;
  // Map canonical lane endpoints (Telangana slot names) to the currently active state's districts
  const slotToName = new Map<string, string>();
  VILLAGES.forEach((v, idx) => {
    slotToName.set(v.name, activeDistricts[idx]?.name ?? v.name);
  });
  const resolveLaneName = (canonical: string) =>
    slotToName.get(canonical) ?? canonical;
  const connectedLanes = MAP_LANES.filter(
    (l) =>
      resolveLaneName(l.from) === selectedVillage.name ||
      resolveLaneName(l.to) === selectedVillage.name
  );

  return (
    <section className="vh-card p-5 sm:p-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="m-0 text-2xl font-black tracking-[-0.02em] text-[#131F17]">
            {t.map.title}
          </h2>
          <p className="m-0 mt-0.5 text-sm font-semibold text-[#38463A]">
            {activePreset.label} · {t.map.subtitle}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="State demo districts"
            value={activePreset.id}
            onChange={(e) => {
              const next = getStatePreset(e.target.value);
              onStateChange?.(next.id);
              setSelected(next.demoDistricts[0].name);
            }}
            className="rounded-full border border-[#D6CEBC] bg-white px-3 py-1.5 text-xs font-extrabold text-[#131F17] outline-none"
          >
            {STATE_DISTRICT_PRESETS.map((st) => (
              <option key={st.id} value={st.id}>
                {st.label} (Demo)
              </option>
            ))}
          </select>
          <span className="rounded-full border border-[#B4D1BD] bg-[#E6F1E9] px-3 py-1 text-[11px] font-extrabold text-[#145032]">
            {t.map.privacyPill}
          </span>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.45fr_0.55fr]">
        {/* Warm sunlit parchment village corridor atlas */}
        <div className="overflow-hidden rounded-2xl border border-[#D6CEBC] bg-[#EFEADF] shadow-inner">
          <svg
            viewBox="0 0 700 340"
            role="img"
            aria-label="Telangana village corridor map with highway lanes and signal levels"
            className="block h-[270px] w-full sm:h-[370px]"
          >
            <defs>
              <radialGradient id="vh-atlas-bg" cx="50%" cy="46%" r="65%">
                <stop offset="0%" stopColor="#F5F0E4" />
                <stop offset="100%" stopColor="#E6DFCE" />
              </radialGradient>
              <pattern
                id="vh-atlas-grid"
                width="35"
                height="35"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 35 0 L 0 0 0 35"
                  fill="none"
                  stroke="#9C947F"
                  strokeOpacity="0.16"
                  strokeWidth="0.9"
                />
              </pattern>
              <filter id="vh-pin-shadow" x="-50%" y="-50%" width="200%" height="200%">
                <feDropShadow
                  dx="0"
                  dy="2"
                  stdDeviation="2.5"
                  floodColor="#131F17"
                  floodOpacity="0.22"
                />
              </filter>
            </defs>

            <rect width="700" height="340" fill="url(#vh-atlas-bg)" />
            <rect width="700" height="340" fill="url(#vh-atlas-grid)" />

            {/* Stylized district boundary */}
            <path
              d="M 165 135 Q 245 48 395 42 Q 525 56 595 142 Q 668 212 630 282 Q 548 318 420 302 Q 290 325 198 292 Q 112 248 165 135 Z"
              fill="#E5EBE0"
              fillOpacity="0.82"
              stroke="#7A947D"
              strokeOpacity="0.45"
              strokeWidth="1.5"
            />

            {/* River corridor */}
            <path
              d="M 110 218 Q 215 192 318 205 T 535 268 T 680 285"
              fill="none"
              stroke="#9DC2CF"
              strokeOpacity="0.7"
              strokeWidth="9"
              strokeLinecap="round"
            />
            <path
              d="M 110 218 Q 215 192 318 205 T 535 268 T 680 285"
              fill="none"
              stroke="#5A92A6"
              strokeOpacity="0.55"
              strokeWidth="1.3"
              strokeDasharray="6 6"
            />

            {/* Compass rose */}
            <g transform="translate(52, 48)" opacity="0.88">
              <circle r="16" fill="#FFFDFA" stroke="#B8B09C" strokeWidth="1" />
              <path d="M 0 -10 L 3 2 L 0 0 L -3 2 Z" fill="#165A38" />
              <path d="M 0 10 L 3 -2 L 0 0 L -3 -2 Z" fill="#9E9786" />
              <text
                y="-19"
                fill="#445246"
                fontSize="8"
                fontWeight="800"
                textAnchor="middle"
              >
                N
              </text>
            </g>

            {/* Road/highway lanes */}
            {MAP_LANES.map((lane) => {
              const fromName = resolveLaneName(lane.from);
              const toName = resolveLaneName(lane.to);
              const fromStat = villageStats.get(fromName);
              const toStat = villageStats.get(toName);
              const riskCorridor = Boolean(
                fromStat &&
                  toStat &&
                  isElevated(fromStat.tier) &&
                  isElevated(toStat.tier)
              );
              const isConnectedToSelected =
                fromName === selectedVillage.name ||
                toName === selectedVillage.name;

              const casingWidth =
                lane.kind === "nh" ? 7.5 : lane.kind === "sh" ? 5.5 : 3.8;
              const centerStroke = riskCorridor
                ? "#C2600A"
                : isConnectedToSelected
                  ? "#165A38"
                  : lane.kind === "nh"
                    ? "#6E7B70"
                    : "#8C958B";

              return (
                <g key={lane.id}>
                  <path
                    d={lane.path}
                    fill="none"
                    stroke={riskCorridor ? "#F7D9BC" : "#D6CEBC"}
                    strokeWidth={casingWidth + 2}
                    strokeLinecap="round"
                  />
                  <path
                    d={lane.path}
                    fill="none"
                    stroke={riskCorridor ? "#FEF0E1" : "#FFFFFF"}
                    strokeWidth={casingWidth}
                    strokeLinecap="round"
                    opacity="0.96"
                  />
                  <path
                    d={lane.path}
                    fill="none"
                    stroke={centerStroke}
                    strokeWidth={lane.kind === "nh" ? 1.7 : 1.2}
                    strokeDasharray={riskCorridor ? "6 4" : "5 6"}
                    strokeLinecap="round"
                    className={riskCorridor ? "vh-corridor-pulse" : undefined}
                  />
                </g>
              );
            })}

            {/* Route shield badges */}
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
                  fill="#FFFDFA"
                  stroke="#B8C4BA"
                  strokeWidth="0.9"
                />
                <text
                  x={badge.x}
                  y={badge.y + 3}
                  fill="#2C3E31"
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
                fill="#FFFFFF"
                stroke="#1D4E5F"
                strokeWidth="2.5"
              />
              <path
                d={`M ${MAP_HUB.x - 5} ${MAP_HUB.y} H ${MAP_HUB.x + 5} M ${MAP_HUB.x} ${MAP_HUB.y - 5} V ${MAP_HUB.y + 5}`}
                stroke="#1D4E5F"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <rect
                x={MAP_HUB.x - 28}
                y={MAP_HUB.y + 18}
                width="56"
                height="15"
                rx="7"
                fill="#1D4E5F"
              />
              <text
                x={MAP_HUB.x}
                y={MAP_HUB.y + 28.5}
                fill="#FFFFFF"
                fontSize="8.5"
                fontWeight="800"
                textAnchor="middle"
              >
                PHC HUB
              </text>
            </g>

            {/* Village pins */}
            {activeDistricts.map((village) => {
              const stat = villageStats.get(village.name)!;
              const isSelected = selected === village.name;
              const radius = 14 + Math.min(stat.people, 9);
              const color = atlasTierColor(stat.tier, stat.people);
              const pillWidth = Math.max(82, village.name.length * 8.2 + 18);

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
                      opacity={0.22}
                      className="vh-pin-halo"
                    />
                  )}
                  {isSelected && (
                    <circle
                      cx={village.x}
                      cy={village.y}
                      r={radius + 9}
                      fill="none"
                      stroke="#131F17"
                      strokeWidth="1.8"
                      strokeDasharray="4 3"
                    />
                  )}
                  <circle
                    cx={village.x}
                    cy={village.y}
                    r={radius}
                    fill={color}
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                    filter="url(#vh-pin-shadow)"
                  />
                  <text
                    x={village.x}
                    y={village.y + 4.5}
                    fill="#FFFFFF"
                    fontSize="12"
                    fontWeight="900"
                    textAnchor="middle"
                  >
                    {stat.people}
                  </text>
                  <rect
                    x={village.x - pillWidth / 2}
                    y={village.y + radius + 4}
                    width={pillWidth}
                    height="21"
                    rx="10.5"
                    fill="#FFFFFF"
                    stroke={isSelected ? color : "#9BA89D"}
                    strokeWidth={isSelected ? "2" : "1.2"}
                  />
                  <text
                    x={village.x}
                    y={village.y + radius + 18.5}
                    fill="#131F17"
                    fontSize="11.5"
                    fontWeight="900"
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
        <aside className="flex flex-col justify-between rounded-2xl border border-[#DDD5C4] bg-[#FBF9F4] p-4">
          <div>
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#38463A]">
                  {t.map.selectedVillage}
                </div>
                <h3 className="m-0 mt-0.5 text-2xl font-black tracking-tight text-[#131F17]">
                  {selectedVillage.name}
                </h3>
                <div className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-[#1D4E5F]">
                  <Route className="h-3.5 w-3.5" aria-hidden="true" />
                  {selectedVillage.corridor}
                </div>
              </div>
              <span
                className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-black text-white"
                style={{
                  backgroundColor: atlasTierColor(
                    selectedStat.tier,
                    selectedStat.people
                  ),
                }}
              >
                {selectedStat.people <= 0
                  ? t.map.noneYet
                  : t.tiers[selectedStat.tier].label}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-[#DDD5C4] bg-white p-2">
                <Users
                  className="mx-auto h-3.5 w-3.5 text-[#165A38]"
                  aria-hidden="true"
                />
                <div className="mt-1 text-lg font-black tabular-nums text-[#131F17]">
                  {selectedStat.people}
                </div>
                <div className="text-[10px] text-[#38463A]">{t.map.people}</div>
              </div>
              <div className="rounded-xl border border-[#DDD5C4] bg-white p-2">
                <Building2
                  className="mx-auto h-3.5 w-3.5 text-[#1D4E5F]"
                  aria-hidden="true"
                />
                <div className="mt-1 text-lg font-black tabular-nums text-[#131F17]">
                  {selectedStat.houses}
                </div>
                <div className="text-[10px] text-[#38463A]">{t.map.houses}</div>
              </div>
              <div className="rounded-xl border border-[#DDD5C4] bg-white p-2">
                <ShieldAlert
                  className="mx-auto h-3.5 w-3.5 text-[#B45309]"
                  aria-hidden="true"
                />
                <div className="mt-1 text-lg font-black tabular-nums text-[#131F17]">
                  {selectedStat.reporters}
                </div>
                <div className="text-[10px] text-[#38463A]">
                  {t.map.reporters}
                </div>
              </div>
            </div>

            <div className="mt-3 rounded-xl border border-[#DDD5C4] bg-white p-3 text-xs leading-relaxed">
              <div>
                <span className="font-bold text-[#38463A]">
                  {t.map.topSymptom}:{" "}
                </span>
                <span className="font-extrabold text-[#131F17]">
                  {selectedStat.topSymptom}
                </span>
              </div>
              <div className="mt-1">
                <span className="font-bold text-[#38463A]">
                  {t.map.status}:{" "}
                </span>
                <span className="font-semibold text-[#165A38]">
                  {selectedStat.latestStatus}
                </span>
              </div>
              <div className="mt-2 border-t border-[#EAE3D3] pt-2">
                <span className="font-bold text-[#38463A]">
                  {t.map.connectedLanes} ({connectedLanes.length}):{" "}
                </span>
                <span className="font-medium text-[#1D4E5F]">
                  {connectedLanes
                    .map((l) => {
                      const f = resolveLaneName(l.from);
                      const dest = resolveLaneName(l.to);
                      return f === selectedVillage.name ? dest : f;
                    })
                    .join(" · ")}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#38463A]">
            <span className="inline-flex items-center gap-1 font-bold">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: "#7C847E" }}
              />
              {t.map.noneYet}
            </span>
            {(["Log", "Watch", "Verify", "Alert"] as const).map((tier) => (
              <span
                key={tier}
                className="inline-flex items-center gap-1 font-bold"
              >
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: atlasTierColor(tier, 1) }}
                />
                {t.tiers[tier].label}
              </span>
            ))}
            <span className="inline-flex items-center gap-1 font-bold text-[#C2600A]">
              <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-[#C2600A]" />
              {t.map.activeCorridor}
            </span>
          </div>
        </aside>
      </div>

      {/* Village list */}
      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {activeDistricts.map((village) => {
          const stat = villageStats.get(village.name)!;
          const active = selected === village.name;

          return (
            <button
              key={village.name}
              type="button"
              onClick={() => setSelected(village.name)}
              className={`flex w-full items-center justify-between gap-2 rounded-xl border p-3 text-left transition ${
                active
                  ? "border-[#165A38] bg-[#E6F1E9]"
                  : "border-[#DDD5C4] bg-[#FBF9F4] hover:border-[#B4D1BD] hover:bg-white"
              }`}
            >
              <span className="min-w-0">
                <span className="flex items-center gap-2 text-base font-black text-[#131F17]">
                  <span
                    className="inline-block h-3 w-3 shrink-0 rounded-full"
                    style={{
                      backgroundColor:
                        stat.people <= 0
                          ? "#7C847E"
                          : stat.tier === "Log"
                            ? atlasTierColor("Log", 1)
                            : tierColor(stat.tier),
                    }}
                  />
                  <span className="truncate">{village.name}</span>
                </span>
                <span className="mt-0.5 block text-[13px] font-semibold text-[#38463A]">
                  {stat.people}p · {stat.houses}h · {village.corridor}
                </span>
              </span>
              <span
                className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black text-white"
                style={{
                  backgroundColor: atlasTierColor(stat.tier, stat.people),
                }}
              >
                {stat.people <= 0 ? t.map.noneYet : t.tiers[stat.tier].label}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

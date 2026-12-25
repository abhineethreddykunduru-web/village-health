"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  Activity,
  Building2,
  ClipboardCheck,
  MapPin,
  Users,
} from "lucide-react";
import { INITIAL_REPORTS } from "@/lib/data";
import { aggregateVillage } from "@/lib/triage";
import type {
  AshaNote,
  FollowUpOutcome,
  HealthReport,
  LanguageName,
  TabId,
  Tier,
} from "@/lib/types";
import { fetchSarvamStatus } from "@/lib/voice-client";
import { AshaQueueTab, type QueueAction } from "./AshaQueueTab";
import { EmergencyTab } from "./EmergencyTab";
import { FirstAidTab } from "./FirstAidTab";
import { Header } from "./Header";
import { ReportTab } from "./ReportTab";
import { TabNav } from "./TabNav";
import { VillageMapTab } from "./VillageMapTab";
import { WellnessTab } from "./WellnessTab";

const STORAGE_KEY = "village-health-reports-v1";

let cachedRaw: string | null = null;
let cachedReports: HealthReport[] = INITIAL_REPORTS;
const storageListeners = new Set<() => void>();

function readReportsSnapshot(): HealthReport[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedReports;
    cachedRaw = raw;
    if (!raw) {
      cachedReports = INITIAL_REPORTS;
      return cachedReports;
    }
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed) && parsed.length > 0) {
      cachedReports = parsed as HealthReport[];
    } else {
      cachedReports = INITIAL_REPORTS;
    }
  } catch {
    cachedReports = INITIAL_REPORTS;
  }
  return cachedReports;
}

function getServerReportsSnapshot(): HealthReport[] {
  return INITIAL_REPORTS;
}

function subscribeReports(callback: () => void): () => void {
  storageListeners.add(callback);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) callback();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    storageListeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function writeStoredReports(next: HealthReport[] | null) {
  try {
    if (next === null) {
      localStorage.removeItem(STORAGE_KEY);
      cachedRaw = null;
      cachedReports = INITIAL_REPORTS;
    } else {
      const serialized = JSON.stringify(next);
      localStorage.setItem(STORAGE_KEY, serialized);
      cachedRaw = serialized;
      cachedReports = next;
    }
  } catch {
    if (next !== null) cachedReports = next;
  }
  storageListeners.forEach((fn) => fn());
}

export function VillageHealthApp() {
  const [lang, setLang] = useState<LanguageName>("English");
  const [activeTab, setActiveTab] = useState<TabId>("report");
  const reports = useSyncExternalStore(
    subscribeReports,
    readReportsSnapshot,
    getServerReportsSnapshot
  );
  const [sarvamLive, setSarvamLive] = useState<boolean | null>(null);
  const [activeTier, setActiveTier] = useState<Tier>("Log");
  const [whyState, setWhyState] = useState<{
    tier: Tier;
    factors: string[];
    summary: string;
    guidance: string;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 6000);
  }, []);

  useEffect(() => {
    void fetchSarvamStatus().then(setSarvamLive);

    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const queueCount = useMemo(
    () =>
      reports.filter(
        (r) =>
          ["Verify", "Alert", "Watch"].includes(r.tier) &&
          r.status !== "Closed false"
      ).length,
    [reports]
  );

  const kpis = useMemo(() => {
    const active = reports.filter((r) => r.status !== "Closed false");
    const villagesWithReports = new Set(active.map((r) => r.village));
    let totalPeople = 0;
    let totalHouses = 0;
    villagesWithReports.forEach((name) => {
      const agg = aggregateVillage(name, reports);
      totalPeople += agg.people;
      totalHouses += agg.houses;
    });
    return {
      villages: villagesWithReports.size,
      people: totalPeople,
      houses: totalHouses,
      queue: queueCount,
    };
  }, [reports, queueCount]);

  function selectTab(tab: TabId) {
    setActiveTab(tab);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function handleSaveReport(report: HealthReport) {
    writeStoredReports([...reports, report]);
    setActiveTier(report.tier);
    setWhyState({
      tier: report.tier,
      factors: report.whyFactors,
      summary: report.whySummary,
      guidance: report.whyGuidance,
    });
    showToast(`Saved. Signal level: ${report.tier}.`);
  }

  function handleDuplicateFound() {
    showToast(
      "Duplicate report detected — count not increased. People, houses, and reporters are counted separately."
    );
  }

  function handleQueueAction(
    id: string,
    action: QueueAction,
    outcome?: FollowUpOutcome
  ) {
    const next = reports.map((r) => {
      if (r.id !== id) return r;
      if (action === "verify") {
        return {
          ...r,
          tier: "Alert" as const,
          status: "Verified by ASHA → officer alerted",
        };
      }
      if (action === "false") {
        return { ...r, status: "Closed false" };
      }
      if (action === "escalate") {
        return {
          ...r,
          tier: "Alert" as const,
          status: "Escalated — no response timer crossed",
        };
      }
      if (action === "follow") {
        const nextOutcome = outcome ?? "better";
        return {
          ...r,
          followUp: nextOutcome,
          status: `48-hour follow-up done: ${nextOutcome}`,
        };
      }
      return r;
    });
    writeStoredReports(next);

    if (action === "verify") {
      setActiveTier("Alert");
      showToast("Verified. Officer alert sent with why-flagged reason.");
    } else if (action === "false") {
      showToast("Closed as false/duplicate. Audit trail kept.");
    } else if (action === "escalate") {
      setActiveTier("Alert");
      showToast("Escalated to officer.");
    } else if (action === "follow") {
      showToast(`Follow-up recorded: ${outcome ?? "better"}.`);
    }
  }

  function handleAddNote(reportId: string, note: AshaNote) {
    const next = reports.map((r) =>
      r.id === reportId
        ? { ...r, ashaNotes: [...(r.ashaNotes ?? []), note] }
        : r
    );
    writeStoredReports(next);
  }

  function handleResetDemo() {
    writeStoredReports(null);
    setActiveTier("Log");
    setWhyState(null);
    showToast("Demo data reset to synthetic baseline.");
  }

  return (
    <div className="min-h-dvh pb-24 md:pb-8">
      <Header lang={lang} onLangChange={setLang} sarvamLive={sarvamLive} />

      <main className="mx-auto max-w-6xl px-4 pt-4">
        <TabNav
          activeTab={activeTab}
          queueCount={queueCount}
          onSelectTab={selectTab}
        />

        {/* Executive v2 KPI strip */}
        <section
          aria-label="Village signal summary"
          className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4"
        >
          <div className="rounded-2xl border border-white/10 bg-[#0a1d33]/85 px-3.5 py-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#a9c3e8]">
              <MapPin className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              Active Villages
            </div>
            <div className="mt-0.5 text-2xl font-black text-white">
              {kpis.villages}
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#0a1d33]/85 px-3.5 py-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#a9c3e8]">
              <Users className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
              People Reported
            </div>
            <div className="mt-0.5 text-2xl font-black text-white">
              {kpis.people}
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#0a1d33]/85 px-3.5 py-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#a9c3e8]">
              <Building2 className="h-3.5 w-3.5 text-violet-400" aria-hidden="true" />
              Different Houses
            </div>
            <div className="mt-0.5 text-2xl font-black text-white">
              {kpis.houses}
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#0a1d33]/85 px-3.5 py-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#a9c3e8]">
              {kpis.queue > 0 ? (
                <Activity className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
              ) : (
                <ClipboardCheck className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              )}
              ASHA Queue
            </div>
            <div className="mt-0.5 text-2xl font-black text-white">
              {kpis.queue}
            </div>
          </div>
        </section>

        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="mb-4 rounded-2xl border border-emerald-400 bg-[#052e22] px-4 py-3 text-sm font-bold text-emerald-100 shadow-lg"
          >
            {toast}
          </div>
        )}

        {activeTab === "report" && (
          <ReportTab
            lang={lang}
            sarvamLive={sarvamLive}
            reports={reports}
            activeTier={activeTier}
            whyState={whyState}
            onSaveReport={handleSaveReport}
            onDuplicateFound={handleDuplicateFound}
            onEmergencyDetected={() => selectTab("emergency")}
            onResetDemo={handleResetDemo}
            onToast={showToast}
          />
        )}

        {activeTab === "map" && <VillageMapTab reports={reports} />}

        {activeTab === "asha" && (
          <AshaQueueTab
            lang={lang}
            sarvamLive={sarvamLive}
            reports={reports}
            onAction={handleQueueAction}
            onAddNote={handleAddNote}
            onToast={showToast}
          />
        )}

        {activeTab === "emergency" && (
          <EmergencyTab
            lang={lang}
            sarvamLive={sarvamLive}
            onToast={showToast}
          />
        )}

        {activeTab === "wellness" && (
          <WellnessTab
            lang={lang}
            sarvamLive={sarvamLive}
            onToast={showToast}
          />
        )}

        {activeTab === "firstaid" && (
          <FirstAidTab
            lang={lang}
            sarvamLive={sarvamLive}
            onToast={showToast}
          />
        )}
      </main>

      <footer className="mx-auto max-w-6xl px-4 py-6 text-center text-xs leading-relaxed text-[#8fb0d8]">
        Village Health v2 · Synthetic demo data · Sarvam stack: Saaras STT ·
        Mayura Translate · Sarvam 105B Brain · Document AI · Bulbul TTS · Voice
        Agents (placeholder).
        <br />
        Easy voice front door for ASHA workers and villagers, not a replacement
        for government IDSP or clinical care. No medicine names, no doses, no
        cure promises.
      </footer>
    </div>
  );
}

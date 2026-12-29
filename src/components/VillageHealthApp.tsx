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
import {
  appendAshaNote,
  applyQueueAction,
  getServerReportsSnapshot,
  readReportsSnapshot,
  subscribeReports,
  writeStoredReports,
} from "@/lib/report-store";
import { localizeMsg } from "@/lib/language-replies";
import { aggregateVillage } from "@/lib/triage";
import { UI_TEXT } from "@/lib/ui-i18n";
import type {
  AshaNote,
  FollowUpOutcome,
  HealthReport,
  LanguageName,
  TabId,
  Tier,
} from "@/lib/types";
import { fetchSarvamStatus, stopActiveAudio } from "@/lib/voice-client";
import { AshaQueueTab, type QueueAction } from "./AshaQueueTab";
import { EmergencyTab } from "./EmergencyTab";
import { FirstAidTab } from "./FirstAidTab";
import { Header } from "./Header";
import { ReportTab } from "./ReportTab";
import { SarvamSuiteTab } from "./SarvamSuiteTab";
import { TabNav } from "./TabNav";
import { VillageMapTab } from "./VillageMapTab";
import { WellnessTab } from "./WellnessTab";

export function VillageHealthApp({
  initialTab = "report",
}: {
  initialTab?: TabId;
} = {}) {
  const [lang, setLang] = useState<LanguageName>("English");
  const [stateId, setStateId] = useState<string>("telangana");
  const [activeTab, setActiveTab] = useState<TabId>(initialTab);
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
  const [resetNonce, setResetNonce] = useState(0);
  const [emergencyTrigger, setEmergencyTrigger] = useState(0);
  const [emergencyText, setEmergencyText] = useState<string | null>(null);
  const [emergencyLang, setEmergencyLang] = useState<LanguageName | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const t = UI_TEXT[lang];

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
    showToast(
      localizeMsg(
        lang,
        `Saved. Signal level: ${report.tier}.`,
        `సేవ్ చేయబడింది. స్థాయి: ${t.tiers[report.tier].label}.`
      )
    );
  }

  function handleDuplicateFound() {
    showToast(
      localizeMsg(
        lang,
        "Duplicate report detected — count not increased. People, houses, and reporters are counted separately.",
        "ఇదే నివేదిక మళ్లీ వచ్చింది — సంఖ్య పెంచలేదు. వ్యక్తులు, ఇళ్లు వేర్వేరుగా లెక్కించబడతాయి."
      )
    );
  }

  function handleQueueAction(
    id: string,
    action: QueueAction,
    outcome?: FollowUpOutcome
  ) {
    writeStoredReports(applyQueueAction(reports, id, action, outcome));

    if (action === "verify") {
      setActiveTier("Alert");
      showToast(
        localizeMsg(
          lang,
          "Verified. Officer alert sent with why-flagged reason.",
          "ధృవీకరించబడింది. కారణంతో అధికారికి సమాచారం పంపబడింది."
        )
      );
    } else if (action === "false") {
      showToast(
        localizeMsg(
          lang,
          "Closed as false/duplicate. Audit trail kept.",
          "తప్పు నివేదికగా మూసివేయబడింది."
        )
      );
    } else if (action === "escalate") {
      setActiveTier("Alert");
      showToast(
        localizeMsg(
          lang,
          "Escalated to officer.",
          "పై అధికారికి పంపబడింది."
        )
      );
    } else if (action === "follow") {
      const nextOut = outcome ?? "better";
      showToast(
        localizeMsg(
          lang,
          `Follow-up recorded: ${nextOut}.`,
          `తదుపరి పరిశీలన నమోదైంది: ${t.asha.outcomes[nextOut]}.`
        )
      );
    }
  }

  function handleAddNote(reportId: string, note: AshaNote) {
    writeStoredReports(appendAshaNote(reports, reportId, note));
  }

  function handleResetDemo() {
    stopActiveAudio();
    writeStoredReports(null);
    setActiveTier("Log");
    setWhyState(null);
    setEmergencyText(null);
    setResetNonce((n) => n + 1);
    showToast(
      localizeMsg(
        lang,
        "Demo data and form cleared to baseline.",
        "నమూనా డేటా మరియు ఫారమ్ పూర్తిగా క్లియర్ చేయబడ్డాయి."
      )
    );
  }

  return (
    <div className="min-h-dvh pb-24 md:pb-8">
      <Header
        lang={lang}
        onLangChange={(next) => {
          setLang(next);
          setEmergencyLang(next);
          setEmergencyText(null);
        }}
        sarvamLive={sarvamLive}
      />

      <main className="mx-auto max-w-6xl px-4 pt-4">
        <TabNav
          lang={lang}
          activeTab={activeTab}
          queueCount={queueCount}
          onSelectTab={selectTab}
        />

        {/* Crisp executive KPI strip */}
        <section
          aria-label="Village signal summary"
          className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4"
        >
          <div className="vh-enter-snap vh-stagger-1 rounded-2xl border border-[#DDD5C4] bg-white px-4 py-3 shadow-[0_1px_2px_rgba(26,38,30,0.03)]">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#38463A] sm:text-[13px]">
              <MapPin className="h-4 w-4 text-[#165A38]" aria-hidden="true" />
              {t.kpi.villages}
            </div>
            <div className="mt-0.5 text-3xl font-black tabular-nums tracking-tight text-[#131F17]">
              {kpis.villages}
            </div>
          </div>
          <div className="vh-enter-snap vh-stagger-2 rounded-2xl border border-[#DDD5C4] bg-white px-4 py-3 shadow-[0_1px_2px_rgba(26,38,30,0.03)]">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#38463A] sm:text-[13px]">
              <Users className="h-4 w-4 text-[#1D4E5F]" aria-hidden="true" />
              {t.kpi.people}
            </div>
            <div className="mt-0.5 text-3xl font-black tabular-nums tracking-tight text-[#131F17]">
              {kpis.people}
            </div>
          </div>
          <div className="vh-enter-snap vh-stagger-3 rounded-2xl border border-[#DDD5C4] bg-white px-4 py-3 shadow-[0_1px_2px_rgba(26,38,30,0.03)]">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#38463A] sm:text-[13px]">
              <Building2 className="h-4 w-4 text-[#6D5A36]" aria-hidden="true" />
              {t.kpi.houses}
            </div>
            <div className="mt-0.5 text-3xl font-black tabular-nums tracking-tight text-[#131F17]">
              {kpis.houses}
            </div>
          </div>
          <div className="vh-enter-snap vh-stagger-4 rounded-2xl border border-[#DDD5C4] bg-white px-4 py-3 shadow-[0_1px_2px_rgba(26,38,30,0.03)]">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#38463A] sm:text-[13px]">
              {kpis.queue > 0 ? (
                <Activity className="h-4 w-4 text-[#B45309]" aria-hidden="true" />
              ) : (
                <ClipboardCheck className="h-4 w-4 text-[#165A38]" aria-hidden="true" />
              )}
              {t.kpi.queue}
            </div>
            <div className="mt-0.5 text-3xl font-black tabular-nums tracking-tight text-[#131F17]">
              {kpis.queue}
            </div>
          </div>
        </section>

        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="vh-enter-snap mb-4 rounded-xl border border-[#9CC5AA] bg-[#E6F1E9] px-4 py-3 text-sm font-bold text-[#145032] shadow-sm"
          >
            {toast}
          </div>
        )}

        {activeTab === "report" && (
          <ReportTab
            key={resetNonce}
            lang={lang}
            stateId={stateId}
            onStateChange={setStateId}
            sarvamLive={sarvamLive}
            reports={reports}
            activeTier={activeTier}
            whyState={whyState}
            onSaveReport={handleSaveReport}
            onDuplicateFound={handleDuplicateFound}
            onLanguageDetected={(detected) => {
              setLang(detected);
            }}
            onClearSignal={() => {
              setActiveTier("Log");
              setWhyState(null);
            }}
            onEmergencyDetected={(spokenText, detectedLang) => {
              const targetLang = detectedLang ?? lang;
              setLang(targetLang);
              setEmergencyLang(targetLang);
              setEmergencyText(spokenText ?? null);
              setEmergencyTrigger((n) => n + 1);
              selectTab("emergency");
            }}
            onGoToQueue={() => selectTab("asha")}
            onResetDemo={handleResetDemo}
            onToast={showToast}
          />
        )}

        {activeTab === "map" && (
          <VillageMapTab
            lang={lang}
            stateId={stateId}
            onStateChange={setStateId}
            reports={reports}
          />
        )}

        {activeTab === "asha" && (
          <AshaQueueTab
            lang={lang}
            sarvamLive={sarvamLive}
            reports={reports}
            onAction={handleQueueAction}
            onAddNote={handleAddNote}
            onClearQueue={handleResetDemo}
            onToast={showToast}
          />
        )}

        {activeTab === "emergency" && (
          <EmergencyTab
            lang={lang}
            replyLang={emergencyLang}
            sarvamLive={sarvamLive}
            autoSpeakTrigger={emergencyTrigger}
            autoSpeakText={emergencyText}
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

        {activeTab === "sarvam" && (
          <SarvamSuiteTab lang={lang} reports={reports} onToast={showToast} />
        )}
      </main>

      <footer className="mx-auto max-w-6xl border-t border-[#DDD5C4]/80 px-4 py-6 text-center text-sm font-semibold leading-relaxed text-[#38463A]">
        {t.footer.line1}
        <br />
        {t.footer.line2}
      </footer>
    </div>
  );
}

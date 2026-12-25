"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  getServerReportsSnapshot,
  readReportsSnapshot,
  subscribeReports,
  writeStoredReports,
} from "@/lib/report-store";
import type { HealthReport, LanguageName } from "@/lib/types";
import { fetchSarvamStatus } from "@/lib/voice-client";
import { LanguageGate } from "./LanguageGate";
import { VillagerVoiceView } from "./VillagerVoiceView";

export function VillagerEntryApp() {
  const [selectedLang, setSelectedLang] = useState<LanguageName | null>(null);
  const [sarvamLive, setSarvamLive] = useState<boolean | null>(null);
  const reports = useSyncExternalStore(
    subscribeReports,
    readReportsSnapshot,
    getServerReportsSnapshot
  );

  useEffect(() => {
    void fetchSarvamStatus().then(setSarvamLive);
  }, []);

  function handleSaveReport(report: HealthReport) {
    writeStoredReports([...reports, report]);
  }

  if (!selectedLang) {
    return (
      <LanguageGate
        sarvamLive={sarvamLive}
        onSelectLanguage={(lang) => setSelectedLang(lang)}
      />
    );
  }

  return (
    <VillagerVoiceView
      lang={selectedLang}
      sarvamLive={sarvamLive}
      reports={reports}
      onSaveReport={handleSaveReport}
      onChangeLanguage={() => setSelectedLang(null)}
    />
  );
}

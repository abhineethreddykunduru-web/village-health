import { INITIAL_REPORTS } from "./data";
import type {
  AshaNote,
  FollowUpOutcome,
  HealthReport,
} from "./types";

const STORAGE_KEY = "village-health-reports-v1";

let cachedRaw: string | null = null;
let cachedReports: HealthReport[] = INITIAL_REPORTS;
const storageListeners = new Set<() => void>();

export function readReportsSnapshot(): HealthReport[] {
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

export function getServerReportsSnapshot(): HealthReport[] {
  return INITIAL_REPORTS;
}

export function subscribeReports(callback: () => void): () => void {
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

export function writeStoredReports(next: HealthReport[] | null): void {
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

export function applyQueueAction(
  reports: HealthReport[],
  id: string,
  action: "verify" | "false" | "escalate" | "follow",
  outcome?: FollowUpOutcome
): HealthReport[] {
  return reports.map((r) => {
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
}

export function appendAshaNote(
  reports: HealthReport[],
  reportId: string,
  note: AshaNote
): HealthReport[] {
  return reports.map((r) =>
    r.id === reportId
      ? { ...r, ashaNotes: [...(r.ashaNotes ?? []), note] }
      : r
  );
}

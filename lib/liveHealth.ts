// Prompt: prompts/live-health.prompt.md

export const LIVE_MONITOR_STALE_MS = 180000;

type SchedulerHealth = {
  state: "healthy" | "stalled" | "unavailable";
  reason: "recent" | "stalled" | "missing-timestamp" | "invalid-timestamp" | "future-timestamp" | "invalid-clock";
  checkedAt: string | null;
  ageMs: number | null;
};
type SourceCounts = { observedSources: number; failedSources: number; matches: number; active: number };
type SourceHealth = SourceCounts & {
  state: "idle" | "observed" | "failed" | "stale" | "unavailable";
  reason: "no-sources-read" | "source-read" | "source-failed" | "stale-report" | "invalid-report" | "untrusted-time";
};
export type LiveMonitorAssessment = {
  delayed: boolean;
  health: {
    scheduler: SchedulerHealth;
    source: SourceHealth;
    production: { state: "not-verified"; reason: "shadow-monitor" | "no-production-evidence" };
  };
};

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function schedulerHealth(report: Record<string, unknown> | null, now: number): SchedulerHealth {
  const unavailable = (reason: SchedulerHealth["reason"], checkedAt: string | null = null): SchedulerHealth => ({
    state: "unavailable", reason, checkedAt, ageMs: null,
  });
  if (!Number.isSafeInteger(now) || now < 0) return unavailable("invalid-clock");
  const value = report?.finishedAt;
  if (value === undefined || value === null) return unavailable("missing-timestamp");
  if (typeof value !== "string") return unavailable("invalid-timestamp");
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString() !== value) {
    return unavailable("invalid-timestamp");
  }
  if (timestamp > now) return unavailable("future-timestamp", value);
  const ageMs = now - timestamp;
  return ageMs > LIVE_MONITOR_STALE_MS
    ? { state: "stalled", reason: "stalled", checkedAt: value, ageMs }
    : { state: "healthy", reason: "recent", checkedAt: value, ageMs };
}

function sourceCounts(report: Record<string, unknown> | null): SourceCounts | null {
  if (!report || !Array.isArray(report.sources)) return null;
  const counts: SourceCounts = { observedSources: 0, failedSources: 0, matches: 0, active: 0 };
  const slugs = new Set<string>();
  for (const value of report.sources) {
    const source = record(value);
    if (!source || typeof source.slug !== "string" || !source.slug.trim()) return null;
    if (slugs.has(source.slug)) return null;
    slugs.add(source.slug);
    const { matches, active } = source;
    if (typeof matches !== "number" || !Number.isSafeInteger(matches) || matches < 0
      || typeof active !== "number" || !Number.isSafeInteger(active) || active < 0 || active > matches) return null;
    if (source.status === "observed" && matches > 0) counts.observedSources++;
    else if (source.status === "failed" && matches === 0 && active === 0) counts.failedSources++;
    else return null;
    counts.matches += matches;
    counts.active += active;
    if (!Number.isSafeInteger(counts.matches) || !Number.isSafeInteger(counts.active)) return null;
  }
  if (report.status === "idle" && report.sources.length === 0) return counts;
  if (report.status === "observed" && counts.observedSources > 0 && counts.failedSources === 0) return counts;
  if (report.status === "failed" && counts.failedSources > 0) return counts;
  return null;
}

function sourceHealth(report: Record<string, unknown> | null, scheduler: SchedulerHealth): SourceHealth {
  const counts = sourceCounts(report);
  if (!counts) return {
    state: "unavailable", reason: "invalid-report", observedSources: 0, failedSources: 0, matches: 0, active: 0,
  };
  if (scheduler.state === "unavailable") return { ...counts, state: "unavailable", reason: "untrusted-time" };
  if (scheduler.state === "stalled") return { ...counts, state: "stale", reason: "stale-report" };
  if (counts.failedSources > 0) return { ...counts, state: "failed", reason: "source-failed" };
  if (counts.observedSources > 0) return { ...counts, state: "observed", reason: "source-read" };
  return { ...counts, state: "idle", reason: "no-sources-read" };
}

export function assessLiveMonitor({ report, now }: { report: unknown; now: number }): LiveMonitorAssessment {
  const stored = record(report);
  const scheduler = schedulerHealth(stored, now);
  return {
    delayed: scheduler.state !== "healthy",
    health: {
      scheduler,
      source: sourceHealth(stored, scheduler),
      production: {
        state: "not-verified",
        reason: stored?.mode === "shadow" || stored?.writesResults === false
          ? "shadow-monitor"
          : "no-production-evidence",
      },
    },
  };
}

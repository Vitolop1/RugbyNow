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

export function evidenceTime(value: unknown, now: number): {
  ageMs: number;
  checkedAt: string;
  reason: "recent";
} | { ageMs: null; checkedAt: string | null; reason: Exclude<SchedulerHealth["reason"], "recent" | "stalled"> } {
  if (!Number.isSafeInteger(now) || now < 0) return { ageMs: null, checkedAt: null, reason: "invalid-clock" };
  if (value == null) return { ageMs: null, checkedAt: null, reason: "missing-timestamp" };
  const timestamp = typeof value === "string" ? Date.parse(value) : NaN;
  if (typeof value !== "string" || !Number.isFinite(timestamp) || new Date(timestamp).toISOString() !== value) {
    return { ageMs: null, checkedAt: null, reason: "invalid-timestamp" };
  }
  if (timestamp > now) return { ageMs: null, checkedAt: value, reason: "future-timestamp" };
  return { ageMs: now - timestamp, checkedAt: value, reason: "recent" };
}

function schedulerHealth(report: Record<string, unknown> | null, now: number): SchedulerHealth {
  const unavailable = (reason: SchedulerHealth["reason"], checkedAt: string | null = null): SchedulerHealth => ({
    state: "unavailable", reason, checkedAt, ageMs: null,
  });
  const value = report?.finishedAt;
  const time = evidenceTime(value, now);
  if (time.ageMs === null) return unavailable(time.reason, time.checkedAt);
  const { checkedAt, ageMs } = time;
  return ageMs > LIVE_MONITOR_STALE_MS
    ? { state: "stalled", reason: "stalled", checkedAt, ageMs }
    : { state: "healthy", reason: "recent", checkedAt, ageMs };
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

export const SPORT_STALE_MS = 120_000;
export function readScoreVersion(value: unknown, now: number): string | null {
  const split = typeof value === "string"
    ? /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,3})0{0,3})?(?:Z|\+00:00)$/.exec(value)
    : null;
  if (!split) return null;
  const canonical = `${split[1]}.${(split[2] ?? "").padEnd(3, "0")}Z`;
  const time = evidenceTime(canonical, now);
  return time.ageMs === null ? null : time.checkedAt;
}

export type LiveFinding = { code: string; source: string; note: string };
export type ProviderAttempt = {
  provider: string;
  competition: string;
  execution: string;
  at: string;
  valid: boolean;
  requests: number | null;
  changes: number | null;
};
export type MonitorRun = {
  scheduledAt: string;
  attempts: ProviderAttempt[];
  freshness: { competition: string; active: number | null; receivedAt: string | null }[];
};

export function assessSportAge(status: string, timestamp: unknown, now: number) {
  const { ageMs } = evidenceTime(timestamp, now);
  return {
    ageMs,
    state: status !== "LIVE" && status !== "HT" ? "inactive"
      : ageMs === null ? "unavailable" : ageMs > SPORT_STALE_MS ? "delayed" : "recent",
  } as const;
}

function count(value: unknown): number | null {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null;
}

export function readMonitorRun(report: unknown, now: number): MonitorRun | null {
  const stored = record(report);
  const scheduled = evidenceTime(stored?.scheduledAt, now);
  const finished = evidenceTime(stored?.finishedAt, now);
  if (!stored || scheduled.ageMs === null || finished.ageMs === null || scheduled.ageMs < finished.ageMs) return null;
  const validSources = sourceCounts(stored);
  const sources = validSources ? stored.sources as Record<string, unknown>[] : [];
  return {
    scheduledAt: scheduled.checkedAt,
    attempts: sources.map(source => ({
      provider: "lnr",
      competition: String(source.slug),
      execution: scheduled.checkedAt,
      at: finished.checkedAt,
      valid: source.status === "observed",
      requests: count(source.attempts),
      changes: source.status === "observed" ? count(source.changedMatches) : null,
    })),
    freshness: sources.map(source => ({
      competition: String(source.slug),
      active: source.status === "observed" ? count(source.active) : null,
      receivedAt: evidenceTime(source.lastValidObservedAt, Date.parse(finished.checkedAt)).ageMs === null
        ? null : String(source.lastValidObservedAt),
    })),
  };
}

export function readImportAttempt(value: unknown, now: number): ProviderAttempt | null {
  const row = record(value);
  const at = evidenceTime(row?.finishedAt, now);
  const start = evidenceTime(row?.startedAt, now);
  if (!row || at.ageMs === null || start.ageMs === null || start.ageMs < at.ageMs
    || typeof row.source !== "string" || !row.source.trim() || typeof row.competition !== "string"
    || !row.competition.trim() || typeof row.ok !== "boolean" || count(row.rows) === null) return null;
  return {
    provider: row.source,
    competition: row.competition,
    execution: start.checkedAt,
    at: at.checkedAt,
    valid: row.ok && Number(row.rows) > 0,
    requests: null,
    changes: null,
  };
}

export function distribution(values: number[]) {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  const percentile = (p: number) => sorted.length ? sorted[Math.ceil(sorted.length * p) - 1] : null;
  return {
    n: sorted.length,
    mean: sorted.length ? sorted.reduce((a, b) => a + b, 0) / sorted.length : null,
    p50: percentile(.5),
    p95: percentile(.95),
    max: sorted.at(-1) ?? null,
  };
}

export function cadence(times: string[], now: number) {
  const instants = [...new Set(times.filter(at => evidenceTime(at, now).ageMs !== null))]
    .sort().map(at => Date.parse(at));
  return distribution(instants.slice(1).map((at, index) => at - instants[index]));
}

export function summarizeProviderAttempts(attempts: ProviderAttempt[]) {
  const groups = new Map<string, Map<string, ProviderAttempt>>();
  for (const attempt of attempts) {
    const key = JSON.stringify([attempt.provider, attempt.competition]);
    const executions = groups.get(key) ?? new Map<string, ProviderAttempt>();
    if (!executions.has(attempt.execution)) executions.set(attempt.execution, attempt);
    groups.set(key, executions);
  }
  return [...groups.values()].map(executions => {
    const ordered = [...executions.values()].sort((a, b) => a.at.localeCompare(b.at));
    const { provider, competition } = ordered[0];
    const valid = ordered.filter(attempt => attempt.valid).length;
    const consecutiveFailures = ordered.length - 1 - ordered.findLastIndex(attempt => attempt.valid);
    const total = (field: "requests" | "changes") => ordered.every(attempt => attempt[field] !== null)
      ? ordered.reduce((sum, attempt) => sum + (attempt[field] ?? 0), 0) : null;
    return { provider, competition, executions: ordered.length, requests: total("requests"), valid,
      failed: ordered.length - valid, changes: total("changes"), consecutiveFailures, validRate: valid / ordered.length };
  });
}

export function summarizeMonitorRuns(runs: MonitorRun[], imports: ProviderAttempt[], now: number) {
  const unique = [...new Map(runs.map(run => [run.scheduledAt, run])).values()]
    .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
  const providers = summarizeProviderAttempts([...unique.flatMap(run => run.attempts), ...imports]);
  const findings = providerFindings(providers);
  const previous = new Map<string, MonitorRun["freshness"][number]>();
  for (const run of unique) {
    for (const row of run.freshness) {
      if (row.active !== null) previous.set(row.competition, row);
    }
  }
  const freshness = unique.at(-1)?.freshness.map(row => {
    const retained = previous.get(row.competition);
    const active = row.active ?? (row.receivedAt && retained?.receivedAt === row.receivedAt ? retained.active : null);
    return {
      ...row, active, ...assessSportAge(active ? "LIVE" : "NS", row.receivedAt, now),
    };
  }) ?? [];
  for (const row of freshness) {
    if (row.state === "delayed" || row.state === "unavailable") {
      findings.push(sportFinding(row.state, `lnr/${row.competition}/shadow-receipt`));
    }
  }
  return { cloudflareRuns: unique.length, cloudflareIntervalsMs: cadence(unique.map(run => run.scheduledAt), now),
    providers, freshness, findings };
}

export function sportFinding(state: "delayed" | "unavailable", source: string): LiveFinding {
  return state === "delayed"
    ? { code: "live_evidence_delayed", source, note: "Last confirmed evidence exceeds 120 seconds during LIVE/HT." }
    : { code: "live_evidence_unavailable", source, note: "No trusted timestamp for this stage during LIVE/HT." };
}

export function providerFindings(providers: ReturnType<typeof summarizeProviderAttempts>): LiveFinding[] {
  return providers.filter(row => row.consecutiveFailures >= 2).map(row => ({
    code: "live_provider_repeated_failure",
    source: `${row.provider}/${row.competition}`,
    note: `${row.consecutiveFailures} consecutive unsuccessful executions.`,
  }));
}

export type LiveIdentity = {
  provider: string; eventId: string; matchId: number; competition: string;
  edition: string; discipline: string; home: string; away: string;
};
export type LiveScore = { status: string; homeScore: number | null; awayScore: number | null };
export type LiveStage = "source" | "receipt" | "write" | "api" | "dom";
export type LiveReading = LiveIdentity & LiveScore & {
  stage: LiveStage;
  at: string;
  versionAt: string | null;
  publishedAt?: string | null;
  ageSeconds?: number | null;
  cfCacheStatus?: string | null;
  provenance?: string | null;
  via?: "audit" | "browser";
};
const identityFields = ["provider", "eventId", "matchId", "competition", "edition", "discipline", "home", "away"] as const;
const scoreFields = ["status", "homeScore", "awayScore"] as const;
const statuses = new Set(["NS", "LIVE", "HT", "FT", "CANC", "postponed", "suspended", "delayed", "abandoned",
  "walkover", "awarded", "extra-time", "after-extra-time", "shootout"]);

export function sameLiveIdentity(expected: LiveIdentity, row: LiveIdentity): boolean {
  return identityFields.every(field => expected[field] === row[field]);
}

export function readLiveScore(value: unknown): LiveScore | null {
  const row = record(value);
  if (!row || typeof row.status !== "string" || !statuses.has(row.status)) return null;
  if (row.homeScore !== null && count(row.homeScore) === null) return null;
  if (row.awayScore !== null && count(row.awayScore) === null) return null;
  if ((row.homeScore === null) !== (row.awayScore === null)) return null;
  return { status: row.status, homeScore: row.homeScore as number | null, awayScore: row.awayScore as number | null };
}

export function isActiveLiveScore(score: LiveScore | undefined) {
  return score?.status === "LIVE" || score?.status === "HT" || score?.status === "extra-time" || score?.status === "shootout";
}

export function sameLiveScore(left: LiveScore, right: LiveScore) {
  return scoreFields.every(field => left[field] === right[field]);
}

function terminal(status: string) {
  return ["FT", "CANC", "after-extra-time", "abandoned", "walkover", "awarded"].includes(status);
}

const segments = [
  ["sourcePublishedAt", "receiptAt"], ["receiptAt", "writeAt"], ["writeAt", "apiAt"],
  ["apiAt", "domAt"], ["sourcePublishedAt", "domAt"], ["sourceFirstSeenAt", "domAt"],
] as const;

type Change = LiveScore & {
  initial: boolean;
  sourcePublishedAt: string | null;
  sourceFirstSeenAt: string;
  previousSourceSeenAt: string | null;
  sourceVersionAt: string | null;
  receiptAt: string | null;
  writeAt: string | null;
  apiAt: string | null;
  domAt: string | null;
  apiProvenance: string | null;
};

const stages: LiveStage[] = ["source", "receipt", "write", "api", "dom"];

export function acceptLiveReading(previous: LiveReading | undefined, next: LiveReading) {
  if ((next.ageSeconds ?? 0) > SPORT_STALE_MS / 1000) return false;
  if (!previous) return true;
  if (terminal(previous.status) && !terminal(next.status)) return false;
  if (previous.versionAt && (!next.versionAt || next.versionAt < previous.versionAt)) return false;
  if (previous.versionAt && next.versionAt === previous.versionAt) return sameLiveScore(previous, next);
  if (!next.versionAt && (next.ageSeconds || next.cfCacheStatus === "HIT")) return sameLiveScore(previous, next);
  return true;
}

function usableLatency(start: string | null, end: string | null) {
  return start && end && end >= start ? Date.parse(end) - Date.parse(start) : null;
}

export function evaluateLiveEvidence(identity: LiveIdentity, readings: LiveReading[], now: number) {
  const last: Partial<Record<LiveStage, LiveReading>> = {};
  const changes: Change[] = [];
  const rejected: { stage: LiveStage; at: string; reason: string }[] = [];
  const accepted: Record<LiveStage, LiveReading[]> = {source: [], receipt: [], write: [], api: [], dom: []};
  const ordered = [...readings].sort((a, b) => a.at.localeCompare(b.at) || stages.indexOf(a.stage) - stages.indexOf(b.stage));
  for (const raw of ordered) {
    const reject = (reason: string) => rejected.push({stage: raw.stage, at: raw.at, reason});
    if (!sameLiveIdentity(identity, raw) || !readLiveScore(raw)) {
      reject("identity_or_score");
      continue;
    }
    if (evidenceTime(raw.at, now).ageMs === null) {
      reject("observation_time");
      continue;
    }
    const at = Date.parse(raw.at);
    const row = { ...raw,
      versionAt: evidenceTime(raw.versionAt, at).ageMs === null ? null : raw.versionAt,
      publishedAt: evidenceTime(raw.publishedAt, at).ageMs === null ? null : raw.publishedAt,
    };
    const previous = last[row.stage];
    if (!acceptLiveReading(previous, row)) {
      reject("stale_or_conflicting_version");
      continue;
    }
    accepted[row.stage].push(row);
    if (row.stage === "source" && (!previous || !sameLiveScore(previous, row))) {
      const { status, homeScore, awayScore } = row;
      changes.push({ status, homeScore, awayScore, initial: !previous,
        sourcePublishedAt: row.publishedAt ?? null, sourceFirstSeenAt: row.at, previousSourceSeenAt: previous?.at ?? null, sourceVersionAt: row.versionAt,
        receiptAt: null, writeAt: null, apiAt: null, domAt: null, apiProvenance: null });
    }
    last[row.stage] = row;
  }
  const boundary = (row: Change) => row.sourcePublishedAt ?? row.sourceVersionAt ?? row.sourceFirstSeenAt;
  for (const [index, change] of changes.entries()) {
    const next = changes[index + 1];
    const until = next ? boundary(next) : null;
    const knownStart = change.sourcePublishedAt ?? change.sourceVersionAt;
    const previousSeen = change.previousSourceSeenAt;
    const from = knownStart && (!previousSeen || knownStart > previousSeen) ? knownStart : previousSeen ?? change.sourceFirstSeenAt;
    const followsPriorScore = previousSeen !== null && previousSeen === from;
    const inEpoch = (at: string) => followsPriorScore ? at > from : at >= from;
    const matches = (row: LiveReading) => sameLiveScore(change, row)
      && (!until || row.at < until) && inEpoch(row.at) && (!row.versionAt || inEpoch(row.versionAt));
    const receipt = accepted.receipt.find(row => matches(row) && row.versionAt);
    change.receiptAt = receipt?.at ?? null;
    const write = receipt && accepted.write.find(row => matches(row) && row.at >= receipt.at && row.versionAt === receipt.versionAt);
    change.writeAt = write?.at ?? null;
    const api = accepted.api.find(row => matches(row) && row.versionAt
      && (!write || (row.provenance === "supabase" && row.at >= write.at && row.versionAt === write.versionAt)));
    change.apiAt = api?.at ?? null;
    change.apiProvenance = api?.provenance ?? null;
    const browserApi = api && accepted.api.find(row => row.via === "browser" && matches(row)
      && row.versionAt === api.versionAt && row.provenance === api.provenance);
    const dom = browserApi && api && accepted.dom.find(row => row.via === "browser" && matches(row)
      && row.at >= browserApi.at && row.at >= api.at && row.versionAt === browserApi.versionAt
      && row.provenance === browserApi.provenance);
    change.domAt = dom?.at ?? null;
  }
  const totals = Object.fromEntries(stages.map(stage => [stage, accepted[stage].length])) as Record<LiveStage, number>;
  const latenciesMs = Object.fromEntries(segments.map(([from, to]) => [
    `${from} → ${to}`, distribution(changes.flatMap(change => usableLatency(change[from], change[to]) ?? [])),
  ]));
  const source = last.source;
  const active = isActiveLiveScore(source);
  const current = changes.at(-1);
  const freshness = Object.fromEntries(stages.map(stage => {
    const row = last[stage];
    const currentScore = source && row && sameLiveScore(source, row);
    const observedAt = stage === "source" ? (row && row.ageSeconds != null
      ? new Date(Date.parse(row.at) - row.ageSeconds * 1000).toISOString() : row?.at)
      : stage === "api" ? (currentScore && current?.apiAt ? row?.versionAt : null)
        : stage === "dom" ? (currentScore && current?.domAt ? row?.at : null)
          : current?.[stage === "receipt" ? "receiptAt" : "writeAt"];
    return [stage, assessSportAge(active ? "LIVE" : "NS", observedAt, now)];
  }));
  const findings = Object.entries(freshness).flatMap(([stage, value]) =>
    value.state === "delayed" || value.state === "unavailable"
      ? [sportFinding(value.state, `${identity.provider}/${identity.competition}/${identity.matchId}/${stage}`)] : []);
  for (const change of changes) {
    const duration = usableLatency(change.sourcePublishedAt, change.domAt);
    if (!change.initial && isActiveLiveScore(change) && duration !== null && duration > SPORT_STALE_MS) {
      findings.push({ code: "live_propagation_delayed",
        source: `${identity.provider}/${identity.competition}/${identity.matchId}`,
        note: `First scoreboard sighting was ${duration} ms after publication at ${change.sourcePublishedAt}.` });
    }
  }
  return { identity, last, changes, totals, rejected, latenciesMs, freshness, findings };
}

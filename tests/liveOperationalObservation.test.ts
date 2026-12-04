import assert from "node:assert/strict";
import test from "node:test";
import { parseLivePlan, readAuditArtifacts, runLiveAudit } from "../lib/liveAudit";
import { distribution, evaluateLiveEvidence, readImportAttempt, readMonitorRun, summarizeMonitorRuns,
  type LiveIdentity, type LiveReading, type LiveStage } from "../lib/liveHealth";

const start = Date.parse("2026-12-04T15:00:00.000Z");
const at = (seconds: number) => new Date(start + seconds * 1000).toISOString();
const now = start + 300_000;
const identity: LiveIdentity = {provider: "sample", eventId: "evt-1", matchId: 123, competition: "fr-top14",
  edition: "2026/2027", discipline: "rugby-union", home: "toulouse", away: "castres"};

function reading(stage: LiveStage, observed: number, version: number | null, homeScore: number, extra: Partial<LiveReading> = {}): LiveReading {
  return { ...identity, stage, at: at(observed), versionAt: version === null ? null : at(version),
    status: "LIVE", homeScore, awayScore: 0,
    ...(["api", "dom"].includes(stage) ? {via: "browser", provenance: "supabase"} as const : {}),
    ...extra };
}

test("ordered evidence follows a corrected score, ignores stale cache and preserves the last LIVE until explicit FT", () => {
  const observations = [
    reading("source", 1, 1, 0, {publishedAt: at(1)}),
    reading("api", 4, 2, 0, {ageSeconds: null, cfCacheStatus: null}),
    reading("dom", 5, 2, 0),
    reading("source", 40, 20, 10, {publishedAt: at(20)}),
    reading("receipt", 25, 20, 10),
    reading("write", 26, 20, 10),
    reading("api", 42, 20, 10),
    reading("dom", 45, 20, 10),
    reading("source", 50, 48, 99, {edition: "2025/2026"}),
    reading("source", 70, 60, 7),
    reading("api", 73, 63, 7),
    reading("dom", 75, 63, 7),
    reading("api", 77, 20, 10, {ageSeconds: 30, cfCacheStatus: "HIT"}),
    reading("source", 80, 20, 10, {ageSeconds: 60, cfCacheStatus: "HIT"}),
    reading("source", 85, null, 20),
    reading("source", 90, 88, 7, {status: "HT"}),
    reading("source", 110, 100, 7, {status: "FT"}),
    reading("source", 125, 121, 7),
  ];
  const report = evaluateLiveEvidence(identity, [...observations].reverse(), now);
  assert.deepEqual(report.changes.map(row => [row.status, row.homeScore]), [["LIVE", 0], ["LIVE", 10], ["LIVE", 7], ["HT", 7], ["FT", 7]]);
  assert.deepEqual(report.changes.slice(0, 3).map(c => [c.sourcePublishedAt, c.sourceFirstSeenAt, c.receiptAt, c.writeAt, c.apiAt, c.domAt]), [
    [at(1), at(1), null, null, at(4), at(5)],
    [at(20), at(40), at(25), at(26), at(42), at(45)],
    [null, at(70), null, null, at(73), at(75)],
  ]);
  assert.equal(report.latenciesMs["writeAt → apiAt"].n, 1);
  assert.equal(report.latenciesMs["sourcePublishedAt → domAt"].n, 2);
  assert.equal(report.rejected.filter(r => r.reason === "stale_or_conflicting_version").length, 4);
  const beforeFinal = evaluateLiveEvidence(identity, observations.filter(r => r.at < at(110)), start + 109_000);
  assert.equal(beforeFinal.last.source?.status, "HT");
  assert.equal(beforeFinal.last.api?.homeScore, 7);
  assert.equal(beforeFinal.freshness.api.state, "unavailable");
});

test("a repeated score cannot bind an earlier API version or unrelated write to the returning score", () => {
  const report = evaluateLiveEvidence(identity, [
    reading("source", 10, 10, 0), reading("source", 40, 35, 7), reading("source", 70, 65, 0),
    reading("api", 71, 11, 0), reading("dom", 72, 11, 0),
    reading("write", 74, 65, 0, {home: "lyon"}),
    reading("receipt", 75, 75, 7, {eventId: "evt-2"}),
    reading("api", 79, 79, 0), reading("dom", 80, 79, 0),
  ], now);
  assert.equal(report.changes[2].apiAt, at(79));
  assert.equal(report.changes[2].domAt, at(80));
  assert.equal(report.changes[2].writeAt, null);
});

test("monitor cadence retains idle runs and deduplicates probes independently of each provider's failures", () => {
  const monitor = (scheduled: number, status: string, slug = "fr-top14") => readMonitorRun({
    scheduledAt: at(scheduled), finishedAt: at(scheduled + 1), status,
    sources: status === "idle" ? [] : [{slug, status, matches: status === "observed" ? 1 : 0,
      active: status === "observed" ? 1 : 0, attempts: 1, lastValidObservedAt: at(1), changedMatches: 0}],
  }, now)!;
  const first = monitor(1, "failed"), second = monitor(61, "failed"), idle = monitor(121, "idle");
  const other = readImportAttempt({source: "flashscore", competition: "fr-top14", startedAt: at(62), finishedAt: at(63),
    rows: 0, ok: false, exitCode: 0}, now)!;
  const repeated = summarizeMonitorRuns([first, second, second, idle], [other], now);
  assert.equal(repeated.cloudflareRuns, 3);
  assert.equal(repeated.cloudflareIntervalsMs.n, 2);
  assert.equal(repeated.cloudflareIntervalsMs.p50, 60_000);
  assert.equal(repeated.providers.find(run => run.provider === "lnr")?.consecutiveFailures, 2);
  assert.deepEqual(repeated.findings.map(f => f.code), ["live_provider_repeated_failure"]);
  const recovered = summarizeMonitorRuns([first, second, idle, monitor(181, "observed")], [other], now);
  assert.equal(recovered.providers.find(run => run.provider === "lnr")?.consecutiveFailures, 0);
  assert.deepEqual(recovered.findings.map(f => f.code), ["live_evidence_delayed"]);
  assert.deepEqual(summarizeMonitorRuns([idle, idle], [], now).cloudflareIntervalsMs, distribution([]));
});

test("plan validation rejects out-of-budget parameters, duplicate IDs and crossing observation modes", async () => {
  const local = new URL("http://127.0.0.1:3000");
  const example = {mode: "replay", deadline: at(100), requestBudget: 50,
    intervalSeconds: {source: 30, api: 10, dom: 15, idle: 60}, matches: []};
  for (const patch of [
    {requestBudget: 0}, {requestBudget: 10001}, {deadline: at(-1)}, {deadline: at(8 * 3600 + 1)}, {mode: "public"},
    {intervalSeconds: {...example.intervalSeconds, source: 29}},
    {intervalSeconds: {...example.intervalSeconds, dom: 16}},
    {intervalSeconds: {...example.intervalSeconds, idle: 15}},
    {matches: [1, 2, 3, 4]},
  ]) assert.throws(() => parseLivePlan({...example, ...patch}, local, start));
  const known = {identity, window: {from: at(0), to: at(50)}, sourceFormat: "json", liveUrl: local.href, apiEventUrl: local.href};
  assert.throws(() => parseLivePlan({...example, matches: [known, known]}, local, start));
  assert.throws(() => parseLivePlan({...example, matches: [{...known, liveUrl: "https://example.org"}]}, local, start));
  const report = await runLiveAudit(parseLivePlan(example, local, start), now => readAuditArtifacts([], now));
  assert.equal(report.requests.used, 0);
  assert.equal(report.realObservation.state, "pending");
  assert.ok(report.realObservation.reasons.includes("No confirmed activity in the observed windows."));
});

test("a write links only the same version from Supabase and a browser response that reached the scoreboard", () => {
  const observations = [
    reading("source", 5, 5, 0),
    reading("source", 22, 20, 5, {publishedAt: at(20)}),
    reading("receipt", 23, 21, 5),
    reading("write", 25, 21, 5),
    reading("api", 26, 21, 5, {provenance: "snapshot", via: "audit"}),
    reading("dom", 27, null, 5, {via: undefined}),
    reading("api", 28, 21, 5, {provenance: "supabase", via: "audit"}),
    reading("dom", 29, 21, 5, {via: undefined}),
    reading("api", 30, 21, 5, {provenance: "supabase", via: "browser"}),
    reading("dom", 31, 21, 5, {via: "browser", provenance: "supabase"}),
  ];
  const report = evaluateLiveEvidence(identity, observations, now);
  const change = report.changes[1];
  assert.equal(change.apiAt, at(28));
  assert.equal(change.domAt, at(31));
  for (const versionAt of [null, at(20), at(24)]) {
    const other = evaluateLiveEvidence(identity, [
      ...observations.slice(0, 4),
      reading("api", 30, null, 5, {versionAt, provenance: "supabase", via: "browser"}),
      reading("dom", 31, null, 5, {versionAt, via: "browser", provenance: "supabase"}),
    ], now);
    assert.equal(other.changes[1].apiAt, null);
    assert.equal(other.changes[1].domAt, null);
  }
});

test("an unsuccessful shadow read keeps known LIVE activity and its last receipt time", () => {
  const observed = readMonitorRun({scheduledAt: at(0), finishedAt: at(4), status: "observed", sources: [
    {slug: "fr-top14", status: "observed", matches: 7, active: 1, attempts: 1, lastValidObservedAt: at(3), changedMatches: 0},
  ]}, now)!;
  const failed = readMonitorRun({scheduledAt: at(61), finishedAt: at(65), status: "failed", sources: [
    {slug: "fr-top14", status: "failed", matches: 0, active: 0, attempts: 1, lastValidObservedAt: at(3)},
  ]}, now)!;
  const report = summarizeMonitorRuns([failed, observed], [], now);
  assert.equal(report.freshness[0]?.state, "delayed");
  assert.equal(report.freshness[0]?.active, 1);
});

test("scoreboard propagation alerts only for published active changes above the delay boundary", () => {
  for (const duration of [119_999, 120_000, 120_001, 180_000]) {
    const displayed = new Date(start + 20_000 + duration).toISOString();
    for (const hasPublication of [false, true]) {
      const report = evaluateLiveEvidence(identity, [
        reading("source", 1, 1, 0),
        reading("source", 21, 20, 7, {publishedAt: hasPublication ? at(20) : null}),
        reading("api", 24, 23, 7),
        reading("dom", 0, 23, 7, {at: displayed}),
      ], now);
      assert.equal(report.findings.some(row => row.code === "live_propagation_delayed"), hasPublication && duration > 120_000);
      assert.equal(report.latenciesMs["sourcePublishedAt → domAt"].n, Number(hasPublication));
    }
  }
});

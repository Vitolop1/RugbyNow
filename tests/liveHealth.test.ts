import assert from "node:assert/strict";
import test from "node:test";
import { assessLiveMonitor, LIVE_MONITOR_STALE_MS } from "../lib/liveHealth";

const now = Date.parse("2026-11-30T10:00:00.000Z");
const idle = {
  mode: "shadow",
  writesResults: false,
  finishedAt: "2026-11-30T10:00:00.000Z",
  status: "idle",
  sources: [],
};
const observed = { slug: "fr-top14", status: "observed", matches: 7, active: 1 };
const failed = { slug: "fr-pro-d2", status: "failed", matches: 0, active: 0 };

test("AC1/AC2: an idle monitor exposes separate health without verifying production", () => {
  assert.equal(LIVE_MONITOR_STALE_MS, 180000);
  assert.deepEqual(assessLiveMonitor({ report: idle, now }), {
    delayed: false,
    health: {
      scheduler: { state: "healthy", reason: "recent", checkedAt: idle.finishedAt, ageMs: 0 },
      source: { state: "idle", reason: "no-sources-read", observedSources: 0, failedSources: 0, matches: 0, active: 0 },
      production: { state: "not-verified", reason: "shadow-monitor" },
    },
  });
});

test("AC3: source observations and failures remain distinct from the scheduler", () => {
  const cases = [
    { status: "observed", sources: [observed], state: "observed", reason: "source-read", observedSources: 1, failedSources: 0, matches: 7, active: 1 },
    { status: "failed", sources: [failed], state: "failed", reason: "source-failed", observedSources: 0, failedSources: 1, matches: 0, active: 0 },
    { status: "failed", sources: [observed, failed], state: "failed", reason: "source-failed", observedSources: 1, failedSources: 1, matches: 7, active: 1 },
  ];
  for (const { status, sources, ...expected } of cases) {
    const result = assessLiveMonitor({ report: { ...idle, status, sources }, now });
    assert.deepEqual(result.health.source, expected);
    assert.equal(result.health.scheduler.state, "healthy");
    assert.equal(result.delayed, false, "legacy delayed measures heartbeat only");
    assert.equal(result.health.production.state, "not-verified");
  }
});

test("AC4: the three-minute boundary is inclusive and older source reports are stale", () => {
  const report = { ...idle, status: "observed", sources: [observed] };
  const boundary = assessLiveMonitor({ report, now: now + 180000 });
  assert.equal(boundary.delayed, false);
  assert.equal(boundary.health.scheduler.state, "healthy");
  assert.equal(boundary.health.source.state, "observed");
  const older = assessLiveMonitor({ report, now: now + 180001 });
  assert.equal(older.delayed, true);
  assert.deepEqual(older.health.scheduler, { state: "stalled", reason: "stalled", checkedAt: idle.finishedAt, ageMs: 180001 });
  assert.deepEqual(older.health.source, { state: "stale", reason: "stale-report", observedSources: 1, failedSources: 0, matches: 7, active: 1 });
});

test("AC5: missing, invalid, normalized-impossible and future times cannot imply health", () => {
  for (const finishedAt of [undefined, null, "", "yesterday", "2026", "2026-02-30T10:00:00.000Z", "2026-11-30T10:00:00Z", 1796032800000]) {
    const result = assessLiveMonitor({ report: { ...idle, finishedAt }, now });
    assert.equal(result.delayed, true, String(finishedAt));
    assert.equal(result.health.scheduler.state, "unavailable");
    assert.equal(result.health.scheduler.checkedAt, null);
    assert.equal(result.health.scheduler.ageMs, null);
    assert.equal(result.health.source.state, "unavailable");
  }
  const future = assessLiveMonitor({ report: idle, now: now - 1 });
  assert.equal(future.health.scheduler.reason, "future-timestamp");
  assert.equal(future.health.scheduler.checkedAt, idle.finishedAt);
  assert.equal(future.health.scheduler.ageMs, null);
  for (const clock of [NaN, Infinity, -1, 0.5, Number.MAX_SAFE_INTEGER + 1]) {
    assert.deepEqual(assessLiveMonitor({ report: idle, now: clock }).health.scheduler, {
      state: "unavailable", reason: "invalid-clock", checkedAt: null, ageMs: null,
    });
  }
});

test("AC6: malformed or contradictory reports never claim a successful source read", () => {
  const malformed: unknown[] = [
    null, [], "invalid", 3, {},
    { ...idle, sources: null },
    { ...idle, sources: [observed] },
    { ...idle, status: "observed", sources: [] },
    { ...idle, status: "observed", sources: [failed] },
    { ...idle, status: "failed", sources: [observed] },
    { ...idle, status: "observed", sources: [observed, observed] },
    { ...idle, status: "observed", sources: [{ ...observed, active: 8 }] },
    { ...idle, status: "observed", sources: [{ ...observed, matches: 1.5 }] },
    { ...idle, status: "observed", sources: [{ ...observed, slug: " " }] },
    { ...idle, status: "failed", sources: [{ ...failed, matches: 1 }] },
  ];
  for (const report of malformed) {
    assert.deepEqual(assessLiveMonitor({ report, now }).health.source, {
      state: "unavailable", reason: "invalid-report", observedSources: 0, failedSources: 0, matches: 0, active: 0,
    });
  }
});

test("AC6: arbitrary production claims do not prove results and inputs remain unchanged", () => {
  const sources = Object.freeze([Object.freeze({ ...observed })]);
  const report = Object.freeze({ ...idle, mode: "production", writesResults: true, status: "observed", sources });
  const before = JSON.stringify(report);
  const result = assessLiveMonitor({ report, now });
  assert.deepEqual(result.health.production, { state: "not-verified", reason: "no-production-evidence" });
  assert.equal(JSON.stringify(report), before);
});

import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
const formalRequire = createRequire(`${process.cwd()}/tests/formal-runtime.cjs`);
formalRequire("tsx/cjs");
const { assessLiveMonitor, assessSportAge, readScoreVersion } = formalRequire("../lib/liveHealth.ts") as typeof import("../lib/liveHealth");

test("finite grid: clock validity, source truth and production non-verification remain independent", () => {
  const stamp = "2026-11-30T10:00:00.000Z";
  const base = Date.parse(stamp);
  const ages = [-86400000, -1, 0, 1, 179999, 180000, 180001, 360000, 86400000];
  const observed = { slug: "fr-top14", status: "observed", matches: 7, active: 1 };
  const failed = { slug: "fr-pro-d2", status: "failed", matches: 0, active: 0 };
  const runs = [
    { status: "idle", sources: [], valid: true, fresh: "idle" },
    { status: "observed", sources: [observed], valid: true, fresh: "observed" },
    { status: "failed", sources: [failed], valid: true, fresh: "failed" },
    { status: "failed", sources: [observed, failed], valid: true, fresh: "failed" },
    { status: "idle", sources: [observed], valid: false, fresh: "unavailable" },
    { status: "observed", sources: [observed, observed], valid: false, fresh: "unavailable" },
    { status: "observed", sources: [{ ...observed, active: -1 }], valid: false, fresh: "unavailable" },
  ];
  const claims = [
    { mode: "shadow", writesResults: false },
    { mode: "production", writesResults: true },
    { mode: "production", writesResults: false },
    { mode: "unknown", writesResults: true },
  ];
  let worlds = 0;
  for (const age of ages) for (const run of runs) for (const claim of claims) {
    const report = { ...claim, finishedAt: stamp, status: run.status, sources: run.sources };
    const before = JSON.stringify(report);
    const result = assessLiveMonitor({ report, now: base + age });
    const scheduler = age < 0 ? "unavailable" : age > 180000 ? "stalled" : "healthy";
    assert.equal(result.health.scheduler.state, scheduler);
    assert.equal(result.delayed, scheduler !== "healthy");
    const source = !run.valid || age < 0 ? "unavailable" : age > 180000 ? "stale" : run.fresh;
    assert.equal(result.health.source.state, source);
    assert.equal(result.health.production.state, "not-verified");
    assert.equal(result.health.production.reason, claim.mode === "shadow" || claim.writesResults === false ? "shadow-monitor" : "no-production-evidence");
    assert.equal(JSON.stringify(report), before);
    worlds++;
  }
  assert.equal(worlds, 252);
});

test("active sporting freshness is independent of the heartbeat across the threshold grid", () => {
  const now = Date.parse("2026-12-04T15:00:00.000Z");
  for (const status of ["LIVE", "HT", "NS", "FT", "postponed", "suspended", "CANC"]) {
    for (const offset of [-1, 0, 119999, 120000, 120001, 179999, 180000, 180001]) {
      const timestamp = new Date(now - offset).toISOString();
      const assessment = assessSportAge(status, timestamp, now);
      assert.equal(assessment.ageMs, offset < 0 ? null : offset);
      assert.equal(assessment.state, ["LIVE", "HT"].includes(status)
        ? offset < 0 ? "unavailable" : offset > 120000 ? "delayed" : "recent"
        : "inactive");
    }
  }
  for (const value of [undefined, null, "2026-02-30T00:00:00.000Z", 0, "2026-12-04"]) {
    assert.deepEqual(assessSportAge("HT", value, now), {ageMs: null, state: "unavailable"});
  }
});

test("the score version grid accepts exact UTC instants without normalizing malformed inputs", () => {
  const now = Date.parse("2026-12-04T15:00:01.000Z");
  const seconds = "2026-12-04T15:00:00";
  for (const zone of ["Z", "+00:00", "-00:00", "+01:00", ""]) {
    for (const [fraction, canonical] of [["", ".000"], [".1", ".100"], [".123", ".123"],
      [".123000", ".123"], [".123456", null], [".1230000", null]] as const) {
      assert.equal(readScoreVersion(seconds + fraction + zone, now),
        canonical && (zone === "Z" || zone === "+00:00") ? seconds + canonical + "Z" : null);
    }
  }
  for (const value of ["2026", "2026-02-30T00:00:00Z", "2026-12-04T15:00:02Z", null]) {
    assert.equal(readScoreVersion(value, now), null);
  }
});

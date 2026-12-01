import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
const formalRequire = createRequire(`${process.cwd()}/tests/formal-runtime.cjs`);
formalRequire("tsx/cjs");
const { assessLiveMonitor } = formalRequire("../lib/liveHealth.ts") as typeof import("../lib/liveHealth");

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

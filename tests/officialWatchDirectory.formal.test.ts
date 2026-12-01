import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
const formalRequire = createRequire(`${process.cwd()}/tests/formal-runtime.cjs`);
formalRequire("tsx/cjs");
const { getOfficialWatchDirectory } = formalRequire("../lib/officialWatchDirectory.ts") as typeof import("../lib/officialWatchDirectory");

test("formal country grid: directory membership never confirms availability or leaks another regional audience", () => {
  const known: Record<string, string> = { AR: "disney-plus-ar", FR: "canal-plus-fr", GB: "tnt-sports-gb", US: "peacock-us", IT: "now-it" };
  const globalIds = ["rugbypass-tv", "rugby-europe-tv", "six-nations-watch"];
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  for (const a of alphabet) for (const b of alphabet) for (const country of [`${a}${b}`, `${a}${b}`.toLowerCase(), ` ${a}${b} `]) {
    const entries = getOfficialWatchDirectory(country);
    const regionalId = known[country.trim().toUpperCase()];
    assert.deepEqual(entries.map(entry => entry.id), regionalId ? [regionalId, ...globalIds] : globalIds);
    assert.ok(entries.every(entry => entry.matchAvailability === "unverified"));
    assert.equal(new Set(entries.map(entry => entry.id)).size, entries.length);
    assert.ok(entries.every(entry => !("providerIds" in entry) && !("startsAt" in entry)));
  }
});

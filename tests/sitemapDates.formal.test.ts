import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
const formalRequire = createRequire(`${process.cwd()}/tests/formal-runtime.cjs`);
formalRequire("tsx/cjs");
const { sitemapDateFields } = formalRequire("../lib/sitemapDates.ts") as typeof import("../lib/sitemapDates");

test("AC3 formal grid: preserve known UTC edits and omit invalid rollover dates", () => {
  const monthDays = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  for (const year of [1900, 2000, 2026, 2028, 2100, 2400]) {
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    for (let month = 1; month <= 12; month++) for (let day = 1; day <= 32; day++) {
      const value = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}T12:34:56Z`;
      const valid = day <= monthDays[month - 1] + (month === 2 && leap ? 1 : 0);
      assert.deepEqual(sitemapDateFields({modifiedAt: value}), valid ? {lastModified: value.replace("Z", ".000Z")} : {}, value);
    }
  }
});

test("formal timestamp grid: no fallback clock, partial dates, offsets or out-of-range times", () => {
  for (const invalid of [undefined, null, "", "2026-10-21", " 2026-10-21T12:00:00Z", "2026-10-21T12:00:00Z ", "2026-10-21T12:00:00", "2026-10-21T12:00:00+00:00", "2026-13-01T12:00:00Z", "2026-00-01T12:00:00Z", "2026-10-00T12:00:00Z", "2026-10-21T24:00:00Z", "2026-10-21T23:60:00Z", "2026-10-21T23:59:60Z", "2026-10-21T12:00:00.1234Z", "not-a-date"]) {
    assert.deepEqual(sitemapDateFields({modifiedAt: invalid, observedAt: "2026-11-30T12:00:00Z"}), {});
  }
  for (const fraction of ["", ".1", ".12", ".123"]) {
    const value = `2026-10-21T12:00:00${fraction}Z`;
    assert.equal(sitemapDateFields({modifiedAt: value}).lastModified, new Date(value).toISOString());
  }
  assert.deepEqual(sitemapDateFields({observedAt: "2026-11-30T12:00:00Z"}), {});
});

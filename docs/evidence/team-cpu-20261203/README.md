# Team calendar CPU repair — issue120

Defect: team rendering resolves full official calendars with repeated snapshot and observation Array.find scans. The production dashboard (existing authenticated UI, all versions, last24h) showed487 Exceeded CPU Time Limits and0 Exceeded Memory; logs/traces were disabled. This establishes the failure category, not a per-Ray stack trace or attribution of every historical failure to this code.

Not caught because: fixture correctness suites checked rows and scores, without bounding repeated joins. New tests/calendarCpu.test.ts reproduced867091 snapshot-row visits for2101 rows and180239 observation ID reads. Both assertions failed on the original code and pass after first-match indexes. No test threshold based on noisy wall-clock timing is imposed.

Native local comparison: fixed clock, same bundled snapshot, ten team/discipline payloads and all LNR/URBA/World Cup calendars are byte-identical (SHA2569b423b277fba92b9e4cc4a4750bb0b895bbf1ad30e17cc130455a43a0ca04c05). Sixty warm Argentina calculations: baseline p50 4.48ms,p90 10.12ms; optimized p50 1.70ms,p90 2.18ms. These are local measurements, not production timings or proof that the individual historical Ray ID cannot recur.

No Story: internal performance repair of the existing team-upcoming-fixtures journey. PDD lint/code scenarios/prove, native regressions, packaged-Worker checks and independent mutation/review apply. No limits, providers, paid services, databases, source records or source precedence are changed. Caller observations remain fresh and first-match precedence remains identical. CPU profiles and full payload parity receipts remain private under .local-qa.

Global source ESLint reports16 errors in unchanged legacy files (React effect/ref patterns, generated-worker TS comments and a pre-existing test construction). None of those paths is edited by this repair. That run remains FAILED in global-source-lint-failed.log; it is not reported as green. The five changed calendar/test files are checked separately. The existing PDD/CI gates remain intact; no rules or tests are disabled.

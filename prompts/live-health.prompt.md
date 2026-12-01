# Live monitor health

## Dependencies

None.

Owns `lib/liveHealth.ts` in full. This module explains the observation monitor's
health without claiming that a scheduler heartbeat proves production scores.

## Domain decisions

- The clock is an explicit input, in integer milliseconds since Unix epoch.
  No current-time, network, database, storage, logging or mutation effects occur.
- Preserve the existing 180000 ms heartbeat threshold. This is the local monitor
  convention in `custom-worker.ts`, not a guarantee of provider latency.
  Age exactly 180000 ms is healthy; an older heartbeat is stalled.
- Only canonical UTC timestamps with milliseconds (`Date.toISOString()` form)
  are accepted. Missing, invalid and future times cannot imply health. Any
  future timestamp is unavailable: clock skew is unknown, not proof of freshness.
- Scheduler execution, source observation and production verification are
  independent facts. `observed` means that this monitor read a source during
  the reported run; it does not measure event-to-screen latency or score truth.
- This endpoint has no evidence from the production importer or screen. Its
  production state is always `not-verified`, even for a report claiming
  `writesResults: true`. A shadow/idle report never verifies production results.
- Reports are untrusted JSON. Validate their structure before counting reads.
  Source counts are nonnegative safe integers, active <= matches. Duplicate
  slugs, contradictory run status and malformed source rows are unavailable.
- Never alter the supplied report or any match state, clock or score.

## Public contract

Export `LIVE_MONITOR_STALE_MS = 180000` and
`assessLiveMonitor(input: { report: unknown; now: number }): LiveMonitorAssessment`.
`report` is an open JSON object. Relevant fields: optional `mode` and
`writesResults`; `finishedAt` string; `status: "idle" | "observed" | "failed"`;
`sources` array of open objects with `slug` nonempty string,
`status: "observed" | "failed"`, `matches` integer and `active` integer.
Failed sources require zero matches/active; observed sources require matches > 0.
An idle run requires zero sources; observed requires observed sources and zero
failed sources; failed requires at least one failed source.

Return exactly `{ delayed, health: { scheduler, source, production } }`:

- `delayed` boolean, true unless scheduler state is healthy. This preserves the
  legacy meaning: heartbeat age only, not overall source or production health.
- `scheduler`: `{ state, reason, checkedAt, ageMs }`. State is `healthy`,
  `stalled` or `unavailable`. Reason is `recent`, `stalled`,
  `missing-timestamp`, `invalid-timestamp`, `future-timestamp` or `invalid-clock`.
  checkedAt is the valid canonical timestamp or null; ageMs is an integer >= 0
  or null when it cannot be trusted. A future valid timestamp is retained in
  checkedAt, with null ageMs. Invalid now (not a nonnegative safe integer)
  takes priority and yields invalid-clock, null checkedAt and null ageMs.
- `source`: `{ state, reason, observedSources, failedSources, matches, active }`.
  State is `idle`, `observed`, `failed`, `stale` or `unavailable`; reason is
  `no-sources-read`, `source-read`, `source-failed`, `stale-report`,
  `invalid-report` or `untrusted-time`. Counts sum validated source rows.
  Invalid report gives unavailable/invalid-report and four zero counts.
  For a valid report, unavailable scheduler gives unavailable/untrusted-time;
  stalled scheduler gives stale/stale-report; healthy scheduler gives the run
  status with its matching reason. Preserve validated counts on time failures.
- `production`: `{ state: "not-verified", reason }`, where reason is
  `shadow-monitor` if mode is exactly `shadow` or writesResults is exactly false,
  otherwise `no-production-evidence`.

## HTTP integration (unowned Worker wiring)

GET `/api/live-monitor` keeps `report` and `delayed` and adds `health` from this
assessment. Preserve the stored JSON as `report`. Missing objects, invalid JSON
or R2 read errors become report null and a usable unavailable response. Keep
Cache-Control no-store and the existing GET-only behavior (405 plus Allow GET).
Do not change the scheduled collector, write scores, or call a provider here.

## Verification

Story: [live-health](../user_stories/live-health.md).
Native examples cover all Story criteria. A finite grid imports the real module
and covers statuses, timing boundaries, invalid JSON values and forged evidence.
Root verification exercises the real local Worker HTTP route separately.

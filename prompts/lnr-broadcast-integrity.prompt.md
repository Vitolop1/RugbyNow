# LNR broadcast schedule and safe round replacement

Owns `lib/lnrBroadcastIntegrity.ts` in full. Legacy parser, lookup and CLI wiring remain unowned.

## Purpose

Keep official French broadcast listings tied to the scheduled fixture. An observed first-period start is not a scheduled kickoff. A complete source round with no confirmed channels withdraws its old confirmations; a failed extraction does not.

## Domain decisions

- R1: Only LNR Pro D2 and Top 14 French listings are in scope. No country, broadcaster or fixture rights are inferred from competition membership.
- R2: Scheduled kickoff comes from the source's displayed `date` (`DD/MM`), displayed `time` (`HhMM` or `HHhMM`), explicit consecutive-year edition (`YYYY-YYYY`) and the documented `Europe/Paris` calendar. July-December belongs to the first edition year; January-June to the second, matching the existing LNR calendar adapter. Timer values are never inputs to schedule resolution.
- R3: Missing/blank date or time yields `null`. Nonempty malformed values, impossible calendar days, invalid hours/minutes or invalid editions throw `Error` before producing a schedule. Whitespace around a source value is ignored. Year values are four digits with the second year exactly one greater than the first.
- R4: Convert the scheduled wall time to its exact UTC ISO instant, including Paris daylight saving. A nonexistent or ambiguous Paris wall time yields `null`; do not pick an offset arbitrarily. Seconds and milliseconds in the scheduled result are zero.
- R5: Only a complete validated source round may reach replacement. Its metadata exists even when every match is postponed, lacks a channel or lacks a published schedule. Before filtering any listings, the parser validates source domains, edition, round, unique fixture IDs and coverage of all 14/16 unique exact team identities in the seven/eight-match round. A repeated club or missing club invalidates the whole extraction, even when the match count is correct. Non-array channel data or a non-boolean postponement flag is malformed evidence, not a withdrawal. Optional absent fields remain allowed; an explicitly null channel value or postponement flag is malformed.
- R6: Replace French confirmations only for the identified competition, edition and round, including when the incoming list is empty. Preserve other countries, rounds, editions and competitions. Never mutate either input. Failed validation throws before any output; the CLI performs no write on extraction or validation failure.
- R7: Every incoming listing must belong to the metadata's official origin, edition and round, have country `FR`, a unique nonempty ID, a finite kickoff instant and at least one provider. Reject mismatches rather than partially replacing a round. The parser owns the exact team/channel mapping; this module does not broaden aliases.
- R8: Return a new array sorted by `startsAt`, then `id`, ascending. Existing persisted JSON is not repaired by guessing scheduled times. No timestamp tolerance, live result, score, clock, external request or filesystem write belongs to this module.

## Public contract

`getScheduledLnrKickoff(input): string | null`

`input` is an object with `season: string`, `date?: string | null`, `time?: string | null`. The edition must pass R3 even if date/time is missing. It returns an ISO-8601 UTC instant or `null` under R3-R4 and throws `Error` for invalid nonempty source data.

`replaceLnrBroadcastRound(previous, round): ConfirmedMatchBroadcast[]`

- `previous` is a readonly array of `ConfirmedMatchBroadcast` records.
- `round` contains `competitionSlug: "fr-pro-d2" | "fr-top14"`, `season: string`, `round: positive integer`, and `listings: ConfirmedMatchBroadcast[]`.
- `ConfirmedMatchBroadcast` contains `id`, `competitionSlug`, `season`, `home`, `away`, `startsAt`, `country`, `sourceName`, `sourceUrl`, `checkedAt` (all strings), plus `providerIds` (array of known provider ID strings, mapped by the legacy parser).
- Origins are exactly `https://prod2.lnr.fr` or `https://top14.lnr.fr` for the corresponding competition. Fixture URL paths have `/feuille-de-match/YYYY-YYYY/jN/ID-...`.
- A previous record is removed only when its country is `FR` and its competition, season and official fixture URL identify the requested round. Other records are retained.
- Incoming listings are validated under R7 before selecting previous rows. An empty incoming list is valid for validated round metadata.
- Return the new combined array under R6-R8. Throw `Error` on invalid round metadata or incoming listings; neither input changes.

## Dependencies

None. The module has no runtime peer prompt dependencies. Legacy record types and source parsing are described above.

## Integration boundaries

`parseLnrBroadcastRound` in `lib/lnrBroadcasts.ts` validates the full source round, uses `getScheduledLnrKickoff` and returns metadata plus confirmed listings. Its existing `parseLnrProD2Broadcasts` export remains a listing-only compatibility wrapper.

`scripts/update-match-broadcasts.ts` reads a source or local file, parses the round, calls `replaceLnrBroadcastRound`, and only then performs its existing temporary-file/rename write. Failed source reads and invalid payloads retain the original file. `getConfirmedMatchBroadcasts` keeps exact kickoff/country/team matching.

## Verification

- Native regression: scheduled 22/10/2026 21h00 Paris vs observed 21:04:18 returns 19:00Z and resolves the exact Montauban-Oyonnax FR listing.
- Missing/invalid/ambiguous schedules never borrow timer values or confirm another fixture/country.
- Native round replacement cases cover empty valid round, malformed/incomplete source, distinct round/edition/competition, input immutability and duplicate listing refusal.
- Tier 1 finite grids call the production functions for Paris DST boundaries, season-year inference and replacement preservation. No network or database is required.

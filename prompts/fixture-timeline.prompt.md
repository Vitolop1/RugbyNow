# Recorded fixture timeline

Owns lib/fixtureTimeline.ts in full. Purpose: visitors find recorded upcoming rugby without searching individual dates. No network, database, current clock or mutation effects.

## Dependencies

None. Standard Intl/date operations provide deterministic formatting for explicit inputs.

## Domain decisions

- Input entries are an array of {id:string,date:string,startsAt:string|null,status:string,kind?:"match"|"show"}. date is a real ISO calendar day. A provided kickoff must be a valid instant; absent/invalid dates or instants are excluded rather than fabricated.
- buildFixtureTimeline({entries,fromDate,timeZone,mode,includeFromDate}) returns {groups:[{date:string,ids:string[]}],total:number}. mode defaults to upcoming and is upcoming/all/results; includeFromDate defaults true. Invalid reference day or timezone throws RangeError.
- Local day comes from a known kickoff in the explicit timezone, otherwise the published date remains a date. A date-only fixture never gains a made-up kickoff or timezone shift.
- Upcoming includes only match entries at/after fromDate (strictly after when includeFromDate=false), excluding FT/CANC. Source statuses and scores are never changed. A passed kickoff does not imply LIVE, FT or a result. A dated editorial match of unknown status can remain a recorded fixture; shows are excluded.
- All ignores the reference-day cutoff, while results includes only explicit FT entries. No edition or team merging occurs; adapters select the exact discipline/season before calling.
- Sort local days ascending and known kickoffs chronologically, unknown kickoff last within its day, then ID as a stable tie break. Deduplicate only repeated identical IDs, keeping their first eligible occurrence. Do not collapse different IDs by similar team names.
- Return all eligible IDs with no hidden row/day/horizon limit. UI may reveal complete day groups progressively with visible total and a load-more control; every returned fixture remains reachable. Never mutate the input.
- agendaSurfaceState({busy:boolean,error:boolean,visible:number,filtered:boolean}) returns ready when visible>0, otherwise error before loading before filtered before empty. Thus a failed/active request is never described as a genuinely empty day; existing matches remain visible while adapters show refresh/error notices separately.

## Verification

Native tests call the real module, including a finite grid over states, offsets/timezones, same-day ordering, unknown times, FT/CANC and duplicate IDs. Browser checks exercise home/team/competition wiring. Offline CLI adapter scripts/pdd-fixture-timeline.mjs executes this module; no hosted interpreter is needed.

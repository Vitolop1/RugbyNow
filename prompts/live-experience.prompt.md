# Recognize observed live rugby

Owns app/components/LiveStatusBadge.tsx and lib/livePresentation.ts in full. Brownfield adapters in agenda, teams, leagues and match center reuse it. Existing live-health owns polling and data freshness; sourceStatusDetail owns verified qualifiers. Never infer a live state or minute from kickoff/time elapsed. Story: user_stories/live-experience.md.

## Dependencies

See [agenda-stability](agenda-stability.prompt.md), [live-health](live-health.prompt.md) and existing dailyAgenda civil dates; no new services.

## Public contract

LiveStatusBadge receives state:string, label:string, lang:es|en|fr|it (default en for legacy callers). Only exact LIVE, HT, extra-time and shootout states render a badge. Every other state returns null, including after-extra-time and suspended. Render an inline red status badge with data-live-status equal to state, a decorative dot and a localized live label: EN VIVO / LIVE / EN DIRECT / IN DIRETTA. Preserve the caller's factual label after a separator unless it already contains the localized live phrase (case insensitive), avoiding duplicate live wording. The dot is hidden from assistive technology. No fetching, storage, invented state, minute or score. The shared brownfield dailyEntryState adapter treats after-extra-time and awarded qualifiers as FT; other explicit source qualifiers precede the raw state. This also keeps terminal source labels out of the live outline.

## Shared presentation contract

- isObservedLive(state:string):boolean recognizes exactly LIVE, HT, extra-time, shootout.
- observedMatchState(status:string,sourceUrl?:string|null):string preserves explicit FT/CANC first, then maps terminal after-extra-time/awarded qualifiers to FT and otherwise returns source qualifier or base status. Inactive source qualifiers cannot be turned into live by a stale base state.
- observedSourceLabel(status:string,sourceUrl:string|null|undefined,lang:es|en|fr|it):string|null preserves factual localized qualifiers, suppressing active qualifiers when the base observation is explicitly FT/CANC.
- liveMinuteLabel(label:string,state:string,minute:number|null|undefined):string appends an available nonnegative integer minute only for observed in-play states, including zero. Never infer or advance a clock.
- observedMatchReading<T>(current:T|undefined,incoming:T):T accepts rows with status:string,source_url?:string|null,updated_at?:string|null. Reuse preferNewerReading to reject older/missing timestamps when a known current timestamp exists. A terminal FT/CANC observation cannot reopen as active without a demonstrably newer incoming timestamp. Source corrections may lower scores. Merge only rows present in the current response by exact match id; do not carry fixtures from another query.
- Team polling is serialized, abortable, foreground-only, refreshes on focus/visibility, 15 seconds after an active observation and 60 seconds otherwise or after failures. Retain existing data on errors. League polling is serialized with the same visibility/abort controls and frequency selection. Preserve all season/round/date/discipline query parameters.

## Presentation and adapters

All callers pass their actual language. Team rows previously used text alone; now use this same observed badge with existing source qualifier precedence, a localized half-time label for HT and an available recorded minute including zero. Source-qualified pauses/finals must never acquire a badge because the base field was LIVE. Agenda rows and shared league/team rows containing the badge get a complete inset red outline without reflow; scores retain their readable tabular presentation. The pulse is subtle and disabled with reduced motion. Scope outlines to match rows, never the containing match-center article. Existing refresh/FT transition, delayed-data notices, preferences, highlights, shields and TV remain intact.

## Verification

Native rendered production-component tests cover all supported languages, exact allowed states, false-live negative cases and qualifier precedence through existing source tests. Real browser local observed-state fixtures are clearly labeled test doubles, never evidence of live production source speed. Read-only production checks report actual available states and observed freshness honestly. No database writes or paid providers. AC1/2/3/4/5 browser evidence is verify-live-experience.mjs within the owned full integration suite; native runtime receipts alone do not establish browser behavior. Completed penalties phrases must be parsed as terminal, never from a semifinal stage name.

<details>
<summary>Runtime interface</summary>

```json
{
  "kind": "partial",
  "status": "draft",
  "prose_sha256": "37c7e981270ef276354393fd425970bd1d1a96b4590571b080c2fb0f02199fa8",
  "limits": { "max_steps": 1, "max_model_calls": 1 },
  "entries": [
    {
      "operation": "main",
      "input_schema": {
        "type": "object",
        "properties": { "argv": { "type": "array", "items": { "type": "string" } } },
        "required": ["argv"],
        "additionalProperties": false
      },
      "result_schema": {
        "type": "object",
        "properties": {
          "exit_code": { "type": "integer" },
          "stdout": { "type": "string" },
          "stderr": { "type": "string" }
        },
        "required": ["exit_code", "stdout", "stderr"],
        "additionalProperties": false
      },
      "errors": [],
      "implementation": {
        "kind": "cli",
        "command": "node --import tsx --test --test-reporter=dot"
      }
    }
  ],
  "conventions": [
    { "path": "/entries/0/input_schema", "convention": "cli" },
    { "path": "/entries/0/result_schema", "convention": "cli" }
  ],
  "resources": []
}
```
</details>

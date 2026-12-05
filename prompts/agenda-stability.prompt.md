# Follow today, explore dates, and preserve exact identities

Owns lib/agendaNavigation.ts in full. Applies to existing DailyAgendaClient and preference adapters. Story lives at user_stories/agenda-stability.md. Grouping semantics belong to agenda-context. Official viewing and AdSense rules live in their respective prompts.

## Dependencies

Existing preference and civil date formatting modules.

## Public contract

- selectedAgendaDate(date, today, followToday) takes two ISO civil-date strings and a boolean and returns today when following or date when explicit. The calendar does not apply an elapsed-hour offset to a civil date.
- agendaToday(now, timeZone) takes epoch milliseconds and IANA timezone and returns YYYY-MM-DD. Uses the browser preference/fallback in the calling surface. Preserve choices in the same tab and localStorage session where allowed.
- agendaClockDelay(now) takes a finite UTC epoch number in milliseconds and returns milliseconds until the next whole minute (1–60000 for integer input). The adapter ticks immediately on mount and schedules on minute boundaries, then recomputes on browser focus and visibility. Preserve existing score and result source semantics.
- agendaDateUrl(href, date) takes an absolute URL and a valid YYYY-MM-DD or null. Return the URL after setting date when explicit or deleting it when null. Clear stale event and hash on user-driven navigation. Preserve unrelated parameters. Invalid explicit civil day throws; no writes.

## Screen and browser contract

The server computes today once in the default timezone and serializes it independently from the requested fixture date. Before preferences hydrate use that serverToday reference for label and empty-state comparisons while preserving the chosen date. Historical URLs render the selected-day heading in initial HTML without JavaScript. After hydration default to the valid browser timezone and use the local date based on the browser clock. A valid manual timezone takes precedence. Browser detection does not persist automatically when no preference exists, so later browser zones can take effect. Repair an existing invalid preference using the effective fallback. Clicking Today recomputes the clock from Date.now at the interaction itself, even when a background timer has not fired since midnight. Following today must never write a fixed date to the URL; an explicit date stays in the URL and remains stable after midnight, reload, or timezone selection. A deep link still pins and reveals its exact match day; changing it explicitly via date controls removes the stale event/hash.

Home H1 is localized Partidos de hoy / Today's matches / Matchs du jour / Partite di oggi when on today and the selected-day heading when browsing otherwise. Display the complete localized date once in the header. The calendar alias keeps its own localized H1 and shows the selected date beside the day controls. The previous, next and Hoy buttons are immediately usable with visible keyboard focus and at least 44 pixels target size. Retain the native date input and timezone under Explore dates. The adjacent compact interactive calendar and relative selected-day label are defined in smart-calendar.prompt.md. Remove redundant Yesterday and Tomorrow buttons. Preserve full agenda and customization, mobile, the four languages and three themes.

## Verification

Native dates/URL and bounded grouping tests attach to production functions. The real local browser gate independently verifies locale/timezone detection, minute-boundary midnight, manual date persistence/return, official viewing links and the absence of AdSense requests even with a visible page. Exact LNR source joins compare UTC civil dates from timezone-bearing instants. No production writes. Compare public before and built local after with third-party requests blocked.

<details>
<summary>Runtime interface</summary>

```json
{
  "kind": "partial",
  "status": "draft",
  "prose_sha256": "853f5d5439ae9660886d51b8d1b23c4d4aa85ec2553c2bac9537fe7dc7108fcc",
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

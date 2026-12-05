# Explore rugby dates without losing the agenda

Owns lib/agendaCalendar.ts, app/agenda/AgendaCalendar.tsx and app/agenda/agendaCalendar.module.css in full. Existing DailyAgendaClient is surgical brownfield wiring. Depends on dailyAgenda civil-date validation/shift and agendaNavigation timezone/URL semantics. Story: user_stories/smart-calendar.md.

## Domain decisions

- Calendar days are ISO civil dates, never elapsed 24-hour durations. Use UTC noon only as a formatting anchor. Support years 0001 through 9999; invalid input throws before changes. Month arrows cannot escape that range. Existing shared shiftAgendaDate clamps civil-day arithmetic to these endpoints, including API lookup windows and upcoming-highlight bounds. isAgendaDate rejects non-string values (including repeated URL parameters) and year zero before string operations.
- The selection stays explicit across midnight and timezone changes. Today reads the actual click-time clock and resumes following the current day in the selected timezone, removing date/event/hash while preserving other URL parameters and preferences. This extends agenda-stability's canonical Today rule.
- Relative labels use the actual reference civil day: yesterday, today, tomorrow, otherwise a localized weekday/date. Always retain an exact full date. No synthetic sports facts. Marks mean only recorded fixtures in the supplied available data; absence of a mark never claims there are no fixtures.
- Calendar presentation must not filter or reorder fixtures. The four languages and three themes inherit existing preferences. Targets remain comfortable on mobile and desktop, keyboard focus visible, opening focuses the selected day, Escape and selection close and return focus. Month and year controls allow arbitrary supported dates, and Today is directly accessible.

## Dependencies

See [agenda-stability](agenda-stability.prompt.md), [live-health](live-health.prompt.md) and existing dailyAgenda civil dates; no new services.

## Public contract

- calendarMonth(date:string) accepts a valid ISO day and returns {month:string,days:string[]} with its YYYY-MM and all its days in ascending order, without adjacent-month padding. Invalid day throws.
- adjacentMonth(month:string,delta:-1|1) accepts YYYY-MM and returns the adjacent YYYY-MM, or null at the year bounds. Invalid month or delta throws.
- relativeAgendaDay(date:string,today:string) returns yesterday/today/tomorrow/date, comparing valid civil dates. Invalid date throws.
- AgendaCalendar props: date and today valid ISO strings, lang one of es/en/fr/it, recordedDays:string[] containing available local fixture dates, onChoose:(date:string,follow?:boolean)=>void. Render a compact icon trigger and a bounded calendar panel with localized weekday headings, month/year controls, selected/current day, optional recorded markers and a clear legend. It never writes storage or changes match data. Selecting a day calls onChoose(day,false); Today calls onChoose(today,true), which the caller must resolve from its fresh clock. Native manual date input in Explore dates remains available.

## Verification

Zero-install finite grids bind real date functions across leap years, month/year edges and relative days. Native browser checks exercise the real route, controls, keyboard and Today with a stale last tick, midnight, timezone changes, themes, languages and viewport sizes. Existing agenda stability and grouping guards remain intact. Real observed LIVE health is not established by calendar tests. Story AC1/2/3/4/5/6 UI evidence is verify-smart-calendar.mjs within verify-browser-suite.mjs, including both routes, repeated date values, limits, show-only days, keyboard, 320/390/768/1440px, all four languages/three themes and unchanged preferences. Native runtime receipts alone do not establish those UI claims.

<details>
<summary>Runtime interface</summary>

```json
{
  "kind": "partial",
  "status": "draft",
  "prose_sha256": "7e3c8f416b7336b5a1f5daadb6b1031d2d0da34a0800c2bfe556dc7f6a49d1ef",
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

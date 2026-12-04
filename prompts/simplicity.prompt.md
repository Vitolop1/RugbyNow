# Simple rugby navigation and progressive disclosure

Owns app/components/CompetitionGroup.tsx, lib/competitionDisclosure.ts and scripts/verify-simplicity.mjs in full. Surgical brownfield wiring in DailyAgendaClient, AgendaPageView, home/agenda routes, SiteHeader and shared CSS. Story: user_stories/simplicity-navigation.md.

## Dependencies

Existing agenda-context supplies exact competition identity/header; fixture-overview supplies full ordered day groups; news-editorial owns its separate editorial interactions. No sports source or account changes.

## Runtime contract

Rugby Hoy lives at / with today's full board and a two-day initial upcoming preview with all remaining days reachable by existing load-more and a direct /agenda calendar link. /agenda has its own canonical and localized calendar title, initially expanded date exploration with visible day arrows and Today on both routes and five initial days. Explicit date/event/highlight URLs and existing polling, future fixtures, bookmarks, stars, TV, filters, kickoff order within a competition and all rows remain intact. Navigation has exactly useful live destinations: Today, Agenda, Competitions, News, TV; no empty Statistics or Transfers placeholders. Four existing languages localize navigation and page identity.

CompetitionGroup renders a section with a native details disclosure. Its summary contains the exact header identity/count as static content, with no nested link/button; the existing competition hub link moves into the disclosed content. Every group begins open, preserving no-JS access. The stored collapsed set uses JSON-encoded [identity,season-or-empty]. A catalogue identity retains its existing slug string. A source-only identity is the distinct tuple ["source", exact name]; an equal spelling can never share the catalogue key. Existing string identities still parse, and ambiguous legacy source entries are not copied to the new source namespace. Same exact competition/edition across dates follows the same personal setting, other editions/names remain independent. Key rn:collapsed-competitions:v1; parse arrays defensively, cap500 identities/500 characters each; non-arrays/corrupt/denied storage use open defaults or current tab memory. On toggle update only current identity; notify same-tab peers and listen to real cross-tab storage for this key/clear. Ignore unrelated keys and sessionStorage. No server/global preference writes. Changing filters never deletes fixtures. Disclosure remains keyboard operable, count visible when closed, summary's expanded state exposed natively, visible focus. Scrolling an exact event link opens its containing disclosure without silently changing the saved preference.

Three theme token sets: rugby uses green surfaces; light white/neutral surfaces; dark black/gray surfaces and restrained green accents. Header and editorial lead follow the selected theme, not a forced green. Remove artificial white logo frames while preserving exact original pixels/proportions; retain a narrowly scoped dark contrast surface for the verified white Stormers asset. Never strip white pixels from original raster logos. Existing source-white logos remain authentic until a verified transparent asset exists.

## Real-host acceptance

scripts/verify-simplicity.mjs on an owned server verifies / versus /agenda headings/canonical/active nav, keyboard toggle/reload/cross-date disclosure persistence and invalid/denied storage, exact full row IDs before/after restore, event deep link visibility, news interactions, reduced motion, all4languages ×3themes at1440/390/320, no overflow, transparent crest frames, contrast and before/after screenshots. Pure finite-grid tests directly exercise identity/parser. Existing regression suites remain mandatory. No ads impressions, account credentials or production writes.

<details>
<summary>Runtime interface</summary>

```json
{
  "kind": "partial",
  "status": "draft",
  "prose_sha256": "9e2f22b6fc8c4d720bb3c76164f4990e62ad2bb990c2db6ab6e1266069806433",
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

The real browser journey also installs a browser-only Translator whose availability never settles: after6200ms the original headline is unchanged,the localized unavailable status appears and the same control is enabled again. This extends AC4 without reducing any previous checks.

Expose data-disclosure-ready=true when the current identity client preference snapshot is rendered. Hash-target discovery can complete later as the parent selects the event day; consumers testing deep links must wait for target visibility separately. This is a key-bound readiness marker, initially false in server HTML; does not change the open-by-default no-JS contract. Browser oracles wait for actual preference readiness after reload rather than assuming networkidle proves client hydration. The real-host Story runner preserves its child stdout/stderr privately for diagnosis without rerunning successful checks.

Deep-link discovery must survive the parent moving a future fixture into the selected day after hydration. Subscribe to browser preference/hash snapshots with server-open defaults; mark readiness only with the current client preference snapshot. Observe the containing group for a late arriving exact hash target and stop observing once revealed or on cleanup. Reveal is temporary, never a storage write; a deliberate later close remains respected. No timer polling or global DOM observer.

Deep-link browser assertions first wait until the referenced future fixture has moved out of the upcoming preview into the selected day, then require its visibility and unchanged collapsed storage. A briefly visible preview copy cannot stand in for the final selected-day fixture.

Agenda disclosures optionally include an explicit discipline in the stored identity when it differs from the catalogue discipline. Existing two-field keys remain valid for the default catalogue modality.

The existing More menu adds a link to the populated RugbyNow Insights comparator. The five primary sports destinations remain unchanged.

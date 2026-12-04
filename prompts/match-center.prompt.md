# Match Center and prior results

Owns lib/matchCenterForm.ts, app/components/MatchCenterTabs.tsx, app/components/MatchCenterForm.tsx and app/components/matchCenter.module.css. Story lives at user_stories/match-center.md. Existing MatchClient, API, snapshot, and head-to-head wiring remain brownfield.

## Dependencies

Existing match polling and status presentation, exact international broadcast lookup, match source records, team crest asset catalog, language preferences and appearance tokens. No new network reads, providers, credentials or writes.

## Domain decisions

Form is independent of season standings and uses only scored FT from the same exact competition slug, edition ID and edition name, and rugby discipline. Identity namespaces are explicit so curated IDs cannot cross into snapshot/database teams. No form from an unverified or synthetic edition. Team identifiers use namespace and numeric ID, with conflicting nonempty slugs rejected. Opponent cannot be the same team.

Cutoff is the earlier of injected UTC epoch milliseconds and reference kickoff. With no known kickoff use midnight UTC of the first possible date. Reject invalid dates, present invalid times, scores that are missing, negative or noninteger, and self, same-kickoff, future or pending matches. A recorded FT without kickoff is eligible on earlier dates only. Sort newest first, normalizing equivalent HH:MM and HH:MM:SS. Deduplicate by record identity and exact UTC day/time with an unordered team pair. Resolve ties reproducibly by higher ID, stable team identity, scores and provenance. Keep at most five per side, from that side’s perspective. Empty history stays empty. Never modify inputs.

## Public contract

- FormTeam contains integer nonzero id, display name and nullable slug. FormEdition contains competitionSlug, seasonId (positive integer), seasonName and discipline (rugby-union, rugby-sevens or rugby-league). Team namespace is separately supplied for the entire reference/candidate. Dates are YYYY-MM-DD UTC; kickoff is HH:MM, HH:MM:SS or null.
- FormReference combines FormEdition with numeric id, matchDate, kickoffTime, homeTeam and awayTeam (FormTeam or null), and namespace (snapshot or supabase). FormCandidate adds status string, nullable numeric homeScore and awayScore, and nullable sourceUrl. Official calendar records may use negative nonzero IDs within the namespace of their verified team identities.
- buildMatchCenterForm(reference, candidates, now) returns {home, away} arrays of {id, opponent, matchDate, startsAt, scoreFor, scoreAgainst, result, competitionSlug, seasonName, source, sourceUrl}. opponent is FormTeam; startsAt is UTC ISO string or null; result is W, D or L. source is snapshot or supabase provenance and sourceUrl is a safe original HTTP(S) URL or null. An unverifiable reference yields empty arrays. An absent side yields its own empty array and leaves the other side eligible.
- MatchCenterTabs receives lang (ES/EN/FR/IT preferences value), sections (ordered array of {id, label, content} with id summary/form/history/standings/tv, label string and React node content). Caller keys the component by current route fixture. Summary is first and always present. Mount accessible tabs/panels with stable associations and roving tabIndex. Left/Right wrap and Home/End select and focus immediately; click activates. If a section disappears, fall back to Summary and focus its tab if focus was in the removed tab or panel. Keep active selection across preference changes and polling while available.
- MATCH_CENTER_COPY is an ES/EN/FR/IT dictionary with labels summary, form, history, standings, tv, tabs, formEmpty, historyEmpty, standingsEmpty, formNote, source, result (W/D/L words), snapshot and supabase. MatchCenterForm receives data (Form output), home/away (display names), lang and timeZone (IANA ID); list name, result, opponent, score, local date when kickoff exists, exact edition and provenance per row. Date without kickoff is shown as recorded. Results link to the corresponding match path and optional source links open safely.
- MatchCenter CSS owns tab appearance and selection/focus, compact readable form rows and two-column layout when wide, collapsing on mobile. It consumes the three existing theme token sets.

## Appearance

Illustrative relational drawing. The `fixture` region contains the competition, edition, both crests and the score or pending state, outside the `tabs` region. Resumen, Forma, Enfrentamientos, Tabla and TV select the `panel` region. Match details and any missing-content messages belong in the selected panel; the country selector remains in TV while any exact confirmation exists. Official viewing guides remain accessible separately from confirmed signals. Tabs wrap on narrow screens. At 390px teams stack the crest above the name without horizontal scrolling; at 1440px both align beside the score.

![Match Center showing fixture identity above the section tabs](views/match-center__layout.ui.svg)

## Runtime verification

The Story scenario runs the repo's native node tests with explicit formal and broadcast test files using the installed tsx loader. The actual browser journey uses real local HTTP for final and pending fixtures plus a clearly labelled browser-only observed LIVE response, with all external requests blocked. Compare screenshots before and after at 1440 and 390. Preserve old test recipes. Validate renderer state and tab focus across polling/fixtures/preferences. No promises about production live freshness.

<details>
<summary>Runtime interface</summary>

```json
{
  "kind": "partial",
  "status": "draft",
  "prose_sha256": "51df1e1b0c74efe54ec03ab2f20c53c71b4d7f8af291f11ad20f89e249ca2894",
  "limits": { "max_steps": 2, "max_model_calls": 1 },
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

Broadcast selection uses the international match index with competition, teams, known kickoff and compatible edition. For LNR fixtures whose stored rights listing uses the observed first-period start, the exact official fixture URL from the published calendar can bind both records, provided competition, edition, teams and UTC day (parsed from the instant, independent of the ISO offset) also match. Never use a time tolerance, an unknown kickoff or a generic directory as confirmation.

buildFormFromSeasonRows(scope, fixture, rows, now) adapts existing match rows to that pure operation. Scope is FormEdition plus namespace. Fixture has id, match_date, kickoff_time, home_team and away_team. Each row also carries season_id, status, home_score, away_score and optional source_url; mismatched season IDs are excluded. No database reads, persistence or clock defaults in this adapter.

Head-to-head keeps previously available cross-edition results within the same discipline and cutoff. Its existing rows carry an optional season name from the joined or snapshot edition. When the edition is absent the panel labels that gap.

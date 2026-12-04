# Snapshot results for RugbyNow Insights

Owns `lib/insightsResults.ts` in full. Story: [Compare teams](../user_stories/insights-value.md).

## Dependencies

The bundled score snapshot is provided by the caller. Reuse the existing rugby discipline classification from the catalogue slug. No live database, clock, network or writes.

## Public contract

`buildInsights(snapshot: InsightsSnapshot): InsightsData` accepts an immutable snapshot with a UTC ISO `generatedAt`; competitions with positive integer id, path-safe slug and name; editions with positive integer id, competition_id and name; teams with positive integer id and name; and matches with id, season_id, match_date (UTC YYYY-MM-DD), kickoff_time (nullable UTC HH:mm or HH:mm:ss), status, nullable integer scores and nullable team IDs. Extra snapshot fields are not used.

Return the normalized UTC generatedAt or null; count of conflicting match IDs; and competitions with slug, name, discipline and editions. Each edition has id, name, total accepted matches, first and last civil day, and teams in name/ID order. A team has id, name, played, won, drawn, lost, pointsFor, pointsAgainst, difference, pointsForAverage, pointsAgainstAverage, differenceAverage and recent. Each recent result has id, day, both team names and scores and a win/draw/loss outcome from that team's perspective. `insightsMatchPath(slug, id)` builds the canonical match-detail path for already validated results.

## Domain decisions

- Reject invalid UTC snapshot cutoffs. Record only explicit FT, a real calendar date, valid kickoff when supplied, and a start at or before the cutoff. Date-only records require a day strictly before the cutoff day. Use safe nonnegative integer scores and positive safe integer identities; require both distinct known team IDs and a known edition in a unique competition. Exclude ambiguous catalogue identities and duplicate competition slugs.
- Group match IDs before eligibility filtering. Equivalent records agree on edition, civil day, normalized kickoff, status, team IDs and scores. Exact/equivalent copies count once. If any of those facts disagree for a valid ID, skip every copy and count that ID once, even across editions. Optional unrelated source metadata does not affect equivalence.
- Use exact competition and edition IDs. Never combine seasons, competition slugs or their catalogue disciplines. Omit competitions and editions without admitted finals. Put Pro D2 first when present; otherwise sort by name/slug. Within a competition order editions by latest admitted day descending, using edition ID descending as the deterministic tie-breaker. Changing competition selects its first edition and changing edition resets both team selections.
- Each valid result adds one played match and exactly one outcome for each side. Points for and against are the score from a team's perspective. Difference is points for minus against. Per-match rates divide these totals by the team's played count and retain full precision internally, with UI rounding to one decimal. No team with zero recorded finals appears; zero scores and draws are actual data. With unequal sample sizes show a warning. If overflow would make aggregate integer figures inexact, omit that edition rather than show approximate totals.
- Recent results are the five latest available within the same edition, newest dated first, then kickoff descending with unknown kickoffs last, then ID descending. No inferred finish, standings points, bonus, rank, projections or odds. Counts and coverage refer to the admitted snapshot sample.

## Verification

Native tests exercise the real current snapshot and finite input worlds through the production function, including score conservation, common totals, differences, averages, dates, invalid relations, permutation invariance, ties and divergent copies. The browser acceptance checks actual SSR and the complete reading/selection flow.

<details>
<summary>Runtime interface</summary>

```json
{
  "kind": "partial",
  "status": "draft",
  "prose_sha256": "3ea0dc80ee9ebe75a6b7de037674e73a4094972eb43fd684ddb3074e22810eb7",
  "limits": {
    "max_steps": 6,
    "max_model_calls": 1
  },
  "entries": [
    {
      "operation": "main",
      "input_schema": {
        "type": "object",
        "properties": {
          "argv": {
            "type": "array",
            "items": {
              "type": "string"
            }
          }
        },
        "required": [
          "argv"
        ],
        "additionalProperties": false
      },
      "result_schema": {
        "type": "object",
        "properties": {
          "exit_code": {
            "type": "integer"
          },
          "stdout": {
            "type": "string"
          },
          "stderr": {
            "type": "string"
          }
        },
        "required": [
          "exit_code",
          "stdout",
          "stderr"
        ],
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
    {
      "path": "/entries/0/input_schema",
      "convention": "cli"
    },
    {
      "path": "/entries/0/result_schema",
      "convention": "cli"
    }
  ],
  "resources": []
}
```
</details>

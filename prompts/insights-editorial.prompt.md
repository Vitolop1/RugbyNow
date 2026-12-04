# Original rugby analysis and editorial accountability

Owns the complete `app/insights/` and `app/editorial/` routes, plus shared editorial content, styles and trust page presentation under `app/components/editorial/` and the real host verifier `scripts/verify-adsense-value.mjs`. The existing About, Privacy, Terms and Sources route adapters, shared navigation and SEO index are brownfield wiring. Story: [Compare teams](../user_stories/insights-value.md).

## Dependencies

[Snapshot results for Insights](insights-results.prompt.md) supplies data admission, comparison metrics and match identities. Reuse PortalShell, existing local preferences, current news source directory, existing privacy settings, and the source route. No external requests or account writes introduced by these routes.

## Runtime contract

- `/insights` renders “RugbyNow Insights”, original method and guides, and an actual default competition, edition and available team data in English SSR. Prefer Pro D2; select the first two different teams by default when available. Competition and edition are explicitly labelled native selects; offer a single-team view and an optional second team with an independent sample. Reset teams when changing edition; prevent selecting identical teams. The comparison includes PJ/W/D/L, scored and conceded points, difference and all three per-game averages; represent counts and scoring in a responsive accessible comparison table. Each team's recent list provides up to five dated results with absolute home/away score and matching internal links. Show source, UTC snapshot generation time, exact scope, first/last sampled days, count, partial-coverage description, warning on unequal samples, and exclusions due to conflicting IDs where applicable. Signal empty coverage instead of inventing any rows. Availability span is descriptive, not a live update or full-season promise.
- Guides by RugbyNow cover the interaction of last-five and full-edition form, match sample and scoring denominators, and using recorded game facts to follow rugby. Give practical illustrations and show where to check opponents and match scores. State the scope relative to official tables, bonus points, predictions and betting. Use examples as illustrations, not sport results.
- `/editorial` gives RugbyNow authorship, dates, distinctions between imported results, own calculations/guides and original publishers, correction instructions with match link/date/evidence and real contact `lopresttivito@gmail.com`, rights attribution, and official/legal broadcast policy. Link to sources, privacy and terms in context. Offer no guarantee about legal compliance or platform approvals.
- About, Privacy and Terms preserve their content and contact using localized theme-aware panels. The retired Week 1 template stays reachable as an honestly labelled archive with noindex/follow and a link to the actual dated weekly digest. Keep the real weekly digest in discovery; its generated and article dates use an explicit UTC formatter keyed to the language preference, with the same initial locale and time zone on server and client. Privacy explains local preferences and that the site's optional analytics control is not a certified ads CMP and adverts remain inactive. Sources presents current evidenced score/news scope, original source and import links, uses the active source directory and bundled news scan date for source evidence, and preserves the coverage inventory. Four preference languages (EN, ES, FR, IT) on changed pages; responsive 1440 and 390 targets, no forced dark text colours, clear focus and daylight contrast.
- Add Insights to the shared More menu and common footers and a policy link from trust surfaces and common footers. Keep the top-level sports navigation. Both new routes have self-canonical metadata, visible main content and matching WebPage JSON-LD (publisher/author RugbyNow, no fabricated people, fake freshness, ratings or alternate-language URLs). Add only these real routes to both existing sitemap adapters.
- The advertising lifecycle stays not-approved, verification metadata remains, and no AdSense SDK or request is attempted. Existing consent and settings still function.

## Verification

Native code receipts cover admission and primary production rendering with snapshot facts; the Playwright script exercises real local HTML, actual match references and venue-independent metrics, all languages and themes at both widths, theme contrast in trust pages, navigation and absent advertising requests with external requests blocked. The integrated recipe preserves all prior acceptance checks and runs after them.

<details>
<summary>Runtime interface</summary>

```json
{
  "kind": "partial",
  "status": "draft",
  "prose_sha256": "e0bf9320396086ace0f0c38b0f018dc2a24b5e895122a1bc98e35795e200153e",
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

# Fresh Verifier — smart highlights (2026-12-02)

Native worktree `/home/pc/rugbynow-smart-highlights`, base `9b41ceb`, origin/main; Windows host via native WSL Python helpers. PDD and RugbyNOW instructions read. No nested AI/agents, credentials, production data writes, new dependencies/cost, commit, push, merge or deployment. Preview3117 belongs to another task and was preserved.

## Findings and repairs

- **Source identity defect:** official phase facts matched schedule number/negative ID and kickoff but omitted source team identity. Regression first failed with `1 !== 0` on unresolved/mismatched official teams. Prompt clarified first; adapter now requires a unique matching source row and exact resolved home/away slugs. New 9th formal test passes; unknown conditional WorldCup phase facts remain unavailable. Evidence: `fresh-source-identity-red.log`, `fresh-source-identity-green.log`. Durable lesson added to PROJECT_CONTEXT.
- **Release harness defect:** unlimited optional highlights exposed a hidden featured row to the old `article details summary:first` locator. Real timeout recorded in `fresh-release.log`. Selector now chooses first visible summary, preserving TV assertions. Full release rerun passed at all three widths. This script edit requires human review.
- **Highlights harness correction:** denied localStorage correctly falls back to English; test previously expected Spanish. Removed pointless initialization of inaccessible storage and used actual English labels. Required FR presence rather than silently skipping absent catalog. Added native popover visibility/bounds, Escape/focus and light-dismiss assertions; no expectations weakened.

## Actual checks

| Check | Result / evidence |
| --- | --- |
| `npm test` | 211/211, exit0, fresh-test.log |
| `npm run typecheck` | exit0, fresh-typecheck.log |
| `pdd lint --diff` | exit0, fresh-final-lint.log; expected harness/config review warning |
| `pdd test --target code` | 11 Stories pass, exit0, fresh-pdd-code.log |
| `CIRCLE_NODE_TOTAL=2 npm run build:next` | exit0, fresh-build.log; no dev server during build |
| `node scripts/verify-smart-highlights.mjs` | final exit0, fresh-browser-rerun.log; 1440/390/320; four languages × three themes; no page errors/overflow |
| `verify-evolution3-browser.mjs` | exit0, fresh-evolution3.log |
| `verify-evolution3-regressions.mjs` | final exit0, fresh-evolution3-regressions-rerun.log; first attempt networkidle timeout during concurrent browser use, then sequential prove also passed this recipe |
| `verify-local-browser.mjs` | exit0, fresh-local-browser.log |
| `verify-release-journeys.mjs` | final exit0, fresh-release-rerun.log; 58 root/alias rows, three widths, four languages, two themes, sixteen26px crests, malformed IDs400, unknown entities404, social PNG200 |
| Actual two-tab synchronization | exit0, fresh-tabs.log; storage event updates second live tab, general decision unchanged |

Browser used real optimized production Next server3100 and installed Playwright Chromium, external origins blocked. Highlights checks cover include/exclude/restore, unchanged full-row order, persisted choices after reload, filter and full agenda reset, general-vs-personal isolation across separate contexts, FR country choice, criteria toggles, exact team/competition scope links, 320/390/1440. Native top-layer popovers fit viewport, Escape closes/restores focus, outside click dismisses; root24px text probe has no horizontal overflow. Blocked storage retains session selection through unrelated storage events and displays session-only notice. Screenshots/results: `fresh-after/`;320px explanation and1440px light agenda visually inspected. Release journey generated artifacts were archived under fresh-release-artifacts/, then historical tracked evidence restored to its original HEAD bytes.

## Deliberate-Break Probe and rules

Temporarily replaced production `f.identity===identity` with true. The actual formal suite failed an assertion `competitionSlug: true !== false`, not a syntax error. Restored original bytes in finally, formal9/9 green. Logs `fresh-mutation-red.log` and `fresh-mutation-restored.log`.

Tier1 code-bound finite grid covers all256 criterion combinations, exact identity fields, expiry/observation/URL boundaries, rivalry exact orientation/scopes, no quota, manual exclusion/general independence, restore, reviewed exclusion/manual include, malformed storage allowlisting, known country metadata, source table freshness/edition/regular-phase/unique rows/top-four/distant fixture guards and exact official schedule identities. No solver proof claimed. AC1/4/5 have real browser evidence; AC2/3/6 combine production evaluator/formal tests and actual personal/global isolation. Registry is source code only, no public/global write endpoint. No general facts are read from storage.

## PDD prove: exact outcomes and limits

`PDD_CAPABILITIES=browser,local-server HIGHLIGHTS_QA_URL=http://127.0.0.1:3100 EVOLUTION_QA_URL=http://127.0.0.1:3100 RELEASE_QA_URL=http://127.0.0.1:3100 pdd prove --base origin/main --timeout 5 --json` used the real Chromium and server,300seconds per step.

First invocation: exit1 / Failed (`fresh-prove.log`), because release recipe had already loaded the old hidden-row selector. Native surfaces, local browser and evolution3 recipes passed. Formal: bounded, code-bound, exit0 in this first invocation. Corrected release later passed directly.

Final invocation: **exit3 / Not proved**, `fresh-final-prove.log`. Lint/diff passed; trusted-bootstrap stops further recipes because pdd.json verify edits and verify-referenced script correction are untrusted until human review. It also reports uncovered new scripts/pdd-highlights.mjs and a consequent multi-part integration-not-executed guard. Do not present as Proved. Final formal status is null because bootstrap skipped execution; actual formal suite ran9/9 separately with mutation evidence.

Not proved: live external sports/source freshness, live scoring latency, ads delivery, cross-device persistence, remote accounts/production, solver verification, and PR116 compatibility (reserved for root reviewer). Local source snapshot differs from supplied pre-change9b41 screenshots; images verify UI, not sports-data parity. This verifier did not independently recreate those baseline images. Current WorldCup unresolved phase facts intentionally unavailable.

Own production3100 process group stopped after verification; unrelated3117 preserved. No publication performed.

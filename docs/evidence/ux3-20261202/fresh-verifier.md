# Fresh Verifier — Evolution 3.0

Checkout: `/home/pc/rugbynow-evolution3`, branch `feature/evolution3-upcoming`, HEAD `7fd4595879883b0ef05c34f0da662ceacf9e226d` plus the working-tree feature. Independent writable verifier received file paths and operational setup, not Builder chat. Read AGENTS.md, PROJECT_CONTEXT.md, all three owning prompts and Stories, implementation, tests and git diff. No commit, push, merge, deploy, credentials or production database access. Autopilot was not restarted.

## Result

No product defect found in the exercised local production flows. Full Next/OpenNext Cloudflare build passed. Browser journeys passed against production Next on port3113. `pdd prove` remains **Not proved** for trust/coverage reasons below; do not describe this as a Proved receipt.

## Commands and evidence

All logs live beside this report.

- `npm test`: 201 tests, 201 pass, 0 fail/skip (`native-test.log`).
- `npm run typecheck`: exit0 (`typecheck.log`).
- `pdd lint --diff`: exit0; only advisory about changed pdd.json (`pdd-lint.log`, final rerun below).
- `pdd test --target code`: 10 Stories passed, including all3 new Stories (`pdd-code.log`). No hosted interpreter.
- `npm run build` with `CIRCLE_NODE_TOTAL=2 NEXT_TELEMETRY_DISABLED=1 WRANGLER_SEND_METRICS=false`: exit0, optimized Next build plus `.open-next/worker.js` (`fresh-build.log`).
- `node scripts/verify-evolution3-browser.mjs`: production exit0, widths1440/390,486 future fixtures in93days,18 load-more actions, all rows reachable, correct focus,4languages,2themes,no page errors (`production-evolution.log`). Corrected motion assertion rerun: see `production-evolution-corrected.log`.
- `scripts/verify-local-browser.mjs` run through Node stdin changing **only URL3100 to3113**, preserving every assertion: production exit0, news/watch/favorites, search width362px on390px viewport,119 external requests blocked,0page errors (`production-local.log`). Source unchanged by this adaptation.
- `RELEASE_QA_URL=http://127.0.0.1:3113 node scripts/verify-release-journeys.mjs`: exit0,1440/390/320,58 historical rows,16 fixed26px crests,4languages/2themes,TV,canonical,malformed IDs400,unknown entities404,socialPNG (`production-release.log`). Generated tracked evidence was copied to private `production-release-evidence/` then restored byte-for-byte from HEAD because those paths were clean on entry.
- Independent matrix:5pages (Pumas,Pumas7s,Agen,ProD2,WorldCup2027) ×320/390/1440/1920 ×4languages ×2themes,160 combinations,no overflow/page errors (`fresh-matrix.log`, executable `fresh-matrix.mjs`).
- Independent regressions1440/390: real client503 refresh retained38existing rows; empty-day loading and error were distinct from empty; XV→Seven→XV live navigation; Agen3dated plus15pending; all dated team rows reachable; stats anchor opens panel; round1 matches exact8API IDs; Clubes≥16 and Information available (`fresh-extra.log`). Persisted as `scripts/verify-evolution3-regressions.mjs`; final run log `production-regressions.log`.

Screenshots: `production-screenshots/` (home, Pumas, Pumas7s, Agen,ProD2,WorldCup at1440/390). Visually inspected production home1440, Pumas390, ProD2390 and previous home390: full dates, clear empty message, upcoming section visible, aligned compact rows, clean oval, no clipping.

## Story acceptance criteria: 1-to-1 evidence

| Story/AC | Actual evidence |
|---|---|
| Home1: today/full date, honest empty, automatic next | production main browser, API date comparison and rendered heading; screenshots |
| Home2: chronological complete local dates, separate today | native timezone/order tests + production first future day >today, dated group headers |
| Home3: every next day, manual dates, favorites,TV | production486/486 rows after18clicks; next-date URL; local favorites; release TV links |
| Home4: loading,error,filters,retention,motion | finite state grid; production filtered state; real held/503 requests retain38rows; actual animated body active with no-preference and body/shadow none with reduce |
| Team1: upcoming before separated results | production DOM order #team-upcoming then #team-results |
| Team2: all chronological rows,no six cutoff | timeline native tests; real Agen show-more count; pending regression equals all15 source records |
| Team3: exact XV/Seven/ArgentinaXV identity | native discipline tests; live XV→Seven→XV; exact API disciplines; ArgentinaXV404 rather than substitution |
| Team4: truthful links to available sections | production competitions/stats/news; stats opens; squads wrapper exists and navigation conditional on available squads; Information preserved |
| Competition1: next/next round/season | ProD2 production24future, next round13, identified2026/27; WorldCup2027 |
| Competition2: calendar/results/standings/clubs/seasons | production tabs,16crests; old WorldCup season removes2027fixtures; extra Clubes/Information |
| Competition3: full dates,rounds,all fixtures accessible | production calendar load-more; exact round1=8API IDs; source total retained |
| Competition4: truthful standings legibility | existing official-table native tests;16crests/fixed26px;320–1920 matrix; unverified missing standings notice retained in code |

## Formal rule coverage and deliberate break

Tier1 code-bound finite grid imports `lib/fixtureTimeline.ts` directly:4timezones ×6statuses ×4hours=96worlds; input remains unchanged. Native companion tests cover invalid dates/instants and invalid reference context, date-only stability, chronological/unknown-last/tie sorting, same-ID-only dedup, explicit results/all modes,1000rows without cap,16surface-state combinations. These cover every fixture-timeline Domain decision. No solver claim.

Deliberate Break Probe: temporarily replaced upcoming exclusion `['FT','CANC']` with `['CANC']` in real production module. Ran `node --import tsx --test tests/fixtureTimeline.formal.test.ts`: exit1, real AssertionError at line11, actual1 expected0. Restored original bytes in `finally`; same command exit0. Evidence `mutation-red.log` / `mutation-green.log`. No mutation remains.

## Verification harness repair and remaining actions

Found a genuine false-positive locator in main browser motion check: it read animationName on outer span although CSS animates `.rn-ball-body`/`.rn-ball-shadow`. Corrected main harness to test body active under no-preference and body/shadow disabled under reduce. New regression harness tests the actual loading UI under both preferences. No product source repaired.

Root should add the new `scripts/verify-evolution3-regressions.mjs` run to the proposed verify recipe (and include script in its when globs); the recipe is inherently untrusted until human review. Keep the extra matrix or incorporate it if durable full language/theme coverage is desired. Review harness/pdd changes as required by AGENTS.

`pdd prove --base origin/main --timeout 2 --json`: exit3 (`fresh-prove.log`). Reasons: working-tree verify configuration and modified trusted script paths require review; base recipes do not cover untracked `after/*`, `evolution3-preview.mjs`, `scripts/pdd-fixture-timeline.mjs`; cross-part integration recipe consequently not executed by prove. Individually passing integration commands above are real-host evidence but do not change that receipt. Remove preview/evidence from product change set or place appropriately, and update proposed recipe coverage; root owns final prove and blind read-only review.

Not proved: packaged Worker runtime/Cloudflare deployment, live changing scores, external source freshness, production database paths and advertising delivery. Built package and snapshot-backed production Next were tested; all browser external requests blocked. Existing no-secret/no-write constraints preserved.

Server handoff: owned dev PID76061/process group stopped after initial browser completed, validating cwd and command. Production Next PID83628, pidfile `production.pid`, log `fresh-production-server.log`, port3113 stays available for root/reviewer. No other process stopped or resumed.

## Final harness verification

Corrected main production harness: exit0,1440/390,486rows each, body animates under no-preference and body/shadow disable under reduce (`production-evolution-corrected.log`). Persisted regressions: exit0 on unchanged rerun,1440/390,38retained rows, actual loading motion preferences, exact discipline and round checks (`production-regressions.log`). First persisted run hit one transient30s networkidle timeout on /teams/argentina (no assertion failed); immediate independent HTTP returned200 in48ms, server log clean; original private equivalent had passed twice and unchanged retry passed. First log preserved as `production-regressions-first.log`. This is a disclosed harness flake, not evidence of a reproduced product defect. No assertion or timeout was relaxed. Final `pdd lint --diff`: exit0,0errors,1pdd.json advisory (`pdd-lint-final.log`).

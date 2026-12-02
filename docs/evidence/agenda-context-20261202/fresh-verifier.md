# Fresh Verifier ? agenda competition context

Independent writable review completed in feature worktree; no commit, merge, deployment or production writes. No nested agents/native AI calls. Applied RugbyNOW/PDD skills; read AGENTS, owning prompts, Story, changed sources and tests.

## Findings repaired
- Unknown `ar-*` slugs were incorrectly assigned Argentina without explicit country metadata. Limit fallback to the two exact verified snapshot identities; unknown slugs remain Other.
- Adjacent entries sharing slug/edition but changing exact source name were merged. Name changes now start another run while preserving every supplied identity/order.
- Real browser extra matrix exposed 320px French large-text overflow (update control right344 > viewport320). Scoped titleRow wrap <=360px fixes it. Added permanent large-text/comfortable four-language, three-theme checks to verify-agenda-context.mjs.
- Regression RED: fresh-red.log/fresh-native.log initial run (original failing output preserved in fresh-red.log); overflow RED fresh-matrix.log and diagnostic fresh-debug.log. Code then repaired; owning prompt already required exact identities/name boundaries, and was extended before CSS adapter repair.

## Checks and commands
Working directory /home/pc/rugbynow-agenda-context; PATH=/home/pc/.local/bin:/usr/local/bin:/usr/bin:/bin.
- npm test: exit0, 207 tests passed after AC4 follow-up (selection-native.log).
- npm run typecheck: exit0.
- pdd lint --diff: exit0, including final verifier-script edit (fresh-lint-final.log).
- pdd test --target code: exit0, all11 Stories passed.
- CIRCLE_NODE_TOTAL=2 npm run build: exit0, final Cloudflare OpenNext build complete. No development or owned production server running during build.
- Chromium145.0.7632.6 launched successfully. Started own Next production server on previously unused127.0.0.1:3100. AGENDA_QA_URL, RELEASE_QA_URL and EVOLUTION_QA_URL pointed there. All third-party requests blocked.
- node scripts/verify-agenda-context.mjs: exit0, then rerun on final build after CSS repair: exit0; captures in after/ refreshed.
- node scripts/verify-evolution3-browser.mjs: exit0 (all486 available records/load-more18 turns at1440/390, four languages, two themes, zero page errors).
- node scripts/verify-evolution3-regressions.mjs: exit0.
- node scripts/verify-release-journeys.mjs: exit0.
- node scripts/verify-local-browser.mjs: exit0.
These four preservation suites passed before the final scoped <=360px header-wrap repair. Final matrix+agenda cover that repair; pdd prove additionally reran merge-base recipes against final build.
- node .local-qa/agenda-context/fresh-matrix.mjs: exit0 on final build,36 combinations (1440/390/320 x ES/EN/FR/IT x light/dark/rugby), large text and comfortable density, no overflow/page errors. Real header edition/hub and existing controls checked.

## Deliberate-break proof
Temporarily mutated actual production AGENDA_CREST_SIZE38 to16, ran npx tsx --test tests/agendaCompetition.formal.test.ts: exit1 with AssertionError (fresh-mutation-red.log). Finally restored exact original source, reran same formal suite: exit0 (fresh-mutation-restored.log). No mutation remains. Tier1 production-bound finite grid729 worlds validates ordering, identity retention, edition boundaries and input immutability; no solver claim.

## pdd prove: exact honest outcome
PDD_CAPABILITIES=browser,local-server pdd prove --base origin/main: final exit3, Not proved; Formal bounded (1 passed, code-bound). Simulated=Proved; real-host run=Proved; adversarial run=Not proved. Reasons: working-tree verify edits in pdd.json are not trusted on merge base; no trusted verify.paths recipe covers new scripts/pdd-agenda-context.mjs. Therefore no trusted clean-bootstrap confidence for the new production surface, despite manually provisioned Chromium/server and native/browser checks. Gates were not weakened. Earlier preliminary prove was explicitly terminated SIGTERM (exit-15) to rebuild final CSS; final prove finished naturally before300s timeout (fresh-prove-final.log/.exit).

## Visual review and limits
Viewed actual before390/light and final after390/light,1440/dark,320/rugby large screenshots. Crest/name/score context is readable, mobile explorer is in document flow, competition edition/hub is visible, dark crests retain contrast. Screenshots include1440/390/320 light/dark and large rugby. Public before uses a consulted production database; local after uses repository snapshot backup. Different source timestamps/day counts are expected and are not evidence of equal data coverage or a data regression. Before files preserved unchanged. Local live-state/broadcast source freshness and remote production were not modified or revalidated. Native/browser checks preserve source-status rows, favourites, TV, dates, load-more, navigation and existing team/league/news paths. Release script regenerated tracked historical evidence during execution; restored only its generated files to their original HEAD contents, preserving this feature's evidence in .local-qa.

Own server and its children stopped after completion. No foreign server killed or reused.

Extra requested capture: after/mobile-explorer-open-390.png saved with the mobile explorer expanded (390px, ES/light), external requests blocked; temporary owned server tree stopped again.

## Final targeted AC4 re-verification (supersedes previous final counts/results)
Blind review correctly identified that the earlier browser assertion only checked text/ARIA and AC4 offline case only exercised classification. Reviewed current owning prompt, UI predicate wiring, driver, runtime scenario, formal regression and browser script. Actual matchesCompetition exact predicate is now used by agenda and offline driver; the AC4 scenario checks selected identities, reset identities and actual toggleSlug follow/unfollow results.

Targeted deliberate-break: changed production matchesCompetition to accept every row. npx tsx --test tests/agendaCompetition.formal.test.ts exited1 with AssertionError in exact-selection test (selection-mutation-red.log); restored source in finally, same suite exit0 (selection-mutation-green.log). No mutation remains.

Current final commands: npm test207/207 exit0; npm run typecheck exit0; pdd lint --diff exit0 (selection-lint-final.log after browser repair); pdd test --target code exit0; CIRCLE_NODE_TOTAL=2 npm run build exit0. No server ran during build. Own production server3100 and existing Chromium145 provisioned before browser/prove.

Strengthened node scripts/verify-agenda-context.mjs initially failed because its own next action targeted a hidden Europa row after All correctly collapsed that category. Preserved timeout RED in selection-browser-red.log and repaired verifier to reopen Europa through its summary; no force click or expectation weakening. Final browser exit0 (selection-browser.log/.exit) at1440/390/320, with exact API-derived selected IDs/dates/order, complete reset restoration, follow/open via followed group/same exact identities/unfollow removal, four languages and three themes with large text. Screenshot set after/ refreshed from final build; actual refreshed390/light viewed. Other preservation suites retain their earlier passing evidence; not manually rerun during this targeted follow-up.

Final PDD_CAPABILITIES=browser,local-server pdd prove --base origin/main finished naturally within300s, exit3 (selection-prove.log/.exit). Not proved; Formal bounded1 passed/code-bound, simulated Proved, real-host run Proved, adversarial run Not proved. Merge-base still distrusts local verify edits and has no recipe covering scripts/pdd-agenda-context.mjs: trusted clean-bootstrap confidence remains unproved. Gates unchanged.

Restored only historical release evidence files regenerated by merge-base recipes. Stopped own final server tree and children. No commit/push/merge/deployment or production writes.

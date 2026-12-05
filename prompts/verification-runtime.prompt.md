---
kind: native-only
reason: Real loopback sockets, browser installation, child processes and Unix process-group cleanup must be exercised on the actual host.
---
# Autonomous local verification runtime

Owns scripts/verify-browser-suite.mjs, scripts/verify-autopilot.mjs, scripts/verify-processes.mjs and scripts/autopilot/apply-pdd-code-target.py in full. Zero new product Stories: internal verification plumbing for existing journeys.

## Dependencies

None. Preserve all existing tests and browser assertions; this module only supplies their real execution environment.

## Boundary and runtime contract

Both CLIs accept no arguments; unexpected arguments exit2 before subprocesses or sockets. verify-autopilot runs npm test,npm run typecheck,pdd test --target code sequentially,stopping at the first nonzero exit. PDD Autopilot0.1.57 itself enforces lint/prove before this repo command. Use argument arrays and shell:false; no && or shell substitutions.

verify-browser-suite requires exclusive127.0.0.1:3100:bind and close a real probe socket before any build; an occupied port fails without contacting or stopping its owner. Probe the installed Playwright Chromium with actual launch/close in an owned child. Run the full Cloudflare build with CIRCLE_NODE_TOTAL=2 and telemetry disabled,then start an owned Next production server on3100. Within a shared 120s startup deadline, require the server child's IPC confirmation of its bound port before requesting the preferences catalog, then require a successful local JSON response. Abort readiness on early child exit and fail closed on startup failure. Set RELEASE_QA_URL and EVOLUTION_QA_URL to this actual server; never advertise capabilities or remove assertions to make tests pass.

Run the existing release native group(releaseIntegration.formal,monitorContract,liveReliabilityV2,flashscoreRowStatus,operationalHealth),then verify-local-browser,verify-release-journeys,verify-evolution3-browser and verify-evolution3-regressions,all serially. These replace the three separately provisioned browser recipes with one complete integration recipe whose when globs are their union. needs=[] means this command provisions and validates its own prerequisites; missing browser/server is a failing command,never a skipped check. No network credential provisioning,production writes,paid services or AI calls.

The shared subprocess supervisor owns each spawned process group for both CLIs. On completion,error,SIGINT or SIGTERM,terminate only groups created by this invocation(SIGTERM then SIGKILL after2s if still present),preserve nonzero exit,and never signal PID1,the caller,systemd or an existing server. Retain ownership through descendant cleanup even after the group leader exits. The first interruption determines the exit status and repeated signals do not interrupt cleanup. Child output is inherited without truncation,including payloads over4KiB. Handle spawn errors and readiness timeouts as failures. Build finishes before browser journeys start.

## Error mapping

Success exit0; argument misuse2; occupied port,missing browser,build failure,server error/timeout and failing assertion nonzero. Signal interruption exits130/143 after own-child cleanup. No fallback or successful receipt on partial verification.

## Real-host verification

A real listener on3100 must survive a rejected invocation; unexpected CLI args must not start a child. Positive full run builds the app,serves real HTTP and executes every named harness. After exit3100 must be free. Fresh verification must temporarily force one named harness to fail,observe nonzero propagation and port cleanup,then restore and verify green. Also deliberately break the occupied-port failure status and verify cleanup of real descendants that ignore SIGTERM. The installed0.1.57 parseSafeCommand must accept the trusted workflow command and reject the old shell chain. Separately preserve code-target selection in native PDD gate so it cannot call the hosted interpreter.

## Version-pinned local PDD adapter

apply-pdd-code-target.py accepts exactly one existing package root and requires package.json version0.1.57. Its public apply(package_root) returns true only after replacing exactly one [pddBin, 'test'] argv array in src/autopilot/verify-gate.mjs with [pddBin, 'test', '--target', 'code'];already patched returns false. No other gate is removed or edited. Refuse unknown versions,source shape,symlink escape or conflicting backup. Save original bytes in a sibling .rugbynow-original file exclusively,then write a sibling temporary file exclusively,preserve mode and replace atomically. Errors exit1,usage2,success/idempotence0. This is a disclosed local restriction,not a new official PDD release or a trust bypass. Native tests cover refusal without mutation,idempotence and exact source preservation;verify actual imported0.1.57 gate syntax/command acceptance after installation.


## Consolidated product coverage

The browser suite preserves all former native/browser commands and now also runs scripts/verify-agenda-context.mjs and scripts/verify-smart-highlights.mjs against its actual owned3100 production server. Set AGENDA_QA_URL and HIGHLIGHTS_QA_URL to the same owned base. Before the full production build, run the isolated recovered News tests with their own deterministic fixture/dev server; wait for cleanup before building. All former patterns and the new agenda/highlight/news/adapter patterns are unioned into the self-provisioning local-browser recipe (needs[]). Standalone recipes requiring a nonexistent caller server must not duplicate or replace these checks. No claimed capabilities,omitted assertions or concurrent builds/browsers.

The integrated browser gate also runs verify-simplicity.mjs against the owned server, after all previous suites. SIMPLICITY_QA_URL is that same owned loopback origin. Preserve prior assertions; the calendar canonical and distinct initial previews follow the approved simplicity Story, with complete future fixture identity parity verified by the new journey.

The existing browser gate also runs verify-match-center.mjs in sequence after verify-simplicity.mjs. MATCH_CENTER_QA_URL is the same owned loopback origin. Previous journeys and assertions remain mandatory.

Run verify-agenda-stability.mjs and verify-ad-browser.mjs serially before verify-local-browser.mjs against the same owned origin using STABILITY_QA_URL and AD_QA_URL. The public default AdSense path checks zero attempted requests in the browser; dormant lifecycle remains covered by native adapter tests. No existing journeys are removed. Verify a populated Match Center history and 16 standings as well as absence for unsupported data.

The production-build browser suite also runs verify-sevens-calendar.mjs against the same owned server. It requires all nine reviewed venue records in initial HTML, civil dates, four languages/three themes at desktop/mobile, a native keyboard disclosure, localized search, attribution and existing league links. Preserve all previous journeys. Native CLI tests include all Python dispatcher/discovery regressions through tests/autopilotDiscovery.test.ts; no model or sporting writes are permitted.

Browser regressions retain all assertions: await the restored highlight state and focus before checking it; await in-flight mocked routes before closing Match Center contexts. Directory assertions select the directory link, not a hidden mobile sidebar duplicate.

Run verify-adsense-value.mjs after all previous browser journeys on the same owned server using INSIGHTS_QA_URL. It exercises real default Insights server HTML, snapshot selections, linked match details, localized trust pages and absent advertising requests. No existing journeys are removed.

The local integration suite also runs verify-smart-calendar.mjs against its same owned server, with CALENDAR_QA_URL set to that origin. Preserve every existing journey.

The same local server runs verify-live-experience.mjs with clearly labeled browser-only observed-state fixtures for LIVE zero minute, HT, FT and terminal qualifier transitions. This never establishes production feed latency.

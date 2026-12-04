# Autopilot queue and verified competition discovery

Owns `scripts/autopilot/queue_policy.py` and `scripts/autopilot/competition_discovery.py` in full. The dispatcher, PDD process adapter and opportunity publisher are legacy wiring verified at their native boundaries.

## Behavior

- A reviewed catalog identifies a tournament by canonical competition slug and explicit edition. A listed source is consulted over HTTPS only when its catalog entry records explicit permission for automated reuse. Manual references supply reviewed facts and are never fetched. Approved feeds are bounded JSON and use an exact source URL with redirects disabled. Duplicate identity, malformed rows, conflicting source records and stale or invalid inventory fail closed. A partial source run reports its failures, returns failure from the CLI and proposes no issues.
- Compare active and upcoming editions in the next 120 days against the complete git-tracked RugbyNOW snapshot. Use explicit edition aliases and match dates, optional known fixture totals/ranges and no display-name guessing. Report missing competitions, editions, absent matches, date discrepancies and incomplete known counts. Unknown participants, scores and dates are never filled by inference. Keep a stable fingerprint per issue kind, slug and edition. Sort by start date and allow zero production mutations.
- Dispatch P0 first, then dated verified event-gap issues within 14 days, then remaining priority or ready labels, with issue number as the stable tie breaker. Unmet explicit dependencies, review-required labels, open PR coverage and current holds yield visible exclusion reasons. Transient outcomes defer by bounded cooldown while other eligible tasks can proceed. Human review outcomes and unexplained failures need review.
- A working label yields eligibility only if the local checkpoint identifies a registered worktree for this issue, the local worker slot and PDD tick are idle, and the engine can arbitrate the GitHub lease. Resume using the same tree with its dirty and untracked work and re-verify through PDD in observe. Keep the recovered tree after the tick. A missing or ambiguous checkpoint is reported for review.
- PDD retains the existing verification and approval gates. Local audit and monitor use no model. Optional research runs at most once in 7 days per recorded attempt, skips active dispatch/AI and quota pauses, and uses the existing Medium subscription wrapper.

## Integration boundaries

- CLI: python3 scripts/autopilot/competition_discovery.py with optional --catalog, --inventory and --today. It writes a JSON report to stdout, returns zero for a valid report with or without gaps and returns nonzero on input or source failure.
- The daily cloud publisher uses the GitHub issue history for the shared UTC creation cap and deduplication. Local research saves proposals without creating issues. Only verified deterministic event issues can carry dispatcher date metadata. Existing created issues, human approval gates and historical PRs are respected.
- Dispatcher native boundaries are GitHub issue/dependency metadata, POSIX locks, registered Git worktrees and PDD 0.1.57 CLI/runner. An unresolved review is surfaced, and no scheduler path publishes production or merges.

## Dependencies

None.

The production daily cloud workflow owns deterministic publication, writes no repository content or sports database, runs the same checked Python publisher with only the repository GITHUB_TOKEN, caps issues by complete GitHub UTC-day history and preserves reports in job summaries without extra artifact storage. The local research service never publishes deterministic issues. The existing operational health workflow is independently scheduled, retains strict checks and manual artifact handling. Native scenarios run actual Python regression suites through tests/autopilotDiscovery.test.ts.

Reject duplicate canonical competition/edition aliases and duplicate edition/host identities, even when event IDs differ. Empty competition or season inventory is incomplete, never evidence of missing tournaments. A failed calendar read yields zero proposals and zero writes.

An interrupted checkpoint requires verified original-tree recovery even if pdd:working was released. Failed identity/active/ambiguous trees retain checkpoint for review, never fall back to fresh work. Only a persisted pre-work idle, recognized pre-work skipped (never claim-lost), or parked classify/beef receipt without a recorded or existing tree permits a fresh retry; retain its original quota/outage cooldown. Opportunity fingerprints use canonical competition slug, normalized edition, discipline and gender scope, independent of display/event IDs.

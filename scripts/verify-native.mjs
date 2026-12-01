import { spawnSync } from 'node:child_process';
const files = ['tests/liveHealth.test.ts', 'tests/matchBroadcasts.test.ts', 'tests/news.test.ts',
  'tests/newsReconciliation.test.ts', 'tests/newsSources.test.ts', 'tests/advertisingLifecycle.test.ts', 'tests/sitemapDates.test.ts',
  'tests/officialWatchDirectory.test.ts'];
const result = spawnSync(process.execPath, ['node_modules/tsx/dist/cli.mjs', '--test', ...files], { stdio: 'inherit', env: process.env });
process.exitCode = result.status ?? 1;

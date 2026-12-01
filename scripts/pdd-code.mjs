// Offline PDD verification adapter. Executes the production modules, never a model.
// argv: <surface> [JSON pointers...]; stdin: JSON operation input.
// stdout: JSON value (undefined pointer -> null), or an array for multiple pointers.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { assessLiveMonitor } = require('../lib/liveHealth.ts');
const { getScheduledLnrKickoff, replaceLnrBroadcastRound } = require('../lib/lnrBroadcastIntegrity.ts');
const { getConfirmedMatchBroadcasts } = require('../lib/matchBroadcasts.ts');
const { initialAdLifecycle, transitionAdLifecycle, isAdPlacementHidden } = require('../lib/advertisingLifecycle.ts');
const { sitemapDateFields } = require('../lib/sitemapDates.ts');
const { reconcileNews } = require('../lib/newsReconciliation.ts');
const { NEWS_DIRECTORIES, NEWS_MARKETS, NEWS_SOURCES } = require('../lib/newsSources.ts');
const { getOfficialWatchDirectory } = require('../lib/officialWatchDirectory.ts');

try {
  const input = JSON.parse(readFileSync(0, 'utf8') || '{}');
  let result;
  switch (process.argv[2]) {
    case 'live': result = assessLiveMonitor(input); break;
    case 'broadcast':
      result = input.op === 'replace' ? replaceLnrBroadcastRound(input.previous, input.round)
        : input.op === 'lookup' ? getConfirmedMatchBroadcasts(input.query, input.listings)
        : getScheduledLnrKickoff(input);
      break;
    case 'advertising': {
      const state = input.events.reduce(transitionAdLifecycle, input.state || initialAdLifecycle());
      result = { ...state, hidden: isAdPlacementHidden(state.delivery) };
      break;
    }
    case 'sitemap': result = sitemapDateFields(input); break;
    case 'news': result = reconcileNews(input); break;
    case 'sources': result = { markets: NEWS_MARKETS, sources: NEWS_SOURCES, directories: NEWS_DIRECTORIES }; break;
    case 'watch': result = getOfficialWatchDirectory(input.country); break;
    default: throw new Error('Unknown offline PDD surface');
  }
  const pointers = process.argv.slice(3);
  const values = pointers.map(pointer => pointer.split('/').slice(1).reduce((value, key) => value?.[key.replace(/~1/g, '/').replace(/~0/g, '~')], result) ?? null);
  console.log(JSON.stringify(pointers.length === 0 ? result : pointers.length === 1 ? values[0] : values));
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Offline verification failed');
  process.exitCode = 1;
}

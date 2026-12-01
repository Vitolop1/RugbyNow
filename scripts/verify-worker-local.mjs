import assert from 'node:assert/strict';
import { writeFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

const base = 'http://127.0.0.1:8787/api/live-monitor';
const object = 'rugbynow-opennext-cache/rugbynow-monitor/lnr-live-latest.json';
const env = { ...process.env, WRANGLER_SEND_METRICS: 'false' };
for (const key of Object.keys(env)) if (/SUPABASE|CLOUDFLARE_API|CF_API|API_SPORTS|NODE_OPTIONS/i.test(key)) delete env[key];
const run = args => {
  const result = spawnSync(process.execPath, ['--require', resolve('scripts/local-verification-preload.cjs'),
    'node_modules/wrangler/bin/wrangler.js', 'r2', 'object', ...args,
    '--local', '--persist-to', '.local-qa/wrangler'], { encoding: 'utf8', env });
  assert.equal(result.status, 0, `local R2 command failed: ${result.stderr}`);
};
mkdirSync('.local-qa', { recursive: true });
const first = await fetch(base);
assert.equal(first.status, 200);
assert.equal(first.headers.get('cache-control'), 'no-store');
const initial = await first.json();
assert.equal(initial.health.production.state, 'not-verified');
const put = report => {
  writeFileSync('.local-qa/live-monitor-fixture.json', JSON.stringify(report));
  run(['put', object, '--file', '.local-qa/live-monitor-fixture.json']);
};
try {
  const report = { mode: 'shadow', writesResults: false, status: 'idle', sources: [], finishedAt: new Date().toISOString() };
  put(report);
  const idle = await (await fetch(base)).json();
  assert.equal(idle.health.scheduler.state, 'healthy');
  assert.equal(idle.health.source.state, 'idle');
  assert.equal(idle.health.production.state, 'not-verified');
  put({ ...report, finishedAt: new Date(Date.now() + 86400000).toISOString() });
  const future = await (await fetch(base)).json();
  assert.equal(future.health.scheduler.state, 'unavailable');
  assert.equal(future.delayed, true);
  const rejected = await fetch(base, { method: 'POST' });
  assert.equal(rejected.status, 405);
  assert.equal(rejected.headers.get('allow'), 'GET');
  console.log(JSON.stringify({ passed: true, runtime: 'local workerd', idle: idle.health.source.state, production: idle.health.production.state, future: future.health.scheduler.state, postStatus: rejected.status }));
} finally {
  if (initial.report) put(initial.report);
  else run(['delete', object]);
}

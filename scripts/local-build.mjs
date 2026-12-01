import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';

const command = process.argv[2];
if (!['build:next', 'build', 'typecheck'].includes(command)) throw new Error('Choose build:next, build or typecheck');
for (const file of ['.env', '.env.local', '.env.production', '.env.production.local', '.dev.vars']) {
  if (existsSync(file)) throw new Error(`Local verification refuses credential-bearing environment file: ${file}`);
}
const env = { ...process.env, NEXT_TELEMETRY_DISABLED: '1', WRANGLER_SEND_METRICS: 'false',
  NODE_OPTIONS: `--require ${JSON.stringify(resolve('scripts/local-verification-preload.cjs'))}` };
for (const key of Object.keys(env)) {
  if (/SUPABASE|API_SPORTS|CLOUDFLARE_API|CF_API|RUGBY_API|NEXT_PUBLIC_GA|GOOGLE_ANALYTICS/i.test(key)) delete env[key];
}
const npm = join(dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js');
const result = spawnSync(process.execPath, [npm, 'run', command], { stdio: 'inherit', env });
process.exitCode = result.status ?? 1;

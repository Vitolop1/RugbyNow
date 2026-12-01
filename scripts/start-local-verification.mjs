import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';

for (const file of ['.env', '.env.local', '.env.development', '.env.development.local', '.dev.vars']) {
  if (existsSync(file)) throw new Error(`Local verification refuses credential-bearing environment file: ${file}`);
}
const env = { ...process.env, NEXT_TELEMETRY_DISABLED: '1', WRANGLER_SEND_METRICS: 'false' };
for (const key of Object.keys(env)) {
  if (/SUPABASE|API_SPORTS|CLOUDFLARE_API|CF_API|RUGBY_API|NEXT_PUBLIC_GA|GOOGLE_ANALYTICS|NODE_OPTIONS/i.test(key)) delete env[key];
}
const worker = process.argv[2] === 'worker';
const target = worker
  ? ['node_modules/wrangler/bin/wrangler.js', 'dev', '--local', '--ip', '127.0.0.1', '--port', '8787', '--inspector-port', '9231', '--persist-to', '.local-qa/wrangler']
  : ['node_modules/next/dist/bin/next', 'dev', '--webpack', '--hostname', '127.0.0.1', '--port', '3100'];
const child = spawn(process.execPath, ['--require', resolve('scripts/local-verification-preload.cjs'), ...target],
{ stdio: 'inherit', env });
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
child.on('exit', code => { process.exitCode = code ?? 1; });

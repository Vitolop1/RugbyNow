// Prompt: prompts/verification-runtime.prompt.md

import { once } from 'node:events';
import { createServer } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
import { superviseProcesses } from './verify-processes.mjs';

if (process.argv.length !== 2) {
  console.error('No arguments accepted');
  process.exit(2);
}

const hostname = '127.0.0.1';
const port = 3100;
const base = `http://${hostname}:${port}`;
const env = {
  ...process.env,
  CIRCLE_NODE_TOTAL: '2',
  NEXT_TELEMETRY_DISABLED: '1',
  WRANGLER_SEND_METRICS: 'false',
  RELEASE_QA_URL: base,
  AGENDA_QA_URL: base,
  HIGHLIGHTS_QA_URL: base,
  EVOLUTION_QA_URL: base,
  SIMPLICITY_QA_URL: base,
  MATCH_CENTER_QA_URL: base,
  STABILITY_QA_URL: base,
  AD_QA_URL: base,
  INSIGHTS_QA_URL: base,
  CALENDAR_QA_URL: base,
};
const processes = superviseProcesses();

async function probePort() {
  // Never reuse or terminate an unknown listener. Fail before build if the port is occupied.
  const socket = createServer(connection => connection.destroy());
  await new Promise((resolve, reject) => {
    socket.once('error', reject);
    socket.listen(port, hostname, () => socket.close(error => error ? reject(error) : resolve()));
  });
}

async function startServer() {
  const startupDeadline = AbortSignal.timeout(120000);
  const failed = new AbortController();
  const signal = AbortSignal.any([processes.signal, startupDeadline, failed.signal]);
  // Use the installed Next worker's IPC handshake to confirm it bound the port
  // before sending any HTTP request. The initial bind probe alone cannot do that.
  const server = processes.launch(process.execPath, ['node_modules/next/dist/server/lib/start-server.js'], {
    env: { ...env, NODE_ENV: 'production', NEXT_RUNTIME: 'nodejs', NEXT_PRIVATE_WORKER: '1' },
    ipc: true,
  });
  void server.status.then(({ error, code, signal: exitSignal }) => {
    failed.abort(error ?? new Error(`Owned server exited with ${exitSignal ?? code}`));
  });

  try {
    const [worker] = await once(server.child, 'message', { signal });
    if (!worker?.nextWorkerReady) throw new Error('Owned Next worker did not initialize');
    server.child.send({
      nextWorkerOptions: { dir: process.cwd(), hostname, port, isDev: false },
    }, error => {
      if (error) failed.abort(error);
    });
    const [ready] = await once(server.child, 'message', { signal });
    if (!ready?.nextServerReady || String(ready.port) !== String(port)) {
      throw new Error('Owned Next server did not confirm the expected port');
    }

    while (!signal.aborted) {
      try {
        const response = await fetch(base + '/api/preferences-catalog', {
          redirect: 'error',
          signal: AbortSignal.any([signal, AbortSignal.timeout(1500)]),
        });
        if (response.ok) {
          await response.json();
          signal.throwIfAborted();
          return failed.signal;
        }
        await response.body?.cancel();
      } catch {
        signal.throwIfAborted();
      }
      await delay(250, undefined, { signal });
    }
    signal.throwIfAborted();
  } catch (error) {
    if (startupDeadline.aborted && !failed.signal.aborted && !processes.signal.aborted) {
      throw new Error('Owned local server did not become ready within 120 seconds');
    }
    signal.throwIfAborted();
    throw error;
  }
}

try {
  await probePort();
  await processes.run(process.execPath, ['--input-type=module', '--eval',
    "import { chromium } from 'playwright'; const browser = await chromium.launch(); await browser.close();",
  ], { env });
  await processes.run(process.execPath, ['--import', 'tsx', '--test', 'tests/news-editorial.test.mjs', 'tests/newsEditorialText.test.ts'], { env });
  await processes.run('npm', ['run', 'build'], { env });
  const serverExit = await startServer();

  await processes.run(process.execPath, [
    '--import', 'tsx', '--test',
    'tests/releaseIntegration.formal.test.ts',
    'tests/monitorContract.test.ts',
    'tests/liveReliabilityV2.test.ts',
    'tests/flashscoreRowStatus.test.ts',
    'tests/operationalHealth.test.ts',
  ], { env });
  for (const name of [
    'verify-agenda-stability.mjs',
    'verify-ad-browser.mjs',
    'verify-local-browser.mjs',
    'verify-release-journeys.mjs',
    'verify-evolution3-browser.mjs',
    'verify-evolution3-regressions.mjs',
    'verify-agenda-context.mjs',
    'verify-smart-highlights.mjs',
    'verify-simplicity.mjs',
    'verify-match-center.mjs',
    'verify-sevens-calendar.mjs',
    'verify-adsense-value.mjs',
    'verify-smart-calendar.mjs',
    'verify-live-experience.mjs',
  ]) {
    serverExit.throwIfAborted();
    await processes.run(process.execPath, ['scripts/' + name], { env });
  }
  serverExit.throwIfAborted();
} catch (error) {
  console.error(error.message);
  process.exitCode = error.exitCode ?? 1;
} finally {
  await processes.finish();
}

if (!process.exitCode) {
  console.log('All existing local integration journeys passed on an owned production server.');
}

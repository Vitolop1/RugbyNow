import assert from "node:assert/strict";
import test from "node:test";
import { once } from "node:events";
import { createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import { superviseProcesses } from "../scripts/verify-processes.mjs";

test("Match Center Story visits the real local fixture API and browser surface", { timeout: 600000 }, async () => {
  const probe = createServer();
  probe.listen(0, "127.0.0.1");
  await once(probe, "listening");
  const port = probe.address().port;
  await new Promise((resolve, reject) => probe.close(error => error ? reject(error) : resolve()));

  const processes = superviseProcesses();
  const base = `http://127.0.0.1:${port}`;
  const env = { ...process.env, NEXT_TELEMETRY_DISABLED: "1", CIRCLE_NODE_TOTAL: "2",
    MATCH_CENTER_QA_URL: base, MATCH_CENTER_QA_OUTPUT: ".local-qa/match-center-story" };
  try {
    const server = processes.launch(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--webpack",
      "--hostname", "127.0.0.1", "--port", String(port)], { env });
    const failure = new AbortController();
    void server.status.then(() => failure.abort(new Error("The owned Next dev server exited")));
    const signal = AbortSignal.any([processes.signal, failure.signal, AbortSignal.timeout(120000)]);
    while (true) {
      try {
        const response = await fetch(base + "/api/preferences-catalog", { signal });
        if (response.ok) {
          await response.json();
          break;
        }
        await response.body?.cancel();
      } catch {
        signal.throwIfAborted();
      }
      await delay(250, undefined, { signal });
    }
    assert.equal(server.child.exitCode, null);
    await processes.run(process.execPath, ["scripts/verify-match-center.mjs"], { env });
  } finally {
    await processes.finish();
  }
});

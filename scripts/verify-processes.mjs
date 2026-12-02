// Prompt: prompts/verification-runtime.prompt.md

import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

export function superviseProcesses() {
  const groups = new Set();
  const controller = new AbortController();
  let signalExitCode;

  function signalGroup(pid, signal) {
    if (!pid || pid <= 1 || pid === process.pid) return false;
    try {
      process.kill(-pid, signal);
      return true;
    } catch (error) {
      if (error.code === 'ESRCH') return false;
      throw error;
    }
  }

  async function terminate(pid) {
    if (!signalGroup(pid, 'SIGTERM')) return;
    const deadline = performance.now() + 2000;
    while (signalGroup(pid, 0)) {
      const remaining = deadline - performance.now();
      if (remaining <= 0) {
        signalGroup(pid, 'SIGKILL');
        return;
      }
      await delay(Math.min(50, remaining));
    }
  }

  function stop(group) {
    group.stopping ??= terminate(group.child.pid).finally(() => groups.delete(group));
    return group.stopping;
  }

  function interrupt(signal, code) {
    if (controller.signal.aborted) return;
    signalExitCode = code;
    controller.abort(new Error(`Interrupted by ${signal}`));
    // Start closing children even while a caller is awaiting a child exit.
    for (const group of groups) void stop(group).catch(error => console.error(error.message));
  }

  const onInterrupt = () => interrupt('SIGINT', 130);
  const onTerminate = () => interrupt('SIGTERM', 143);
  process.on('SIGINT', onInterrupt);
  process.on('SIGTERM', onTerminate);

  function launch(bin, args, { env = process.env, ipc = false } = {}) {
    controller.signal.throwIfAborted();
    const child = spawn(bin, args, {
      stdio: ipc ? ['inherit', 'inherit', 'inherit', 'ipc'] : 'inherit',
      env,
      shell: false,
      detached: true,
    });
    const status = new Promise(resolve => {
      child.on('error', error => resolve({ error, code: 1 }));
      child.once('exit', (code, signal) => resolve({ code: code ?? 1, signal }));
    });
    const group = { child, status };
    groups.add(group);
    return group;
  }

  async function run(bin, args, options) {
    const group = launch(bin, args, options);
    const { code, signal, error } = await group.status;
    await stop(group);
    controller.signal.throwIfAborted();
    if (error) throw error;
    if (code !== 0) {
      const failure = new Error(`${bin} ${args.join(' ')} exited ${signal ?? code}`);
      failure.exitCode = code;
      throw failure;
    }
  }

  async function finish() {
    const results = await Promise.allSettled([...groups].map(stop));
    for (const result of results) {
      if (result.status === 'rejected') {
        console.error(result.reason.message);
        process.exitCode ||= 1;
      }
    }
    process.removeListener('SIGINT', onInterrupt);
    process.removeListener('SIGTERM', onTerminate);
    if (signalExitCode !== undefined) process.exitCode = signalExitCode;
  }

  return { signal: controller.signal, launch, run, finish };
}

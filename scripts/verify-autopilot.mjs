// Prompt: prompts/verification-runtime.prompt.md

import { superviseProcesses } from './verify-processes.mjs';

if (process.argv.length !== 2) {
  console.error('No arguments accepted');
  process.exit(2);
}

const processes = superviseProcesses();
try {
  await processes.run('npm', ['test']);
  await processes.run('npm', ['run', 'typecheck']);
  await processes.run('pdd', ['test', '--target', 'code']);
} catch (error) {
  console.error(error.message);
  process.exitCode = error.exitCode ?? 1;
} finally {
  await processes.finish();
}

import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const files = readdirSync('tests').filter(file => file.endsWith('.formal.test.ts')).map(file => `tests/${file}`);
const result = spawnSync(process.execPath, ['node_modules/tsx/dist/cli.mjs', '--test', ...files], { stdio: 'inherit', env: process.env });
process.exitCode = result.status ?? 1;

/** Bind the vendor's worktree port to the verified local checkpoint. */
import { execFileSync } from 'node:child_process';
import { lstatSync, readFileSync, realpathSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const [pddRoot, issueText, worktreePath, branchName, baseSha, stateRoot] = process.argv.slice(2);
const issue = Number(issueText);
const repo = realpathSync(process.cwd());
const git = (directory, ...args) => execFileSync('git', args, {
  cwd: directory, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
}).trim();

function checkedWorktree({ issueNumber, repoRoot, baseRef }) {
  const suffix = basename(worktreePath).slice(('issue-' + issueText).length);
  const name = 'issue-' + issueText + suffix;
  const worktree = git(repo, 'worktree', 'list', '--porcelain', '-z').split('\0\0');
  const registered = worktree.some(entry => {
    const fields = entry.split('\0');
    return fields.includes('worktree ' + worktreePath) && fields.includes('branch refs/heads/' + branchName);
  });
  const contents = git(worktreePath, 'rev-parse', '--path-format=absolute', '--git-common-dir');
  if (!Number.isSafeInteger(issue) || issue < 1 || issueNumber !== issue
      || realpathSync(repoRoot) !== repo || baseRef !== 'main' || !registered
      || realpathSync(worktreePath) !== worktreePath || !lstatSync(worktreePath).isDirectory()
      || basename(worktreePath) !== name || (suffix && !/^-[a-z0-9-]+$/.test(suffix))
      || branchName !== 'pdd/' + name
      || contents !== git(repo, 'rev-parse', '--path-format=absolute', '--git-common-dir')
      || !/^[0-9a-f]{40}$/.test(baseSha)) {
    throw Error('Resume checkpoint no longer identifies the registered issue worktree');
  }
  git(worktreePath, 'merge-base', '--is-ancestor', baseSha, 'HEAD');
  return { worktreePath, branchName, baseSha };
}

const metadata = JSON.parse(readFileSync(join(pddRoot, 'package.json'), 'utf8'));
if (metadata.name !== '@promptdriven/pdd' || metadata.version !== '0.1.57') {
  throw Error('Resume adapter requires PDD 0.1.57');
}
const { autopilotStateRoot, shortHash } = await import(pathToFileURL(join(pddRoot, 'src/shared/state-dir.mjs')));
if (autopilotStateRoot() !== stateRoot || dirname(worktreePath) !== join(stateRoot, 'worktrees', shortHash(repo))) {
  throw Error('Resume worktree is outside the pinned PDD repository state');
}
checkedWorktree({ issueNumber: issue, repoRoot: repo, baseRef: 'main' });
const { runAutopilotCommand } = await import(pathToFileURL(join(pddRoot, 'src/autopilot/cli-and-ledger.mjs')));
const result = await runAutopilotCommand({
  subcommand: 'tick',
  flags: { issue: issueText, mode: 'observe', provider: 'codex', json: true },
  deps: {
    stateRoot,
    createWorktree: checkedWorktree,
    removeWorktree: () => {}, // Keep the original tree even after interrupted verification.
  },
});
if (result.stdout) process.stdout.write(result.stdout);
if (result.stderr) process.stderr.write(result.stderr);
process.exitCode = result.exitCode;

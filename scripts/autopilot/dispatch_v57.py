#!/usr/bin/python3
"""Maintain the local observe queue; permit only one PDD tick at a time."""
import argparse
from datetime import datetime, timezone
import fcntl
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import time

from queue_policy import event_fingerprint, labels_of, outcome_hold, select_issue
from quota_policy import probe

REPO_NAME = 'Vitolop1/RugbyNow'
HOUR = 3600
CLAIM_AGE = 4 * HOUR


def hashed(value):
    return hashlib.sha256(value.encode()).hexdigest()[:20]


def read_json(path):
    if not path.exists():
        return {}
    contents = json.loads(path.read_text())
    if not isinstance(contents, dict):
        raise ValueError(f'Expected a JSON object in {path}')
    return contents


def write_json(path, value):
    with tempfile.NamedTemporaryFile(mode='w', dir=path.parent, delete=False) as pending:
        pending.write(json.dumps(value) + '\n')
    Path(pending.name).replace(path)


def try_lock(lock):
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        return True
    except BlockingIOError:
        return False


def ai_busy(state):
    with (state / 'ai.lock').open('a') as lock:
        return not try_lock(lock)


def tick_running(path):
    try:
        pid = read_json(path).get('pid')
    except (OSError, ValueError):
        return True  # Unreadable evidence cannot establish worker exit.
    if not isinstance(pid, int) or isinstance(pid, bool) or pid < 1:
        return path.exists()
    try:
        contents = (Path('/proc') / str(pid) / 'stat').read_text()
    except FileNotFoundError:
        return False
    except OSError:
        return True
    return contents.rpartition(') ')[2][:1] != 'Z'


def tree_in_use(worktree):
    for process in Path('/proc').glob('[0-9]*'):
        try:
            cwd = (process / 'cwd').readlink()
        except (FileNotFoundError, PermissionError, ProcessLookupError):
            continue
        if cwd == worktree or worktree in cwd.parents:
            return True
    return False


def git(repo, *args):
    return subprocess.run(['git', *args], cwd=repo, capture_output=True, text=True,
                          check=True, timeout=90).stdout.strip()


def matching_worktree(repo, pdd_state, issue, checkpoint, now, *, working=True):
    """Accept one proven native PDD worktree; preserve unknown or ambiguous evidence."""
    started = checkpoint.get('startedAt')
    if (checkpoint.get('issue') != issue or checkpoint.get('mode') != 'observe'
            or checkpoint.get('provider') != 'codex' or type(started) not in (int, float)
            or not started > 0 or (working and now - started < CLAIM_AGE)):
        return None
    root = pdd_state / 'worktrees' / hashed(str(repo.resolve()))
    if root.resolve() != root:
        return None
    pattern = re.compile(rf'issue-{issue}(?:-[a-z0-9-]+)?')
    records = [dict(line.split(' ', 1) for line in item.split('\0') if ' ' in line)
               for item in git(repo, 'worktree', 'list', '--porcelain', '-z').split('\0\0')]
    matches = []
    for row in records:
        path = Path(row.get('worktree', '/'))
        if path.parent != root or not pattern.fullmatch(path.name):
            continue
        branch = 'pdd/' + path.name
        if (row.get('branch') != 'refs/heads/' + branch or path.resolve() != path
                or not path.is_dir() or tree_in_use(path)):
            return None
        # Reflog entry zero records where and when PDD branched from origin/main.
        reflog = git(path, 'reflog', 'show', '--format=%H%x20%gD', '--date=unix', branch).splitlines()
        initial = re.fullmatch(r'([0-9a-f]{40}) .*@\{(\d+)\}', reflog[-1]) if reflog else None
        if not initial:
            return None
        base, created = initial.groups()
        recorded = checkpoint.get('worktree')
        if recorded is not None:
            if str(path) != recorded:
                continue
            if base != checkpoint.get('baseSha'):
                return None
        elif not started - 1 <= int(created) <= started + CLAIM_AGE:
            continue
        if checkpoint.get('baseSha', base) != base:
            return None
        matches.append((str(path), branch, base))
    return matches[0] if len(matches) == 1 else None


def gh(env, args):
    result = subprocess.run(['gh', *args], env=env, text=True, capture_output=True,
                            check=True, timeout=90)
    return json.loads(result.stdout)


def parse_receipt(raw):
    try:
        reply = json.JSONDecoder().raw_decode(raw.lstrip())[0]
    except ValueError:
        return {}
    return reply if isinstance(reply, dict) else {}


def is_prework_receipt(receipt):
    status = receipt.get('status')
    if status == 'idle':
        return True
    if status == 'parked':
        return receipt.get('stage') in {'classify', 'beef'}
    return status == 'skipped' and receipt.get('reason') in {
        'blocked-by', 'bundled-child', 'local-lock-busy', 'claim-not-acquired',
    }


def get_hold(state, issue):
    hold = read_json(state / f'hold-{issue}.json')
    if not hold:
        return None
    if hold.get('v') == 2:
        return hold
    receipts = sorted(state.glob(f'tick-{issue}-*.json'))
    if receipts:
        receipt = parse_receipt(receipts[-1].read_text())
        if receipt.get('status') in {'parked', 'skipped'}:
            return outcome_hold(receipt, 0, hold.get('at', 0), {})
    return {'reason': 'review:legacy-checkpoint'}


def dispatch(args, home, repo, state, env, lock):
    pdd_state = Path(env['PDD_STATE_DIR']) / 'autopilot'
    busy = ai_busy(state) or tick_running(pdd_state / 'locks' / (hashed(REPO_NAME.lower()) + '.tick.lock'))
    if busy:
        print(json.dumps({'status': 'active-worker', 'modelCalls': 0}))
        return 0
    if not args.plan:
        subprocess.run(['git', 'fetch', 'origin', 'main'], cwd=repo, env=env, check=True, timeout=90)
    prs = gh(env, ['pr', 'list', '--repo', REPO_NAME, '--state', 'open', '--limit', '100',
                   '--json', 'number,closingIssuesReferences,body'])
    issues = gh(env, ['issue', 'list', '--repo', REPO_NAME, '--state', 'open',
                      '--label', 'pdd:autopilot', '--limit', '100',
                      '--json', 'number,title,body,labels,author'])
    if len(prs) >= 100 or len(issues) >= 100:
        raise ValueError('Queue read limit reached; require complete GitHub results')
    covered = {item['number'] for pr in prs for item in pr.get('closingIssuesReferences', [])}
    for pr in prs:
        covered.update(int(n) for n in re.findall(
            r'(?i)\b(?:closes|fixes|resolves)\s+#(\d+)', pr.get('body') or ''))
    now = time.time()
    legacy = read_json(state / 'checkpoint.json')
    recoverable = {}
    holds = {}
    for issue in issues:
        number = issue['number']
        hold = get_hold(state, number)
        if hold is not None:
            holds[number] = hold
        if number in covered:
            continue
        working = 'pdd:working' in labels_of(issue)
        checkpoint = read_json(state / f'checkpoint-{number}.json') or legacy
        if checkpoint.get('issue') != number and not working:
            continue
        if checkpoint.get('issue') == number and checkpoint.get('resuming'):
            holds[number] = {'reason': 'review:resumed-worker-interrupted'}
            continue
        worktree = matching_worktree(repo, pdd_state, number, checkpoint, now, working=working)
        if worktree:
            recoverable[number] = worktree
        else:
            receipt_path = state / f"tick-{number}-{int(checkpoint.get('startedAt', 0))}.json"
            receipt = parse_receipt(receipt_path.read_text()) if receipt_path.exists() else {}
            # Only known pre-work outcomes may retry without an original tree.
            # Unknown, parked, active or ambiguous work must never become fresh.
            prework = (not working and not checkpoint.get('worktree')
                       and is_prework_receipt(receipt)
                       and not any((pdd_state / 'worktrees' / hashed(str(repo.resolve()))).glob(f'issue-{number}*')))
            if not prework:
                holds[number] = {'reason': 'review:unverified-original-checkpoint'}
    try:
        catalog = json.loads(git(repo, 'show', 'origin/main:scripts/autopilot/competition-catalog.json'))
    except subprocess.CalledProcessError:
        if not args.plan:
            raise
        catalog = read_json(Path(__file__).with_name('competition-catalog.json'))
    verified = {event_fingerprint(event): event for event in catalog['events']}
    blocked = set()
    utc_day = datetime.now(timezone.utc).date()
    for _ in range(len(issues) + 1):
        issue, reasons = select_issue(issues, covered, holds, blocked, recoverable, utc_day, now, verified)
        if issue is None:
            break
        pages = gh(env, ['api', '--paginate', '--slurp',
                         f'repos/{REPO_NAME}/issues/{issue}/dependencies/blocked_by?per_page=100'])
        if not [row for page in pages for row in page if row['state'] != 'closed']:
            break
        blocked.add(issue)
    pause_path = state / 'quota-pause.json'
    pause = read_json(pause_path)
    report = {'status': 'queue-planned' if issue else 'no-eligible-issue', 'issue': issue,
              'resume': issue in recoverable, 'excluded': reasons,
              'quotaPauseUntil': pause.get('retryAt')}
    print(json.dumps(report), flush=True)
    if not args.plan:
        write_json(state / 'queue.json', {'at': now, **report})
    if args.plan or not issue or pause.get('retryAt', 0) > now:
        return 0
    quota = probe()
    if not quota['ok']:
        write_json(pause_path, quota)
        print(json.dumps(quota))
        return 0
    pause_path.unlink(missing_ok=True)
    checkpoint = {'issue': issue, 'startedAt': now, 'mode': 'observe', 'provider': 'codex'}
    if issue in recoverable:
        worktree, branch, base = recoverable[issue]
        checkpoint.update(worktree=worktree, baseSha=base, resuming=True)
    else:
        checkpoint['baseSha'] = git(repo, 'rev-parse', '--verify', 'origin/main')
    if type(legacy.get('issue')) is int and legacy['issue'] != issue:
        old = state / f"checkpoint-{legacy['issue']}.json"
        if not old.exists():
            write_json(old, legacy)
    write_json(state / f'checkpoint-{issue}.json', checkpoint)
    write_json(state / 'checkpoint.json', checkpoint)
    package = home / '.local/lib/pdd-next/node_modules/@promptdriven/pdd'
    node = str(home / '.local/bin/node')
    if issue in recoverable:
        command = [node, str(Path(__file__).with_name('resume-v57.mjs')), str(package),
                   str(issue), worktree, branch, base, str(pdd_state)]
    else:
        command = [node, str(package / 'bin/pdd.mjs'), 'autopilot', 'tick', '--issue',
                   str(issue), '--mode', 'observe', '--provider', 'codex', '--json']
    result = subprocess.run(command, cwd=repo, env=env, text=True, capture_output=True,
                            pass_fds=(lock.fileno(),))
    raw = result.stdout + '\n' + result.stderr
    (state / f'tick-{issue}-{int(now)}.json').write_text(raw)
    reply = parse_receipt(result.stdout or result.stderr)
    hold = outcome_hold(reply, result.returncode, time.time(), holds.get(issue, {}))
    if reply.get('status') == 'parked' and reply.get('outage', {}).get('reason') == 'resource_exhausted':
        pause = read_json(pause_path)
        if pause.get('retryAt', 0) <= time.time():
            quota = probe()
            if not quota['ok']:
                write_json(pause_path, quota)
    if checkpoint.pop('resuming', False):
        # A returned tick has a receipt. A second interruption during resume
        # leaves the flag intact, so the next dispatcher holds for inspection.
        write_json(state / f'checkpoint-{issue}.json', checkpoint)
        write_json(state / 'checkpoint.json', checkpoint)
    write_json(state / f'hold-{issue}.json', {'v': 2, 'issue': issue, 'at': time.time(), **hold})
    print(json.dumps({'issue': issue, 'status': reply.get('status'), 'hold': hold}), flush=True)
    return result.returncode


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--plan', action='store_true', help='Read queue and checkpoint without starting a turn.')
    args = parser.parse_args()
    home = Path.home()
    repo = home / 'rugbynow'
    state = home / '.local/state/rugbynow-autopilot-v57'
    state.mkdir(parents=True, exist_ok=True, mode=0o700)
    env = dict(os.environ, PATH=str(home / '.local/bin') + ':/usr/local/bin:/usr/bin:/bin',
               PDD_STATE_DIR=str(home / '.local/state/pdd'), PDD_RUNTIME_URL='https://127.0.0.1:9',
               NEXT_TELEMETRY_DISABLED='1', WRANGLER_SEND_METRICS='false')
    with (state / 'dispatch.lock').open('a') as lock:
        if not try_lock(lock):
            print(json.dumps({'status': 'dispatch-active', 'modelCalls': 0}))
            return 0
        if not args.plan and not (state / 'enabled').exists():
            return 0
        return dispatch(args, home, repo, state, env, lock)


if __name__ == '__main__':
    raise SystemExit(main())

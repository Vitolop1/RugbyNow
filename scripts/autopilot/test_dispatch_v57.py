"""Exercise recovery with registered Git trees and real OS workers."""
from pathlib import Path
import subprocess
import tempfile
import time
import unittest
from unittest.mock import patch
from contextlib import redirect_stdout
import io, json
from types import SimpleNamespace
import dispatch_v57 as module

from dispatch_v57 import git, hashed, matching_worktree, tick_running, write_json

ISSUE = 33


class DispatchTests(unittest.TestCase):
    def test_prework_outage_retries_but_claim_loss_never_becomes_fresh(self):
        from dispatch_v57 import is_prework_receipt
        for stage in ['classify', 'beef', 'solve', 'verify', None]:
            self.assertEqual(is_prework_receipt({'status':'parked', 'stage':stage}), stage in {'classify','beef'})
        for reason in ['blocked-by', 'bundled-child', 'local-lock-busy', 'claim-not-acquired', 'claim-lost', None]:
            self.assertEqual(is_prework_receipt({'status':'skipped', 'reason':reason}), reason in {'blocked-by','bundled-child','local-lock-busy','claim-not-acquired'})

    def test_released_label_never_overwrites_unverified_checkpoint(self):
        for recorded in [False, True]:
            with tempfile.TemporaryDirectory() as folder:
                state = Path(folder)
                checkpoint = {'issue':41, 'mode':'observe', 'provider':'codex', 'startedAt':1234, 'baseSha':'a'*40}
                if recorded: checkpoint['worktree'] = '/preserved/issue-41'
                write_json(state/'checkpoint-41.json', checkpoint)
                before = (state/'checkpoint-41.json').read_bytes()
                queue = {'number':41,'labels':[{'name':'pdd:autopilot'}], 'title':'fixture'}
                with (state/'lock').open('a') as lock, patch.object(module,'ai_busy',return_value=False), patch.object(module,'tick_running',return_value=False), patch.object(module,'gh',side_effect=[[],[queue]]), patch.object(module,'matching_worktree',return_value=None), patch.object(module,'git',return_value='{"events":[]}'), redirect_stdout(io.StringIO()) as output:
                    module.dispatch(SimpleNamespace(plan=True),state,state,state,{'PDD_STATE_DIR':str(state/'pdd')},lock)
                report=json.loads(output.getvalue())
                self.assertIsNone(report['issue'])
                self.assertEqual(report['excluded']['41'],'review:unverified-original-checkpoint')
                self.assertEqual((state/'checkpoint-41.json').read_bytes(),before)

    def test_true_interruption_recovers_exact_tree_and_preserves_dirty_files(self):
        with tempfile.TemporaryDirectory() as directory:
            folder = Path(directory).resolve()
            repo, state = folder / 'repo', folder / 'state'
            repo.mkdir()
            git(repo, 'init', '-b', 'main')
            git(repo, 'config', 'user.name', 'Autopilot Fixture')
            git(repo, 'config', 'user.email', 'fixture@example.invalid')
            (repo / 'tracked').write_text('base')
            git(repo, 'add', 'tracked')
            git(repo, 'commit', '-m', 'fixture baseline')
            base = git(repo, 'rev-parse', 'HEAD')
            started = time.time() - 2
            root = state / 'worktrees' / hashed(str(repo))
            tree = root / 'issue-33'
            git(repo, 'worktree', 'add', '-b', 'pdd/issue-33', str(tree))
            (tree / 'tracked').write_text('modified checkpoint')
            (tree / 'new-file').write_text('new checkpoint')
            checkpoint = {'issue': ISSUE, 'mode': 'observe', 'provider': 'codex', 'startedAt': started}
            before = git(tree, 'status', '--short')
            now = time.time() + 4 * 3600
            self.assertIsNone(matching_worktree(repo, state, ISSUE, checkpoint, started + 1))
            self.assertIsNone(matching_worktree(repo, state, ISSUE, {}, now))
            worker = subprocess.Popen(['sleep', '30'], cwd=tree)
            try:
                self.assertIsNone(matching_worktree(repo, state, ISSUE, checkpoint, now))
                lock = folder / 'tick.json'
                write_json(lock, {'pid': worker.pid})
                self.assertTrue(tick_running(lock))
            finally:
                worker.terminate()
                worker.wait(timeout=5)
            self.assertFalse(tick_running(lock))
            self.assertEqual(matching_worktree(repo, state, ISSUE, checkpoint, now),
                             (str(tree), 'pdd/issue-33', base))
            self.assertEqual(git(tree, 'status', '--short'), before)
            self.assertEqual((tree / 'new-file').read_text(), 'new checkpoint')
            self.assertIsNone(matching_worktree(repo, state, ISSUE,
                                               {**checkpoint, 'baseSha': '0' * 40}, now))
            other = root / 'issue-33-alt'
            git(repo, 'worktree', 'add', '-b', 'pdd/issue-33-alt', str(other))
            self.assertIsNone(matching_worktree(repo, state, ISSUE, checkpoint, now))
            pinned = {**checkpoint, 'worktree': str(tree), 'baseSha': base}
            self.assertEqual(matching_worktree(repo, state, ISSUE, pinned, now),
                             (str(tree), 'pdd/issue-33', base))


if __name__ == '__main__':
    unittest.main()

"""Finite queue grids for current urgency, exclusion and retry transitions."""
from datetime import date
from itertools import permutations
import unittest

from queue_policy import event_fingerprint, outcome_hold, select_issue


def issue(number, *labels, body=""):
    return {"number": number, "author": {"login": "Vitolop1"}, "title": f"Issue {number}", "body": body,
            "labels": [{"name": label} for label in labels]}


class QueuePolicyTests(unittest.TestCase):
    def test_urgency_is_stable_across_input_orders(self):
        event = {"competitionSlug": "svns-test", "id": "test-event", "startsOn": "2026-12-05", "source": "https://www.world.rugby/news/123",
                 "name": "Test Sevens", "season": "2026/27"}
        fingerprint = event_fingerprint(event)
        catalogue = {fingerprint: event}
        event_issue = issue(6, "priority:P1", "pdd:opportunity",
                            body=(f"<!-- rugbynow:opportunity:{fingerprint} -->\n"
                                  "<!-- rugbynow:event-start:2026-12-05 -->\n"
                                  f"[fuente]({event['source']})"))
        event_issue.update(author={"login": "github-actions[bot]"},
                           title="[P1][Oportunidad] Verificar cobertura de Test Sevens 2026/27")
        items = (issue(1, "priority:P2"), issue(2, "priority:P1"), event_issue,
                 issue(10, "priority:P0"))
        for ordering in permutations(items):
            picked, reasons = select_issue(ordering, set(), {}, set(), set(), date(2026, 12, 4), 100, catalogue)
            self.assertEqual(picked, 10)
            self.assertEqual(reasons, {})
        self.assertEqual(select_issue(items[:-1], set(), {}, set(), set(), date(2026, 12, 4), 100, catalogue)[0], 6)
        self.assertEqual(select_issue(items[:-1], set(), {}, set(), set(), date(2026, 11, 10), 100, catalogue)[0], 2)

        forged = {**event_issue, "author": {"login": "stranger"}}
        self.assertEqual(select_issue([items[1], forged], set(), {}, set(), set(),
                                      date(2026, 12, 4), 100, catalogue)[0], 2)
        wrong_date = {**event_issue, "body": event_issue["body"].replace("2026-12-05", "2026-12-06")}
        self.assertEqual(select_issue([items[1], wrong_date], set(), {}, set(), set(),
                                      date(2026, 12, 4), 100, catalogue)[0], 2)

    def test_holds_dependencies_and_interrupted_work(self):
        items = (issue(1), issue(2, "pdd:working"), issue(3, "pdd:approval"), issue(4))
        for busy in (False, True):
            for time in (99, 100):
                recoverable = set() if busy else {2}
                picked, reasons = select_issue(items, {1}, {4: {"retryAt": 100, "reason": "timeout"}},
                                               {2} if time == 99 else set(), recoverable,
                                               date(2026, 12, 4), time)
                expected = None if time == 99 else (4 if busy else 2)
                self.assertEqual(picked, expected)
                self.assertEqual(reasons[1], "covered-by-open-pr")
                self.assertEqual(reasons[3], "human-review-label")

    def test_transients_expire_with_bounded_attempts_and_review_does_not(self):
        hold = {}
        for attempt in range(1, 4):
            hold = outcome_hold({"status": "parked", "outage": {"reason": "network"}}, 0, 100, hold)
            self.assertEqual(hold["attempts"], attempt)
            self.assertGreater(hold["retryAt"], 100)
        hold = outcome_hold({"status": "parked"}, 0, 100, hold)
        self.assertEqual(hold["reason"], "review:transient-retry-limit")
        self.assertNotIn("retryAt", hold)
        self.assertIsNone(outcome_hold({"status": "skipped", "reason": "blocked-by"}, 0, 100, {})["attempts"])


if __name__ == "__main__":
    unittest.main()

class StableFingerprintTests(unittest.TestCase):
    def test_display_id_does_not_change_canonical_edition_fingerprint(self):
        from queue_policy import event_fingerprint
        event = {'competitionSlug':'svns-test', 'id': 'old', 'competitionSlug': 'svns-cape-town', 'season': '2026/2027', 'discipline': 'rugby-sevens', 'genders': ['women','men']}
        self.assertEqual(event_fingerprint(event), event_fingerprint({**event, 'id':'new', 'season':'2026/27', 'genders':['men','women']}))
        self.assertNotEqual(event_fingerprint(event), event_fingerprint({**event, 'season':'2027/2028'}))

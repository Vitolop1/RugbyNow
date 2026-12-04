"""Real CLI, inventory identity, and bounded feed transport regressions."""
from datetime import date
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import subprocess
import sys
import tempfile
from threading import Thread
import unittest
from urllib.error import HTTPError

from competition_discovery import audit, fetch_json, read_wiki_calendar

ROOT = Path(__file__).resolve().parent
SOURCE = "https://www.world.rugby/news/1045878/example"
TODAY = date(2026, 12, 4)
EVENT = {"id": "test-sevens-2026", "name": "Test Sevens", "city": "Cape Town",
         "competitionSlug": "svns-cape-town", "competitionAliases": ["svns-test"],
         "season": "2026/27", "seasonAliases": ["2026/2027"], "source": SOURCE,
         "startsOn": "2026-12-05", "endsOn": "2026-12-06", "expectedFixtures": 2}
CATALOG = {"events": [EVENT], "feeds": []}
INVENTORY = {"generatedAt": "2026-12-04T08:00:00Z",
             "competitions": [{"id": 1, "slug": "svns-test"}],
             "seasons": [{"id": 2, "competition_id": 1, "name": "2026/2027"}],
             "matches": [{"id": 3, "season_id": 2, "match_date": "2026-12-05"},
                         {"id": 4, "season_id": 2, "match_date": "2026-12-06"}]}
WIKI = {"parse": {"title": "2026–27 SVNS", "revid": 123, "wikitext": """
==Tour venues==
{| class="wikitable"
|+ 2026–27 itinerary
! Leg
! Stadium
! City
! Dates
|-
| [[2026 South Africa Sevens|South Africa]]
| [[DHL Stadium]] || [[Cape Town]]
| align="center" | 5–6 Dec 2026
|
|
|}
==Standing==
""" }}
FEED = {"kind": "mediawiki-svns", "edition": "2026/27", "automatedAllowed": True,
        "license": "CC-BY-SA-4.0", "terms": "https://www.mediawiki.org/wiki/API:Etiquette"}


class DiscoveryTests(unittest.TestCase):
    def test_catalog_only_uses_exact_edition(self):
        def no_call(url):
            self.fail(f"Manual catalog unexpectedly fetched {url}")
        self.assertEqual(audit(CATALOG, INVENTORY, TODAY, fetch=no_call)["events"][0]["status"], "covered")
        older = {**INVENTORY, "seasons": [{**INVENTORY["seasons"][0], "name": "2026"}]}
        self.assertEqual(audit(CATALOG, older, TODAY)["events"][0]["status"], "missing-edition")

    def test_date_and_count_gaps(self):
        match = INVENTORY["matches"][0]
        for rows, expected in [([], "missing-fixtures"), ([match], "incomplete-fixtures"),
                               ([match, {**match, "id": 5, "match_date": "2026-12-07"}], "date-mismatch")]:
            result = audit(CATALOG, {**INVENTORY, "matches": rows}, TODAY)
            self.assertEqual(result["events"][0]["status"], expected)
            self.assertEqual(result["events"][0]["fixtureCount"], int(bool(rows)))

    def test_live_feed_needs_review_for_changed_or_new_dates(self):
        changed = {**WIKI, "parse": {**WIKI["parse"], "wikitext": WIKI["parse"]["wikitext"].replace("5–6", "6–7")}}
        result = audit({**CATALOG, "feeds": [FEED]}, INVENTORY, TODAY, fetch=lambda _: changed)
        self.assertEqual(result["events"][0]["startsOn"], "2026-12-05")
        self.assertEqual(result["observations"][0]["status"], "reported-date-change")
        self.assertEqual(result["observations"][0]["startsOn"], "2026-12-06")
        self.assertEqual(result["observations"][0]["sourceRevision"], 123)
        self.assertEqual(read_wiki_calendar(WIKI, "2026/27")[1][0]["city"], "Cape Town")

    def test_partial_source_failure_and_disallowed_feed(self):
        feeds = [FEED, {**FEED, "edition": "2027/28"}]
        result = audit({**CATALOG, "feeds": feeds}, INVENTORY, TODAY, fetch=lambda _: WIKI)
        self.assertFalse(result["ok"])
        self.assertEqual(result["observations"], [])
        called = []
        result = audit({**CATALOG, "feeds": [{**FEED, "automatedAllowed": False}]},
                       INVENTORY, TODAY, fetch=lambda url: called.append(url))
        self.assertFalse(result["ok"])
        self.assertFalse(called)

    def test_read_only_cli_and_invalid_snapshot(self):
        with tempfile.TemporaryDirectory() as folder:
            catalog = Path(folder) / "catalog.json"
            inventory = Path(folder) / "inventory.json"
            catalog.write_text(json.dumps(CATALOG))
            inventory.write_text(json.dumps({**INVENTORY, "competitions": [{"id": 90, "slug": "other"}], "seasons": [{"id": 91, "competition_id": 90, "name": "2026/2027"}], "matches": []}))
            command = [sys.executable, str(ROOT / "competition_discovery.py"),
                       "--catalog", str(catalog), "--inventory", str(inventory), "--today", TODAY.isoformat()]
            result = subprocess.run(command, capture_output=True, text=True, check=True)
            self.assertEqual(json.loads(result.stdout)["events"][0]["status"], "missing-competition")
            before = inventory.read_bytes()
            bad_inventory = {**INVENTORY, "generatedAt": "2026-11-10T00:00:00Z"}
            inventory.write_text(json.dumps(bad_inventory))
            failed = subprocess.run(command, capture_output=True, text=True)
            self.assertNotEqual(failed.returncode, 0)
            self.assertFalse(json.loads(failed.stdout)["ok"])
            self.assertEqual(inventory.read_text(), json.dumps(bad_inventory))
            self.assertNotEqual(before, inventory.read_bytes())

    def test_empty_inventory_and_duplicate_canonical_editions_fail_closed(self):
        with self.assertRaises(ValueError):
            audit(CATALOG, {**INVENTORY, "competitions": [], "seasons": [], "matches": []}, TODAY)
        duplicate = {**EVENT, "id": "different-event", "city": "Different city"}
        with self.assertRaises(ValueError):
            audit({"events": [EVENT, duplicate]}, INVENTORY, TODAY)
        alias = {**duplicate, "competitionSlug": "svns-test", "competitionAliases": []}
        with self.assertRaises(ValueError):
            audit({"events": [EVENT, alias]}, INVENTORY, TODAY)

    def test_transport_reads_real_http_and_rejects_redirects(self):
        class Handler(BaseHTTPRequestHandler):
            def log_message(self, *_):
                pass

            def do_GET(self):
                if self.path == "/redirect":
                    self.send_response(302)
                    self.send_header("Location", "/payload")
                    self.end_headers()
                    return
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.end_headers()
                self.wfile.write(json.dumps(WIKI).encode())

        with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server:
            worker = Thread(target=server.serve_forever, daemon=True)
            worker.start()
            try:
                origin = f"http://127.0.0.1:{server.server_port}"
                self.assertEqual(fetch_json(origin + "/payload"), WIKI)
                with self.assertRaises(HTTPError) as error:
                    fetch_json(origin + "/redirect")
                error.exception.close()
            finally:
                server.shutdown()
                worker.join()


if __name__ == "__main__":
    unittest.main()

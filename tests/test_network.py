import json
from pathlib import Path
import sys
import unittest
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from network_refresh import record, ROOT

class NetworkTests(unittest.TestCase):
    def test_retains_previous_good_records(self):
        e = {"observations": []}
        record(e, "2026-12-08", {"MX": {"status":"ok","answers":["0 mail.example.ca."]}})
        record(e, "2026-12-09", {"MX": {"status":"unavailable","answers":[]}})
        self.assertEqual(len(e["observations"]), 1)
        self.assertEqual(e["failed_types"], ["MX"])
        record(e, "2026-12-08", {"A":{"status":"NODATA","answers":[]}})
        self.assertIn("MX", e["observations"][0]["records"])
    def test_catalog_consistency(self):
        source=json.loads((ROOT/"sources/services.json").read_text())
        edition=json.loads((ROOT/"web/data.json").read_text())
        self.assertEqual(edition["count"],len(edition["rows"]))
        self.assertEqual({r["id"] for r in source},{r["id"] for r in edition["rows"]})
        self.assertEqual(len({r["id"] for r in source}),len(source))
        self.assertTrue(all(r.get("network_domain") for r in source))
        self.assertTrue(all(r["url"].startswith("https://") for r in source))

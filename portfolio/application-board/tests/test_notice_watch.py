"""Offline tests for the public notice sidecar. Never visit an actual job portal."""
from contextlib import redirect_stdout
from email.message import Message
from io import BytesIO, StringIO
import json
from pathlib import Path
import subprocess
import tempfile
import time
import unittest
from unittest.mock import patch
from urllib.error import HTTPError

from scripts import terrafar_notice_watch as watch

URL = "https://jobs.ethz.ch/job/view/ABC"
ROW = {"id": "sample", "type": "phd", "titleEn": "PhD in Urban Geography",
       "deadline": "2027-01-15", "quote": "Apply by 15 January 2027", "url": URL}


class NoticeTests(unittest.TestCase):
    def test_visible_evidence_requires_identity_and_deadline(self):
        text = "<h1>PhD in Urban Geography</h1>"
        html = text + "<p>Apply by 15&nbsp;January 2027.</p>"
        self.assertEqual(watch.classify(ROW, [watch.visible(html)], True), "confirmed")
        for page in [text + "<script>Apply by 15 January 2027</script>",
                     html.replace("2027", "2028"), html.replace("Urban", "Physical")]:
            self.assertEqual(watch.classify(ROW, [watch.visible(page)], True), "changed")
        self.assertEqual(watch.classify(ROW, [watch.visible(text + "This job has been withdrawn")], True), "withdrawn")
        self.assertEqual(watch.classify(ROW, [watch.visible("This job has been withdrawn")], True), "changed")
        self.assertEqual(watch.classify(ROW, [watch.visible(text + "This job has been withdrawn")], False), "changed")

    def test_shared_sources_do_not_borrow_a_neighbouring_date(self):
        xml = b"<rss><item><title>PhD in Urban Geography</title></item><item><description>Apply by 15 January 2027</description></item></rss>"
        docs = watch.documents("application/rss+xml", xml, None)
        self.assertEqual(watch.classify(ROW, docs, False), "changed")
        listing = dict(ROW, quoteUrl="https://www.ufz.de/index.php?en=34276",
                       quote="Closing date for applications: 15 January 2027")
        text = watch.normal(listing["quote"] + " Other vacancy Closing date for applications: 19 January 2027 " + ROW["titleEn"])
        self.assertEqual(watch.classify(listing, [text], False), "changed")
        self.assertEqual(watch.classify(listing, [watch.normal(listing["quote"] + " Leipzig " + ROW["titleEn"])], False), "confirmed")

    def test_reviewed_programme_identity_requires_both_identifiers(self):
        record = dict(ROW, id="geo-eu-cde-2027", titleEn="Copernicus Master in Digital Earth – Edition 4")
        text = "Copernicus Master in Digital Earth " + ROW["quote"]
        self.assertEqual(watch.classify(record, [watch.normal(text)], True), "changed")
        self.assertEqual(watch.classify(record, [watch.normal(text + " Call edition 4")], True), "confirmed")

    def test_all_components_of_the_quoted_deadline_must_agree(self):
        for label in ["15th of January 2027", "January 15, 2027", "15. januar 2027",
                      "15.Jan.2027", "15/01/2027", "2027-01-15", "15 Dec 2027", "16.01.2027"]:
            row = dict(ROW, quote=label)
            text = watch.normal(ROW["titleEn"] + " " + label)
            expected = "changed" if label in {"15 Dec 2027", "16.01.2027"} else "confirmed"
            self.assertEqual(watch.classify(row, [text], True), expected)

    def test_redirects_and_non_official_urls_rejected(self):
        self.assertEqual(watch.host_of(URL), "jobs.ethz.ch")
        for url in ["http://jobs.ethz.ch/a", "https://jobs.ethz.ch@other.test/",
                    "https://jobs.ethz.ch.other.test/a", "https://127.0.0.1/test",
                    "https://jobs.ethz.ch:9000/test", "https://jobs.ethz.ch//other.test"]:
            self.assertIsNone(watch.host_of(url))
        self.assertIsNone(watch.NoRedirect().redirect_request(None, None, None, None, None, URL))

    def test_network_errors_cannot_withdraw_a_notice(self):
        for code, expected in [(404, "failed"), (410, "failed"), (302, "blocked"), (429, "blocked")]:
            with self.subTest(code=code), patch.object(watch, "build_opener") as opener:
                opener.return_value.open.side_effect = HTTPError(URL, code, "unavailable", {}, None)
                self.assertEqual(watch.request(URL, time.monotonic() + 5)[0], expected)
                if code == 404:
                    self.assertEqual(watch.request(URL, time.monotonic() + 5, robots=True), ("ok", ""))

    def test_limit(self):
        data = BytesIO(b"x" * (watch.LIMIT + 1))
        data.geturl = lambda: URL
        data.status = 200
        data.headers = Message()
        with patch.object(watch, "build_opener") as opener:
            opener.return_value.open.return_value = data
            self.assertEqual(watch.request(URL, time.monotonic() + 5)[0], "failed")

    def test_domain_grouping_robots_and_deduplication(self):
        rules = "User-agent: *\nDisallow: /no/\nDisallow: /search*\nCrawl-delay: 3"
        policy = watch.policy_for(rules)
        self.assertEqual(policy[1], 3)
        self.assertFalse(watch.permitted(policy, "https://jobs.ethz.ch/search?q=phd"))
        doc = watch.normal(ROW["titleEn"] + " " + ROW["quote"])
        calls = []

        def fetched(url, end, robots=False):
            calls.append(url)
            return ("ok", rules if robots else [doc])

        with patch.object(watch, "request", side_effect=fetched), patch.object(watch.time, "sleep"), redirect_stdout(StringIO()) as captured:
            watch.run_worker([ROW, dict(ROW, id="copy"), dict(ROW, id="robots", url="https://jobs.ethz.ch/no/abc")])
        self.assertEqual(calls, ["https://jobs.ethz.ch/robots.txt", URL])
        self.assertEqual(dict(map(json.loads, captured.getvalue().splitlines())),
                         {"sample": "confirmed", "copy": "confirmed", "robots": "blocked"})

    def test_sidecar_keeps_completed_checks_on_timeout(self):
        with tempfile.TemporaryDirectory() as tmp:
            app = Path(tmp)
            (app / "dist").mkdir()
            source = app / "dist/europe-reviewed.json"
            records = [ROW, dict(ROW, id="second"), dict(ROW, id="old", deadline="2025-12-12")]
            source.write_text(json.dumps({"records": records, "reviews": [dict(ROW, id="legacy")]}))
            before = source.read_bytes()
            error = subprocess.TimeoutExpired([], 52, output=b'["sample","confirmed"]\n["second","change')
            with patch.object(watch.subprocess, "run", side_effect=error) as runner:
                outcomes = watch.watch(app, app / "stage", "2027-01-15")
            self.assertEqual(outcomes, {"confirmed": 1, "skipped": 1})
            self.assertLess(runner.call_args.kwargs["timeout"], 60)
            self.assertEqual(len(json.loads(runner.call_args.kwargs["input"])), 2)
            self.assertEqual(json.loads((app / "stage/notice-health.json").read_text()), {
                "date": "2027-01-15", "checks": [{"id": "sample", "status": "confirmed"}, {"id": "second", "status": "skipped"}]})
            self.assertEqual(source.read_bytes(), before)

    def test_worker_does_not_contact_an_undeclared_host(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "dist").mkdir()
            (root / "dist/europe-reviewed.json").write_text(json.dumps({"records": [
                dict(ROW, quoteUrl="https://example.org/abc"), dict(ROW, id="missing", quote="")]}))
            self.assertEqual(watch.watch(root, root, "2026-12-13"), {"blocked": 1, "skipped": 1})
            self.assertEqual(watch.watch(root, root, "2027-01-16"), {})


if __name__ == "__main__":
    unittest.main()

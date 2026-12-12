"""Read only the reviewed notice URLs. A match says nothing about portal acceptance."""
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import date
from html.parser import HTMLParser
from io import BytesIO
import json
from pathlib import Path
import re
import subprocess
import sys
from threading import Lock
import time
import unicodedata
from urllib.error import HTTPError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
from urllib.robotparser import RobotFileParser
from xml.etree import ElementTree as ET

# Deliberately independent from submitted record data. Never follow application
# routes, arbitrary links from pages, or redirects, including redirects to logins.
HOSTS = frozenset("""
amm.units.it www.igot.ulisboa.pt www.unimi.it
careers.tudelft.nl centa.ac.uk ces.uc.pt cmccfoundation.applytojob.com
emploi.cnrs.fr euraxess.ec.europa.eu ignite-dla.soton.ac.uk international.au.dk
jobs.ethz.ch jobs.helsinki.fi jobs.lse.ac.uk jobs.uzh.ch kau.varbi.com
kth.varbi.com lu.varbi.com master-cde.eu mastergeotech.info phd.pages.ista.ac.at
recruitingapp-5034.de.umantis.com recruitingapp-5128.de.umantis.com su.varbi.com
umu.varbi.com uu.varbi.com werkenbij.rug.nl werkenbij.vu.nl www.bc3research.org
www.exeter.ac.uk www.floodriskmaster.org www.gem-msc.eu www.gfz.de www.girton.cam.ac.uk
www.jobbnorge.no www.kuleuven.be www.lboro.ac.uk www.lse.ac.uk www.plymouth.ac.uk
www.st-andrews.ac.uk www.ucc.ie www.ucl.ac.uk www.ufz.de www.uu.nl
""".split())
AGENT = "TerrafarNoticeBot"
HEADERS = {"User-Agent": AGENT + "/1.0 (+https://olivia-wr-research.github.io/apps/application-board/)",
           "Accept-Encoding": "identity"}
LIMIT = 2_500_000
MAX_URLS = 96
BUDGET_SECONDS = 48
STATUSES = {"confirmed", "withdrawn", "blocked", "failed", "changed", "skipped"}
WRITE_LOCK = Lock()
# Some translated display titles differ from the originals. For these exact
# records require both the local language identifier and its context.
IDENTITY = {
    "geo-eu-261213-at9": ("ISTA", "2027 intake of PhD students"),
    "geo-pt-ces-ejmapping-2026": ("Research Assistant", "CES/31/2026-RA-EJMAPPING"),
    "geo-eu-gem-2027": ("GEM MSc", "Erasmus Mundus Joint Master Scholarship"),
    "geo-eu-cde-2027": ("Copernicus Master in Digital Earth", "Call edition 4"),
    "geo-eu-geotech-2027-scholarship": ("Mastergeotech", "Erasmus Mundus Scholarships 2027"),
    "geo-eu-frm-2027-partner": ("Floodriskmaster", "Erasmus Mundus Scholarship"),
    "geo-pt-igot-odivelas-2026": ("Bolsa de Investigação", "PR_MUN_ODIVELAS_BI_Lic_2026"),
    "geo-pt-igot-geomodlab-2026": ("Bolsa de Investigação", "Geomodlab_2026"),
    "geo-it-units-deams-01-2026": ("Trieste e i porti dell’Alto Adriatico", "2026-IDR-DEAMS-01"),
    "geo-it-unimi-0216": ("Bando incarico di ricerca", "Prof. Zerboni - ID 0216"),
    "geo-fr-ige-sanask-013": ("vêlage des glaciers", "UMR5001-SANASK0-013"),
    "geo-fr-lsce-helbro-003": ("données satellites sur la dynamique des orages", "UMR8212-HELBRO-003"),
}
CLOSED = re.compile(
    r"\b(?:this (?:vacancy|job|position|advertisement) (?:has been|is) "
    r"(?:closed|withdrawn|filled|no longer available)|"
    r"the advertisement is not published anymore|this job is no longer accepting applications|"
    r"applications for this (?:position|vacancy|post) (?:are closed|have closed)|"
    r"denna annons är inte längre tillgänglig)\b"
)


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def host_of(url):
    if not isinstance(url, str) or len(url) > 2048 or re.search(r"[\s\\\x00-\x1f]", url):
        return None
    try:
        parts = urlsplit(url)
        if (parts.scheme == "https" and parts.netloc in HOSTS and not parts.fragment
                and parts.path.startswith("/") and not parts.path.startswith("//")):
            return parts.netloc
    except ValueError:
        pass
    return None


class Visible(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []
        self.skip = None

    def handle_starttag(self, tag, attrs):
        if not self.skip and tag in ("script", "style", "template", "noscript", "svg"):
            self.skip = tag

    def handle_endtag(self, tag):
        if tag == self.skip:
            self.skip = None

    def handle_data(self, value):
        if not self.skip:
            self.parts.append(value)


def normal(value):
    folded = unicodedata.normalize("NFKC", value).casefold().replace("\u200b", "")
    return " ".join(re.findall(r"[^\W_]+", folded))


def visible(html):
    parser = Visible()
    parser.feed(html)
    parser.close()
    return normal(" ".join(parser.parts))


def documents(kind, data, charset):
    if kind == "application/pdf":
        from pypdf import PdfReader
        reader = PdfReader(BytesIO(data), strict=True)
        if reader.is_encrypted or not 1 <= len(reader.pages) <= 10:
            raise ValueError("Unsupported document")
        return [normal(" ".join(page.extract_text() for page in reader.pages))]
    body = data.decode(charset or "utf-8", errors="replace")
    if kind in {"application/rss+xml", "application/xml", "text/xml"} or "<rss " in body[:500]:
        if re.search(r"<!DOCTYPE|<!ENTITY", body, re.I):
            raise ValueError("Unsupported XML")
        # Feed quotes and titles must match in the *same* item.
        return [visible(" ".join(item.itertext())) for item in ET.fromstring(body).iter("item")]
    if kind not in {"text/html", "application/xhtml+xml", "text/plain"}:
        raise ValueError("Unsupported notice type")
    return [visible(body)]


def request(url, end, robots=False):
    if not host_of(url):
        return "blocked", None
    limit = 512_000 if robots else LIMIT
    remaining = end - time.monotonic()
    if remaining <= 0:
        return "skipped", None
    try:
        req = Request(url, headers=HEADERS)
        with build_opener(NoRedirect()).open(req, timeout=min(4, remaining)) as response:
            if response.status != 200 or response.geturl() != url:
                return "blocked", None
            data = response.read(limit + 1)
            if len(data) > limit or response.headers.get("Content-Encoding", "identity") != "identity":
                return "failed", None
            kind = response.headers.get_content_type()
            if robots:
                if kind != "text/plain":
                    return "blocked", None
                return "ok", data.decode("utf-8-sig", errors="replace")
            return "ok", documents(kind, data, response.headers.get_content_charset())
    except HTTPError as exc:
        exc.close()
        if robots and exc.code in (404, 410):
            return "ok", ""
        if exc.code in (401, 403, 429) or 300 <= exc.code < 400:
            return "blocked", None
        return "failed", None
    except Exception:
        # DNS/TLS errors, invalid files and PDF extraction are not withdrawals.
        return "failed", None


def classify(row, pages, direct):
    title, quote = normal(row["titleEn"]), normal(row["quote"])
    if not title or not quote or not matches_date(quote, date.fromisoformat(row["deadline"])):
        return "changed"
    markers = IDENTITY.get(row["id"], (title,))
    for page in pages:
        if title not in page and not all(normal(marker) in page for marker in markers):
            continue
        if direct and CLOSED.search(page):
            return "withdrawn" if title in page else "changed"
        if not direct and (row.get("quoteUrl") or row.get("evidenceUrl") or "").startswith("https://www.ufz.de/"):
            # UFZ places each date before the title. Reject an adjacent job's date.
            prefix = page.split(title, 1)[0][-130:]
            if quote not in prefix or "closing date" in prefix.split(quote)[-1]:
                continue
        elif quote not in page:
            continue
        return "confirmed"
    return "changed"


def matches_date(quote, deadline):
    """Recognize the date formats in the reviewed sources, never infer a new deadline."""
    day, month, year = deadline.day, deadline.month, deadline.year
    words = ("jan|january|januar", "feb|february|februar|février", "mar|march", "apr|april",
             "may", "jun|june", "jul|july", "aug|august", "sep|september", "oct|october",
             "nov|november", "dec|december|desember|décembre|dezembro")
    name = f"(?:{words[month - 1]})"
    ordinal = f"0?{day}(?:st|nd|rd|th)?"
    pattern = (rf"\b(?:{ordinal} (?:of |de )?{name} {year}|{name} {ordinal} {year}|"
               rf"0?{day} 0?{month} {year}|{year} 0?{month} 0?{day})\b")
    return bool(re.search(pattern, quote))


def policy_for(raw):
    rules = RobotFileParser()
    rules.parse(raw.splitlines())
    pace = max(1, rules.crawl_delay(AGENT) or 0)
    rate = rules.request_rate(AGENT)
    if rate and rate.requests:
        pace = max(pace, rate.seconds / rate.requests)
    # urllib.robotparser treats wildcard paths as literals on older Pythons.
    # Restrict further if an extended Disallow directive matches this URL.
    extra = []
    for line in raw.splitlines():
        key, _, path = line.partition("#")[0].partition(":")
        path = path.strip()
        if key.strip().lower() == "disallow" and ("*" in path or path.endswith("$")):
            extra.append(path)
    return rules, pace, extra


def permitted(policy, url):
    from fnmatch import fnmatchcase
    rules, _, extra = policy
    path = urlsplit(url).path + ("?" + urlsplit(url).query if urlsplit(url).query else "")
    return rules.can_fetch(AGENT, url) and not any(
        fnmatchcase(path, pattern[:-1] if pattern.endswith("$") else pattern + "*")
        for pattern in extra)


def scan_host(host, groups, end):
    status, raw = request("https://" + host + "/robots.txt", end, robots=True)
    policy = policy_for(raw) if status == "ok" else None
    next_at = time.monotonic() + (policy[1] if policy else 0)
    for url, rows in groups.items():
        outcome, pages = status, None
        if policy is not None:
            if not permitted(policy, url):
                outcome = "blocked"
            elif next_at >= end:
                outcome = "skipped"
            else:
                time.sleep(max(0, next_at - time.monotonic()))
                outcome, pages = request(url, end)
                next_at = time.monotonic() + policy[1]
                if outcome == "blocked":
                    # Back off on redirects, access restrictions or rate limits.
                    status, policy = "blocked", None
        for row in rows:
            result = classify(row, pages, row["url"] == url) if outcome == "ok" else outcome
            with WRITE_LOCK:
                print(json.dumps([row["id"], result]), flush=True)


def run_worker(rows):
    end = time.monotonic() + BUDGET_SECONDS
    queues = defaultdict(lambda: defaultdict(list))
    urls = set()
    for row in sorted(rows, key=lambda item: item["deadline"]):
        url = row.get("quoteUrl") or row.get("evidenceUrl") or row["url"]
        host = host_of(url)
        if not host or not host_of(row["url"]):
            print(json.dumps([row["id"], "blocked"]), flush=True)
        elif url in urls or len(urls) < MAX_URLS:
            queues[host][url].append(row)
            urls.add(url)
    with ThreadPoolExecutor(max_workers=8) as pool:
        tasks = [pool.submit(scan_host, host, groups, end) for host, groups in queues.items()]
        for task in as_completed(tasks):
            task.result()


def watch(app, output, today):
    """Emit a short per-ID sidecar without modifying the reviewed source records."""
    today = date.fromisoformat(str(today)).isoformat()
    data = json.loads((Path(app) / "dist/europe-reviewed.json").read_text(encoding="utf-8"))
    statuses, rows = {}, []
    for row in data["records"]:
        if not isinstance(row, dict) or not isinstance(row.get("id"), str):
            continue
        try:
            deadline = date.fromisoformat(row.get("deadline", "")).isoformat()
        except (TypeError, ValueError):
            continue
        if deadline < today or row["id"] in statuses:
            continue
        statuses[row["id"]] = "skipped"
        if (row.get("type") in {"programme", "resource", "learning"}
                or not all(isinstance(row.get(f), str) and row[f].strip() for f in ("titleEn", "quote", "url"))):
            continue
        rows.append({k: row[k] for k in ("id", "titleEn", "quote", "url", "deadline", "quoteUrl", "evidenceUrl") if k in row})
    if rows:
        # The subprocess is a hard wall-time boundary even on stalled DNS,
        # trickle responses or broken parsers. Keep completed checks on timeout.
        try:
            result = subprocess.run([sys.executable, str(Path(__file__).resolve()), "--worker"],
                                    input=json.dumps(rows).encode(), stdout=subprocess.PIPE,
                                    stderr=subprocess.DEVNULL, timeout=BUDGET_SECONDS + 4)
            lines = result.stdout
        except subprocess.TimeoutExpired as exc:
            lines = exc.stdout or b""
        for line in lines.splitlines():
            try:
                key, value = json.loads(line)
                if key in statuses and value in STATUSES:
                    statuses[key] = value
            except (TypeError, ValueError):
                continue
    path = Path(output) / "notice-health.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    checks = [{"id": key, "status": value} for key, value in statuses.items()]
    path.write_text(json.dumps({"date": today, "checks": checks}, ensure_ascii=False) + "\n", encoding="utf-8")
    return dict(Counter(statuses.values()))


if __name__ == "__main__" and sys.argv[1:] == ["--worker"]:
    run_worker(json.load(sys.stdin))

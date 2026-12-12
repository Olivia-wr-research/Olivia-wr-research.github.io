"""Read a bounded set of public job feeds and list pages. No candidate promotion."""
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
import datetime as dt
import html
from html.parser import HTMLParser
import json
import re
import time
from urllib.error import HTTPError
from urllib.parse import urljoin, urlsplit
from urllib.request import build_opener, HTTPRedirectHandler, Request
from urllib.robotparser import RobotFileParser
import xml.etree.ElementTree as ET

HOSTS = frozenset("""
emploi.cnrs.fr geodesy.science hr-jobs.lancs.ac.uk jobs.bcu.ac.uk jobs.bradford.ac.uk
jobs.brighton.ac.uk jobs.edgehill.ac.uk jobs.gre.ac.uk jobs.royalholloway.ac.uk jobs.soton.ac.uk
jobs.surrey.ac.uk jobs.uel.ac.uk jobs.uwl.ac.uk jobs.yorksj.ac.uk kth.varbi.com lu.varbi.com
su.varbi.com umu.varbi.com uu.varbi.com www.bath.ac.uk www.egu.eu www.jobbnorge.no www.uu.nl
""".split())
BOT = "TERRAFAR-Directory"
UA = BOT + "/1.0 (+https://olivia-wr-research.github.io/apps/application-board/)"
GEO = re.compile(
    r"\b(?:geograph\w*|géograph\w*|geograf\w*|geodes\w*|geomat\w*|geo(?:spatial|data|inform\w*)|GIS|GIScience|"
    r"remote sensing|earth observation|urban\w*|housing|mobilit\w*|demograph\w*|démograph\w*|"
    r"migration|regional (?:development|econom\w*|studies|innovation)|innovation (?:systems?|networks?)|economic complexity|"
    r"social network analysis|population mobility|human movement|rural (?:development|studies)|land governance|"
    r"neighbou?rhoods?|segregation|public transit|tourism|geopolitic\w*|spatial (?:data|analys\w*|plan\w*|econom\w*|model\w*)|"
    r"transport\w*|sustainab\w*|environment\w*|ecolog\w*|landscape\w*|land use|land-use|"
    r"climat\w*|hydro\w*|glaci\w*|earth system\w*|carbon storage|water resources|energy system\w*|"
    r"geomorph\w*|coastal|oceanograph\w*|meteorolog\w*|flood\w*|cartograph\w*|forestr\w*|"
    r"territoir\w*|territorial\w*|environnemen\w*|télédétection|littoral\w*|écolog\w*|géomati\w*|"
    r"urbain\w*|spatiale?s?|populations? (?:studies|dynamics|geography)|géoscience\w*|"
    r"klimat\w*|miljö\w*|samhällsplanering|hållbar\w*|landskap\w*|geovetenskap\w*|byplanlegging)\b", re.I)
IGNORE = re.compile(r"\b(?:cleaner|sales advisor|receptionist|kitchen assistant|administrator|coordinator of events|(?:ion(?:ic)?|proton|charge|electron|intracellular|membrane|axonal|drug) transport|cell migration|cancer metastasis|protein trafficking)\b", re.I)
MAX_BYTES = 3_000_000
ISO = re.compile(r"(?<!\d)20\d{2}-\d\d-\d\d(?!\d)")
DATE = re.compile(r"(?:deadlin[eE]|closing date|date limite(?: de candidature)?|søknadsfrist|apply by)\s*[:\-]?\s*(\d{1,2}[./-]\d{1,2}[./-]20\d\d|\d{1,2} [A-Za-z]+ 20\d\d|20\d\d-\d\d-\d\d)", re.I)


class FixedURL(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def host(url):
    u = urlsplit(url)
    if u.scheme != "https" or u.hostname not in HOSTS or u.username or u.password or u.port is not None or "\\" in url:
        raise ValueError("unlisted source")
    return u.hostname


def fetch(url):
    host(url)
    request = Request(url, headers={"User-Agent": UA, "Accept-Encoding": "identity"})
    with build_opener(FixedURL).open(request, timeout=6) as response:
        if response.status != 200:
            raise ValueError("incomplete response")
        raw = response.read(MAX_BYTES + 1)
        if len(raw) > MAX_BYTES or not raw:
            raise ValueError("response size")
        return raw


def policy(domain, read):
    parser = RobotFileParser()
    try:
        raw = read("https://" + domain + "/robots.txt")
        if b'<html' in raw[:1024].lower():
            raise ValueError("policy unavailable")
        parser.parse(raw.decode("utf-8", "replace").splitlines())
    except HTTPError as e:
        if e.code not in (404, 410):
            raise
        parser.parse([])
    return parser


def clean(text):
    return " ".join(html.unescape(re.sub(r"<[^>]{0,800}>", " ", text or "")).split())


def due(s):
    for fmt in ("%Y-%m-%d", "%d.%m.%Y", "%d/%m/%Y", "%d-%m-%Y", "%d %B %Y", "%d %b %Y"):
        try:
            return dt.datetime.strptime(s, fmt).date().isoformat()
        except ValueError:
            continue
    return ""


def feed_items(raw):
    if b"\x00" in raw or re.search(br"<!\s*(?:DOCTYPE|ENTITY)", raw, re.I):
        raise ValueError("unexpected XML grammar")
    root = ET.fromstring(raw)
    for elem in root.iter():
        elem.tag = elem.tag.rsplit("}",1)[-1].lower()
    channel = root.find("channel") if root.tag == "rss" else root
    if channel is None or channel.tag not in ("feed", "channel", "rdf") or not root.findtext(".//title"):
        raise ValueError("not a feed")
    items = []
    for item in root.findall(".//item")+root.findall(".//entry"):
        link = item.find("link")
        href = "" if link is None else (link.text or link.attrib.get("href","")).strip()
        title = clean(item.findtext("title"))
        body = clean(item.findtext("description") or item.findtext("summary"))[:4000]
        match = DATE.search(body)
        expiry = due(match[1]) if match else ""
        for k in ("deadline","applicationdeadline","closingdate","expirydate","validthrough"):
            date = due((item.findtext(k) or "")[:10])
            if date:
                expiry = date
                break
        items.append((title, href, expiry))
    return items, bool(root.findall('.//link[@rel="next"]'))


class Listing(HTMLParser):
    def __init__(self, mode):
        super().__init__()
        self.mode = mode
        self.url = None
        self.text = []
        self.items = {}
        self.rows = []
        self.tag = None

    def handle_starttag(self, tag, attrs):
        if self.mode == "utrecht" and tag=="li":
            self.tag="li"
            self.text=[]
            self.rows=[]
        if tag=="a":
            self.url=dict(attrs).get("href") or ""
            self.caption=[]

    def handle_data(self, data):
        if self.url is not None:
            self.caption.append(data)
        if self.tag:
            self.text.append(data)

    def handle_endtag(self, tag):
        if tag=="a" and self.url is not None:
            href = self.url
            self.url = None
            name = clean(" ".join(self.caption))
            if self.mode=="varbi" and re.search(r"/jobID:\d+",href,re.I):
                pair=self.items.setdefault(href,["",""])
                if ISO.fullmatch(name):
                    pair[1]=due(name)
                elif name and not pair[0]:
                    pair[0]=name
            elif self.mode=="utrecht" and "/working-at-utrecht-university/jobs/" in href and name:
                if not name.lower().startswith("job details"):
                    self.items.setdefault(href,[name,""])
                self.rows.append(href)
        if self.tag==tag:
            match=DATE.search(clean(" ".join(self.text)))
            if match:
                for url in self.rows:
                    if url in self.items:
                        self.items[url][1]=due(match[1])
            self.tag=None


def parse(source, raw, today):
    mode=source.get("adapter")
    url=source.get("feed") or source["url"]
    if mode in ("varbi","utrecht"):
        parser=Listing(mode)
        parser.feed(raw.decode("utf-8","replace"))
        items=[(v[0],k,v[1]) for k,v in parser.items.items()]
        if not items:
            raise ValueError("no matching list structure")
        partial=True  # first page only, never claim full campus coverage
    else:
        items,partial=feed_items(raw)
    seen=set()
    leads=[]
    for title, href, deadline in items[:500]:
        if not title or not href or len(href)>1200:
            partial=True
            continue
        if not GEO.search(title) or IGNORE.search(title) or (deadline and deadline<today):
            continue
        link=urljoin(url, href)
        if link.startswith("http://") and urlsplit(link).hostname==host(url):
            link="https://"+link[7:]
        try:
            if host(link)!=host(url):
                partial=True
                continue
        except ValueError:
            partial=True
            continue
        if link in seen:
            continue
        seen.add(link)
        leads.append(dict(id=source["id"],title=title[:260],url=link,deadline=deadline))
    status="partial" if partial or len(items)>500 or len(leads)>60 else ("checked" if items else "empty")
    return dict(id=source['id'],status=status,rawCount=len(items),count=min(60,len(leads))),leads[:60]


def scan_group(rows,today,read,end):
    output=[]
    rules=None
    access=None
    previous=0
    for s in rows:
        url=s.get('feed') or s['url']
        bad=dict(id=s['id'],status='failed',count=None,rawCount=None)
        try:
            domain=host(url)
            if time.monotonic()>end:
                raise TimeoutError()
            if access is None:
                access=False
                rules=policy(domain,read)
                access=True
                previous=time.monotonic()
            if not access or not rules.can_fetch(BOT,url):
                bad["status"]="blocked"
                raise PermissionError()
            delay=max(1,rules.crawl_delay(BOT) or 1)
            wait=max(0,previous+delay-time.monotonic())
            if time.monotonic()+wait>end:
                raise TimeoutError()
            time.sleep(wait)
            response=read(url)
            output.append(parse(s,response,today))
        except Exception as e:
            if isinstance(e,HTTPError) and e.code in (401,403,429):
                access=False
                bad["status"]="blocked"
            output.append((bad,[]))
        finally:
            previous=time.monotonic()
    return output


def scan(app,output,today,read=fetch):
    sources=json.loads((app/'dist/source-index.json').read_text())['sources']
    groups=defaultdict(list)
    for s in sources:
        if s.get('feed') or s.get('adapter'):
            groups[urlsplit(s.get('feed') or s['url']).hostname].append(s)
    checks,leads=[],[]
    end=time.monotonic()+70
    with ThreadPoolExecutor(max_workers=6) as pool:
        tasks=[pool.submit(scan_group,rows,today,read,end) for rows in sorted(groups.values(),key=len,reverse=True)]
        for task in tasks:
            for check,links in task.result():
                checks.append(check)
                leads.extend(links)
    report=dict(date=today,checks=checks,leads=leads)
    (output/"source-health.json").write_text(json.dumps(report,ensure_ascii=False))
    return dict(feeds=len(checks),read=sum(x['status'] in ('checked','partial','empty') for x in checks),leads=len(leads))


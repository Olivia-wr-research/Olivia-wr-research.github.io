import json
from pathlib import Path
import sys
import unittest
sys.path.insert(0, str(Path(__file__).resolve().parents[1]/"scripts"))
import terrafar_europe_feed as f


class FeedTests(unittest.TestCase):
    def setUp(self):
        self.source = {'id':'demo','url':'https://www.jobbnorge.no/feed'}
        self.today='2026-12-13'

    def test_filtered_deduped_and_same_host(self):
        feed='<rss><channel><title>Test</title>'
        for title,href,date in [('PhD in Human Geography','/job1','2027-01-01'),
                               ('PhD in Human Geography','/job1','2027-01-01'),
                               ('Assistant in Chemistry','/job2','2027-01-13'),
                               ('GIS engineer','/job3','2026-12-10'),
                               ('Researcher in Urban Policy','https://unknown.org/','2027-01-01')]:
            feed+=f'<item><title>{title}</title><link>{href}</link><description>Deadline: {date}</description></item>'
        stats,leads=f.parse(self.source,(feed+'</channel></rss>').encode(),self.today)
        self.assertEqual(stats,dict(id='demo',status='partial',rawCount=5,count=1))
        self.assertEqual(leads[0]['deadline'],'2027-01-01')
        self.assertEqual(leads[0]['url'],'https://www.jobbnorge.no/job1')

    def test_legacy_encoding_and_cdata(self):
        feed='<?xml version="1.0" encoding="ISO-8859-1"?><rss><channel><title>Jobs</title><item><title><![CDATA[Géographie humaine]]></title><link>/1</link></item></channel></rss>'
        self.assertEqual(f.parse(self.source,feed.encode('latin1'),self.today)[1][0]['title'],'Géographie humaine')

    def test_failure_is_not_empty_and_no_external_entities(self):
        feed=b'<rss><channel><title>Test</title></channel></rss>'
        self.assertEqual(f.parse(self.source,feed,self.today)[0]['status'],'empty')
        for raw in (b'<html>Forbidden</html>',b'<!DOCTYPE a>'+feed,b'<!ENTITY a "foo">'+feed):
            with self.assertRaises(ValueError):
                f.parse(self.source,raw,self.today)

    def test_deny_robots(self):
        read=lambda url:b'User-agent: *\nDisallow: /feed'
        check,links=f.scan_group([self.source],self.today,read,float('inf'))[0]
        self.assertEqual(check['status'],'blocked')
        self.assertEqual(links,[])

    def test_varbi_keeps_different_job_ids_and_excludes_past(self):
        source=dict(self.source,url='https://lu.varbi.com/en/',adapter='varbi')
        raw=''.join(f'<a href="/en/what:job/jobID:{n}/">PhD in Sustainability Science</a><a href="/en/what:job/jobID:{n}/">2026-12-{day}</a>' for n,day in [(1,12),(2,16),(3,31)])
        check,leads=f.parse(source,raw.encode(),self.today)
        self.assertEqual(check['status'],'partial')
        self.assertEqual([j['deadline'] for j in leads],['2026-12-16','2026-12-31'])

    def test_adjacent_geography_avoids_unrelated_uses_of_transport(self):
        titles=['Doctoral project in innovation systems', 'Postdoc in regional studies',
                'Ionic transport in solid electrolytes', 'Cell migration', 'Urban transport']
        items=''.join(f'<item><title>{name}</title><link>/job{i}</link></item>' for i,name in enumerate(titles))
        raw='<rss><channel><title>Test</title>'+items+'</channel></rss>'
        _,leads=f.parse(self.source,raw.encode(),self.today)
        self.assertEqual([item['title'] for item in leads], [titles[0],titles[1],titles[4]])

    def test_production_config_is_bounded(self):
        data=json.loads((Path(__file__).resolve().parents[1]/'dist/source-index.json').read_text())['sources']
        urls=[s.get('feed') or s['url'] for s in data if s.get('feed') or s.get('adapter')]
        self.assertGreaterEqual(len(urls),37)
        for url in urls:
            f.host(url)
        for url in ['file:///local','http://www.uu.nl/','https://127.0.0.1/','https://evil.org@www.uu.nl/']:
            with self.assertRaises(ValueError):
                f.host(url)


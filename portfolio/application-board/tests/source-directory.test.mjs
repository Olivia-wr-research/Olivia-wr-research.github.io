import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {sourceChecks,sourceEntries,matchingSources,sourceLeads} from '../dist/source-directory.mjs';
const today='2026-12-13';
const rows={sources:[
 {id:'a',name:'City studies',url:'https://example.org/jobs',focus:'区域政策',layer:'europe',kind:'jobs',country:'波兰',feed:'https://example.org/rss'},
 {id:'b',name:'Design',url:'https://example.net/programmes',layer:'registry',kind:'projects',country:'荷兰'},
 {id:'c',name:'Invalid scheme',url:'javascript:void(0)'},
 {id:'d',name:'Credentials',url:'https://u:p@example.com/'}
]};
const check={id:'a',status:'checked',rawCount:44,count:3};
test('Missing, future, malformed or conflicting feed observations cannot show success',()=>{
 for(const report of [null,{date:'2026-12-14',checks:[check]},{date:'2026-11-31',checks:[check]},{date:today,checks:[check,{...check,status:'failed'}]}]){
  assert.equal(sourceChecks(report,today).checks.size,0);
 }
 const report=sourceChecks({date:today,checks:[check,{id:'b',status:'blocked',count:15}]},today);
 assert.equal(report.checks.get('a').rawCount,44);assert.equal(report.checks.get('a').count,3);
 assert.equal(report.checks.get('b').count,null);
});
test('Search includes localized countries and topics, validates links and joins checks by source ID',()=>{
 const report=sourceChecks({date:today,checks:[check]},today);
 const links=sourceEntries(rows,report.checks);
 assert.equal(links.length,2);
 for(const query of [{scope:'europe'},{scope:'feeds'},{q:'poland 区域'},{country:'波兰',kind:'jobs',status:'checked'}]){
  assert.deepEqual(matchingSources(links,query).map(r=>r.id),['a']);
 }
 assert.deepEqual(matchingSources(links,{scope:'registry',status:'missing'}).map(r=>r.id),['b']);
});
test('A shared URL keeps both source IDs. A configured list has no implied success',()=>{
 const [a]=rows.sources;
 const links=sourceEntries({sources:[a,{...a,id:'shared',feed:'',adapter:'varbi'}]});
 assert.equal(links.length,2);
 assert.equal(matchingSources(links,{scope:'feeds'}).length,2);
 assert.equal(links.find(r=>r.id==='shared').status,'missing');
});
test('Leads are date-bound, source-bound and separate from verified jobs',()=>{
 const item={id:'a',title:'Urban GIS',url:'https://example.org/jobs/1',deadline:''};
 const report={date:'2026-12-11',checks:[check,{id:'b',status:'blocked',count:1}],leads:[
  item,item,{...item,url:'javascript:alert(1)'},{...item,id:'unknown'},{...item,id:'b'},
  {...item,url:'https://example.org/jobs/2',deadline:'2026-12-12'},
  {...item,url:'https://example.org/jobs/3',deadline:today},
  {...item,url:'https://example.org/jobs/4',deadline:'2026-11-31'}
 ]};
 const links=sourceEntries(rows,sourceChecks(report,today).checks),leads=sourceLeads(report,links,today);
 assert.deepEqual(leads.map(l=>l.deadline),[today,'']);
 assert.equal(matchingSources(leads,{q:'urban Poland'})[0].source.id,'a');
 assert.equal(sourceLeads(report,links,'2026-12-14').length,0);
 assert.equal(sourceLeads(report,links,'2026-12-10').length,0);
 assert.equal(sourceLeads(null,links,today).length,0);
});

const read=file=>JSON.parse(readFileSync(new URL('../dist/'+file,import.meta.url),'utf8'));
const index=read('source-index.json');

test('Prior institutional records retain their source IDs with countries and role categories from the catalogue',()=>{
 const catalogue=new Map(read('public-dataset.json').records.map(j=>[j.id,j]));
 const matched=index.sources.filter(s=>s.layer==='registry'&&catalogue.has(s.id));
 assert.equal(matched.length,122);
 for(const s of matched){
  const j=catalogue.get(s.id);
  assert.equal(s.country,j.country,s.name);
  assert.equal(s.kind,['faculty','research','research-fellow','postdoc'].includes(j.type)?'jobs':'projects',s.id);
 }
 const entries=sourceEntries(index);
 assert.equal(matchingSources(entries,{country:'新加坡',q:'新加坡国立大学 博士后',kind:'jobs'})[0].id,'geo-nus-34273');
 const wsl=entries.find(s=>s.id==='geo-wsl-1903');
 const packet=read('europe-reviewed.json');
 assert.ok(packet.reviews.some(r=>r.id===wsl.id&&r.result==='closed'&&r.url===wsl.url));
 assert.equal(wsl.withdrawn,packet.date);
 assert.equal(entries.find(s=>s.id==='jobbnorge-uio').place,'挪威');
 assert.equal(entries.find(s=>s.url==='https://su.varbi.com/en/').place,'瑞典');
});

test('Lead titles and locations are distinct from source topics and coverage, with one global deadline order',()=>{
 const entries=sourceEntries(index);
 const egu=entries.find(s=>s.domain==='egu.eu'&&s.feed);
 const kth=entries.find(s=>s.domain==='kth.varbi.com'&&s.adapter);
 const checks=[egu,kth].map(({id})=>({id,status:'partial',count:2,rawCount:8}));
 const report={date:today,checks,leads:[
  {id:egu.id,title:'Postdoctoral Fellow in Environmental Mass Spectrometry | Canada | Full time',url:egu.url+'1'},
  {id:egu.id,title:'Post-doctoral researcher in urban climate | Switzerland | Full time',deadline:'2026-12-19',url:egu.url+'2'},
  {id:kth.id,title:'Doctoral student in sustainable environment measures for hydro power',deadline:'2026-12-14',url:kth.url+'3'},
  {id:kth.id,title:'Doktorand inom samhällsplanering för rättvis klimatomställning',deadline:'2026-12-17',url:kth.url+'4'}
 ]};
 const leads=sourceLeads(report,entries,today);
 assert.deepEqual(leads.map(l=>l.deadline),['2026-12-14','2026-12-17','2026-12-19','']);
 assert.deepEqual(leads.map(l=>l.fromSource),[true,true,false,false]);
 assert.deepEqual(matchingSources(leads,{country:'加拿大',role:'postdoc'}),[leads[3]]);
 assert.deepEqual(matchingSources(leads,{q:'瑞士 城市 博士后'}),[leads[2]]);
 assert.deepEqual(matchingSources(leads,{q:'环境 博士'}),[leads[0]]);
 assert.deepEqual(matchingSources(leads,{q:'规划 phd',role:'phd'}),[leads[1]]);
 assert.deepEqual(matchingSources(leads,{q:'交通'}),[]);
 assert.ok(matchingSources(entries,{q:'交通'}).includes(kth));
});

test('Lead links match only unique notice identities, including alternate official URL formats',async()=>{
 const {relatedNotices}=await import('../dist/source-directory.mjs');
 const entries=[
  {id:'geo-sweden',url:'https://lu.varbi.com/en/what%3Ajob/jobID%3A990918/',europeIssue:true},
  {id:'geo-norway',url:'https://www.jobbnorge.no/ledige-stillinger/stilling/311337/original-title',europeIssue:true},
  {id:'geo-local',url:'https://www.uu.nl/jobs/123',localImport:true,europeIssue:true},
  {id:'geo-uu',url:'https://www.uu.nl/jobs/other',europeIssue:true}
 ];
 const check=relatedNotices(entries);
 assert.equal(check('https://lu.varbi.com/en/what:job/jobID:990918/'),'geo-sweden');
 assert.equal(check('https://uu.varbi.com/en/what:job/jobID:990918/'),'');
 assert.equal(check('https://www.jobbnorge.no/en/available-jobs/joblisting/pdf/311337'),'geo-norway');
 assert.equal(check('https://www.uu.nl/jobs/other'),'geo-uu');
 assert.equal(check('https://www.uu.nl/jobs/123'),'');
 assert.equal(check('https://www.uu.nl/jobs/othership'),'');
 assert.equal(relatedNotices([...entries,{...entries[3],id:'geo-dup'}])(entries[3].url),'');
});

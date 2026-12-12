import test from 'node:test';
import assert from 'node:assert/strict';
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

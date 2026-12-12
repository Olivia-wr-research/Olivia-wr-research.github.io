import test from 'node:test';
import assert from 'node:assert/strict';
import {queryFor,namedPlace} from '../dist/atlas.mjs';
import {calendarDate} from '../dist/calendar-date.mjs';
import {matchesGeo} from '../dist/geography-filters.mjs';
import {isPublicOpportunity,opportunityState} from '../dist/opportunity.mjs';
import {publicReleaseDataset} from '../dist/public-dataset.mjs';

const item={id:'sample',title:'城市',titleEn:'Sustainability and machine learning',city:'München',country:'德国',countryEn:'Germany',type:'phd',topics:['人文地理'],url:'https://example.org/study'};

test('Bilingual search keeps literal aliases, folds accents and combines words across fields',()=>{
 for(const q of ['Sustainability','可持续发展','machine learning','机器学习','München 城市','Munchen Germany','德国，城市','人文地理',''])assert.ok(queryFor(q)(item),q);
 assert.equal(queryFor('Germany climate')(item),false);
 assert.equal(queryFor('US')(item),false);
});
test('Published English text stays discoverable under its original terms',()=>{
 for(const word of ['sustainability','machine learning']){
  const query=queryFor(word);
  for(const row of publicReleaseDataset.records){
   if([row.titleEn,row.summaryEn,...row.topics||[]].some(v=>v?.toLowerCase().includes(word)))assert.ok(query(row),row.id);
  }
 }
});
test('Browsing a catalogue does not change the evidence threshold or include past deadlines',()=>{
 const day='2026-12-13',r={...item,status:'listed',deadline:'2026-12-14'};
 assert.equal(isPublicOpportunity(r,day),true);
 assert.equal(matchesGeo(r,{track:'all',time:'all'},day),true);
 assert.equal(matchesGeo(r,{track:'all',time:'14'},day),true);
 assert.equal(matchesGeo(r,{track:'all',time:'open'},day),false);
 assert.equal(opportunityState(r,day).state,'unknown');
 assert.equal(isPublicOpportunity(r,'2026-12-15'),false);
 assert.equal(matchesGeo({...r,type:'faculty'},{track:'all',level:'phd'},day),false);
});
test('Geography counts ignore unknown places, dates follow Shanghai midnight',()=>{
 for(const name of ['未核实','unknown','Unverified',''])assert.ok(!namedPlace(name));
 assert.ok(namedPlace('中国香港'));
 assert.equal(calendarDate('2026-12-12T15:59:59Z'),'2026-12-12');
 assert.equal(calendarDate('2026-12-12T16:00:00Z'),'2026-12-13');
});

import {verifiedOn,checkCaption} from '../dist/atlas.mjs';
test('A refreshed application check has its own date, bound to supported evidence and displayed in Beijing',()=>{
 const job={...item,contentReviewStatus:'verified',currentOpenStatus:'open',checkedAt:'2026-10-31',currentOpenStatusCheckedAt:'2026-12-13'};
 const e={field:'current_open_status',status:'supported',value:'open',url:job.url,quote:'Applications are open.',observedAt:'2026-12-11T19:00:00Z'};
 job.fieldEvidence=[{...e,observedAt:'2026-12-13',url:'https://example.net/other'},e];
 assert.equal(verifiedOn(job,'2026-12-13'),'2026-12-12');
 assert.equal(checkCaption(job,'2026-12-13'),'在招复核 2026-12-12');
 assert.equal(checkCaption(job,'2026-12-21'),'资料核对 2026-10-31');
 assert.equal(verifiedOn({...job,fieldEvidence:[]},'2026-12-13'),'');
 assert.equal(verifiedOn({...job,deadlineConflict:true},'2026-12-13'),'');
});

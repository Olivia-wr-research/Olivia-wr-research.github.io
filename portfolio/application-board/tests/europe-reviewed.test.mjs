import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {joinNotices,noticeCategory} from '../dist/reviewed-catalogue.mjs';
import {publicReleaseDataset} from '../dist/public-dataset.mjs';
import {matchesGeo} from '../dist/geography-filters.mjs';
import {isPublicOpportunity,opportunityState} from '../dist/opportunity.mjs';
const read=n=>JSON.parse(readFileSync(new URL('../dist/'+n,import.meta.url),'utf8'));
const base=publicReleaseDataset.records,packet=read('europe-reviewed.json'),day=packet.date;
const rows=joinNotices(base,packet,null,day);
test('European notices stay distinct from submission evidence and old source records',()=>{
 assert.equal(new Set(rows.map(j=>j.id)).size,rows.length);
 assert.equal(rows.length,base.length+packet.records.length);
 assert.ok(packet.records.length>=76);
 for(const j of rows.filter(j=>j.europeIssue)){
  assert.ok(matchesGeo(j,{track:'all',time:'europe-issue',region:'europe'},day),j.id);
  assert.ok(j.fit&&j.fitEn&&j.quote&&j.requirementsEn&&j.summary&&j.funding);
  assert.equal(opportunityState(j,day).eligibleForOpenRecommendation,false);
 }
 assert.ok(!isPublicOpportunity(rows.find(j=>j.id==='geo-wsl-1903'),day));
 assert.equal(noticeCategory(rows.find(j=>j.id==='geo-eth-glaciology'),day),'redirect');
 for(const j of rows.filter(j=>j.deadlineConflict&&j.europeIssue))assert.equal(opportunityState(j,day).state,'conflict');
 assert.equal(rows.filter(j=>j.europeIssue&&j.type==='masters-intake'&&matchesGeo(j,{track:'all',kind:'intake',level:'masters'},day)).length,4);
});
test('An unavailable page or matched date cannot be promoted to open. Explicit withdrawal is archived',()=>{
 const first=packet.records[0];
 for(const status of ['confirmed','failed','changed','withdrawn','blocked']){
  const r=joinNotices(base,packet,{date:day,checks:[{id:first.id,status}]},day).find(j=>j.id===first.id);
  assert.equal(isPublicOpportunity(r,day),status!=='withdrawn');
  assert.equal(opportunityState(r,day).eligibleForOpenRecommendation,false);
 }
 assert.throws(()=>joinNotices(base,{...packet,records:[{...first,url:'javascript:void(0)'}]},null,day));
 assert.throws(()=>joinNotices(base,{...packet,records:[first,first]},null,day));
});
test('Original registry preserved and new destinations are unique',()=>{
 const index=read('source-index.json').sources;
 const originals=index.filter(s=>s.layer==='registry');
 const seen=new Set(originals.map(s=>s.url));
 assert.equal(originals.length,411);
 assert.equal(new Set(index.map(s=>s.id)).size,index.length);
 for(const s of index.filter(s=>s.layer==='europe')){
  assert.ok(!seen.has(s.url));seen.add(s.url);
 }
});

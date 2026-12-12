import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {extendPeople} from '../dist/role-directory.mjs';

const source=JSON.parse(readFileSync(new URL('../dist/mentor-pilot.json',import.meta.url),'utf8')).mentors;
const enriched=extendPeople(source);
const added=enriched.slice(source.length);

test('Roster updates are idempotent and retain older records, conflicts, and source dates',()=>{
 assert.deepEqual(extendPeople(enriched),enriched);
 assert.equal(new Set(enriched.map(p=>p.id)).size,enriched.length);
 const original=JSON.parse(readFileSync(new URL('../dist/mentor-pilot.json',import.meta.url),'utf8')).mentors;
 assert.deepEqual(source,original);
 for(const [i,p] of source.entries()){
  assert.equal(enriched[i].id,p.id);
  assert.equal(enriched[i].positionConflict,p.positionConflict);
  assert.equal(enriched[i].verifiedAt,p.verifiedAt);
  if(p.position)assert.equal(enriched[i].position,p.position);
 }
});
test('Supplemental affiliations have first-party sources and are never interpreted as vacancies or QS ranks',()=>{
 assert.ok(added.length>=50);
 assert.ok(new Set(added.map(p=>p.institution)).size>=8);
 for(const p of added){
  assert.ok(p.name&&p.position&&p.positionZh&&p.institutionZh&&p.unitZh&&p.unitEn&&p.topics.length&&p.topicsEn.length);
  assert.equal(p.qsGeographyRank,undefined);
  assert.equal(p.application?.recruiting,undefined);
  assert.ok(p.evidence.some(row=>row.url===p.roleSource&&row.observedAt===p.roleDate));
  for(const e of p.evidence){
   const url=new URL(e.url);
   assert.equal(url.protocol,'https:');
   assert.match(url.hostname,/(?:^|\.)(?:lu\.se|uu\.nl|uzh\.ch|unibe\.ch|helsinki\.fi|univie\.ac\.at|uni-koeln\.de|uni-kiel\.de)$/);
  }
 }
});
test('Candidates, teaching staff, and unconfirmed roles remain distinct',()=>{
 const byId=id=>enriched.find(p=>p.id===id);
 assert.equal(byId('person-manchester-nerea-okongo').position,'Lecturer in Human Geography');
 assert.equal(byId('person-uva-armstrong-mudzengerere').position,'PhD candidate');
 assert.equal(byId('person-uva-marleen-spieker').position,null);
 assert.ok(!byId('person-ucla-stephen-bell').position);
 assert.ok(byId('person-ucla-stephen-bell').positionConflict);
 assert.equal(enriched.find(p=>p.name==='Andrea Morrison').topics.includes('知识网络'),true);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {mainlandNotices as allNotices} from '../dist/mainland-notices.mjs';
import {matchesGeo,levelOf} from '../dist/geography-filters.mjs';
import {opportunityState} from '../dist/opportunity.mjs';
const jobs=allNotices.filter(j=>j.id.startsWith('geo-cn-'));
test('Mainland notices retain their identity and remain separate from confirmed vacancies',()=>{
 assert.equal(new Set(jobs.map(j=>j.id)).size,39);
 assert.equal(new Set(jobs.map(j=>j.url)).size,38);
 assert.equal(jobs.filter(j=>levelOf(j)==='assistant').length,7);
 assert.equal(jobs.filter(j=>j.longTerm).length,31);
 for(const j of jobs){
  assert.equal(new URL(j.url).protocol,'https:');
  assert.equal(j.currentOpenStatus,'unknown');
  assert(!opportunityState(j,'2026-12-29').eligibleForOpenRecommendation);
  assert(!matchesGeo(j,{track:'all',kind:'education'}));
  assert(matchesGeo(j,{track:'all',kind:'work'}));
 }
});

import {queryFor} from '../dist/search-query.mjs';
test('New notices keep separate roles without promoting unconfirmed vacancies',()=>{
 const notices=allNotices.filter(j=>j.id.startsWith('geo-notice-'));
 assert.equal(notices.length,36);
 assert.equal(new Set(allNotices.map(j=>j.id)).size,allNotices.length);
 assert.equal(notices.filter(x=>x.type==='assistant').length,14);
 assert.equal(notices.filter(x=>x.type==='internship').length,1);
 for(const j of notices){
  assert.equal(new URL(j.url).protocol,'https:');
  assert(matchesGeo(j,{track:'all',kind:'work'}));
  assert.equal(j.currentOpenStatus,'unknown');
  assert(!opportunityState(j,'2027-01-02').eligibleForOpenRecommendation);
  assert.equal(queryFor('博士后')(j),j.type==='postdoc');
 }
});

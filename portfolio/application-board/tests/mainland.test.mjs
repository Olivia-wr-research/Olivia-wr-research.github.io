import test from 'node:test';
import assert from 'node:assert/strict';
import {mainlandNotices as jobs} from '../dist/mainland-notices.mjs';
import {matchesGeo,levelOf} from '../dist/geography-filters.mjs';
import {opportunityState} from '../dist/opportunity.mjs';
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

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {publicReleaseDataset} from '../dist/public-dataset.mjs';
import {joinNotices} from '../dist/reviewed-catalogue.mjs';
import {checkJobs,exportCatalogue,MAX_CATALOGUE_BYTES} from '../dist/catalogue-transfer.mjs';
import {opportunityState,isPublicOpportunity,applicationTimingLabel,effectiveDeadline} from '../dist/opportunity.mjs';
import {opportunityCategory} from '../dist/opportunity-category.mjs';

const packet=JSON.parse(readFileSync(new URL('../dist/europe-reviewed.json',import.meta.url),'utf8'));
const today=packet.date;
const catalogue=joinNotices(publicReleaseDataset.records,packet,null,today);
const sample=catalogue.find(j=>j.europeIssue&&!j.deadlineConflict);
test('Public and European catalogue export → local import preserves visibility, categories and deadlines',()=>{
 const original=structuredClone(catalogue);
 const output=exportCatalogue(catalogue,today);
 assert.deepEqual(catalogue,original);
 assert.ok(output.every(j=>j.statusLabel?.trim()&&j.statusLabelEn?.trim()));
 const text=JSON.stringify(output);
 assert.ok(new TextEncoder().encode(text).byteLength<MAX_CATALOGUE_BYTES);
 const rows=checkJobs(JSON.parse(text));
 assert.equal(rows.length,catalogue.length);
 assert.deepEqual(checkJobs(JSON.parse(JSON.stringify(rows))),rows);
 assert.deepEqual(checkJobs(catalogue),rows);
 for(const [i,j] of rows.entries()){
  const source=catalogue[i];
  assert.equal(j.id,source.id);
  assert.equal(isPublicOpportunity(j,today),isPublicOpportunity(source,today),j.id);
  assert.equal(opportunityState(j,today).eligibleForOpenRecommendation,false,j.id);
  assert.equal(effectiveDeadline(j),effectiveDeadline(source),j.id);
  for(const lang of ['zh','en'])assert.equal(applicationTimingLabel(j,lang,today),applicationTimingLabel(source,lang,today),j.id);
  if(isPublicOpportunity(j,today))assert.equal(opportunityCategory(j),opportunityCategory(source),j.id);
  assert.equal(j.short,source.short??'');
  assert.equal(j.salary,source.salary??'');
  assert.equal(j.deadlineNote,source.deadlineNote);
  assert.equal(j.materials,source.materials);
  assert.equal(j.localImport,true);
 }
 assert.equal(isPublicOpportunity(rows.find(j=>j.id==='geo-wsl-1903'),today),false);
 const conflicts=rows.filter(j=>j.deadlineConflict);
 assert.ok(conflicts.length>=2);
 assert.ok(conflicts.every(j=>effectiveDeadline(j)===null));
});

test('Local import cannot grant verification, revive a withdrawal or promote an ambiguous date',()=>{
 const [local]=checkJobs([{...sample,announcementStatus:'open',currentOpenStatus:'open',releaseStatus:'verified_open',
  contentReviewStatus:'verified',review:{result:'notice',signal:'confirmed'},applicationPortalStatus:'open',
  statusLabel:'Verified open',fieldEvidence:[{field:'current_open_status',value:'open',status:'supported'}],
  sourceReview:{status:'verified'},applicationActionability:'public_application_start_verified'}]);
 for(const key of ['announcementStatus','currentOpenStatus','review','releaseStatus','fieldEvidence','sourceReview','applicationPortalStatus','applicationActionability','contentReviewStatus'])assert.equal(Object.hasOwn(local,key),false,key);
 assert.equal(opportunityState(local,today).eligibleForOpenRecommendation,false);
 assert.notEqual(local.statusLabel,'Verified open');
 for(const fields of [{releaseStatus:'closed'},{status:'expired'},{review:{signal:'withdrawn'}},{applicationPortalStatus:'closed'},{announcementStatus:'closed'},{status:'archived'}]){
  const [withdrawn]=checkJobs([{...sample,...fields}]);
  assert.equal(isPublicOpportunity(withdrawn,today),false);
 }
 for(const fields of [{deadlineKind:'priority'},{deadlineType:'rolling'},{fieldConflicts:['funding']},{sourceReview:{status:'source-conflict'}},{fieldEvidence:[{field:'deadline',status:'conflict'}]}]){
  const [conflicted]=checkJobs([{...sample,...fields}]);
  assert.equal(effectiveDeadline(conflicted),null);
 }
});

test('Import rejects unsafe links, duplicate IDs, malformed keywords, invalid dates and oversized input',()=>{
 for(const patch of [{id:'bad id'},{topics:'GIS'},{short:0},{salary:{}},{url:'javascript:1'},{applicationUrl:'data:text/html,hello'},
  {applicationInstructionsUrl:'https://user:password@example.org'},{deadline:'2026-02-30'},{opensAt:'2026-02-30'},{fieldEvidence:{}},
  {summary:'x'.repeat(2501)}])assert.throws(()=>checkJobs([{...sample,...patch}]));
 assert.throws(()=>checkJobs([sample,sample]));
 assert.throws(()=>checkJobs(Array(501).fill(sample)));
 assert.throws(()=>checkJobs([{...sample,extra:'字'.repeat(MAX_CATALOGUE_BYTES/3)}]),/3 MB/);
});

import { strict as assert } from 'node:assert';
import test from 'node:test';
import { evidence,baseline,validate,coverage } from '../dist/application-assistant-core.mjs';

const job = evidence('Research focuses on urban heat.\nA master degree is required.\nGIS skills are required.\nIf shortlisted, provide two references.','J');
const cv = evidence('I completed a master degree.\nNo experience with GIS.','C');

test('AI output keeps actual excerpts and cannot confirm a requirement without evidence',()=>{
  const r=validate({items:[
    {axis:'degree',job_id:'J2',cv_id:'C1',status:'supported'},
    {axis:'methods',job_id:'J3',cv_id:'C2',status:'supported'},
    {axis:'methods',job_id:'J7',cv_id:'C1',status:'supported'}
  ],angles:[{kind:'contact',idea:'Question',job_id:'J1',cv_id:'made-up'}]},job,cv);
  assert.deepEqual(r.requirements.map(x=>x.status),['supported','unknown']);
  assert.equal(r.requirements[0].job,job.J2);
  assert.equal(r.requirements[0].cv,cv.C1);
  assert.equal(r.angles.length,0);
  assert.equal(r.materials[0].stage,'If shortlisted');
  assert.equal(coverage(r)[2],100);
});

test('rule mode surfaces explicit requirements for human review',()=>{
  const r=validate(baseline(job, {}),job,{});
  assert.ok(r.requirements.some(x=>x.job===job.J2&&x.status==='missing'));
  assert.ok(r.requirements.every(x=>x.status!=='supported'));
});

import { strict as assert } from 'node:assert';
import test from 'node:test';
import { evidence,baseline,validate,coverage,forModel } from '../dist/application-assistant-core.mjs';
import { applicationExcerpt } from '../dist/fit-entry.mjs';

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

test('A denial or a learning goal cannot provide positive evidence in either mode',()=>{
  for(const [requirement,experience] of [
    ['须具备硕士学位和 GIS 技能。','我从未学过 GIS，没有硕士学位，不会做访谈。'],
    ['A master degree and GIS skills are required.','I do not hold a master degree and have never used GIS.'],
    ['A master degree and GIS skills are required.',"I don’t have a master degree. No experience with GIS."],
    ['需要硕士学位和 GIS 技能。','我计划攻读硕士并希望学习 GIS。'],
    ['A master degree and GIS skills are required.','I plan to earn a master degree and hope to learn GIS.']
  ]){
    const job=evidence(requirement,'J'), cv=evidence(experience,'C');
    const rules=baseline(job,cv);
    assert.deepEqual(rules.items.map(i=>i.axis),['methods','degree']);
    for(const status of [null,'partial','supported']){
      const items=rules.items.map(item=>({...item,status:status||item.status}));
      const angles=[{kind:'proposal',job_id:'J1',cv_id:'C1',idea:'Pretend the requirement is met'}];
      const r=validate({items,angles},job,cv);
      assert.deepEqual(coverage(r).slice(1,3),[0,0]);
      assert.equal(r.angles.length,0);
    }
  }
});

test('A separate affirmative excerpt stays available while a denial stays visible for review',()=>{
  const job=evidence('GIS skills required. Python required.','J');
  const cv=evidence('No experience with GIS in 2020. I used GIS at work in 2025. I have never used Python.','C');
  const r=validate(baseline(job,cv),job,cv);
  assert.deepEqual(r.requirements.map(row=>[row.status,row.cv]),[['partial',cv.C2],['unknown',cv.C3]]);
});

test('Editorial placeholders are neither requirements nor evidence in a pasted or imported notice',()=>{
  for(const line of ['语言：未单独核验，请查看申请要求。','材料：完整材料清单尚待核实',
    'Language: Check the entry requirements and official notice.','Documents: Complete document checklist not yet verified']){
    const job={J1:line};
    assert.deepEqual(evidence(line,'J'),{});
    assert.equal(baseline(job,{}).items.length,0);
    assert.deepEqual(forModel(job,{}).job,{});
    const r=validate({items:[{axis:'logistics',job_id:'J1',status:'supported',cv_id:'C1'}]},job,{C1:'English'});
    assert.deepEqual(r.requirements,[]);assert.deepEqual(r.materials,[]);
  }
  assert.ok(evidence('语言：IELTS 6.5，其他条件请查看官网。','J').J1);
});

test('The assistant carries time zones, alternative dates and real language requirements',()=>{
  const source={language:'未单独核验，请查看申请要求。',languageEn:'Check the entry requirements and official notice.',
    requirements:'英语和西班牙语良好。',requirementsEn:'Good English and Spanish.',
    deadline:'2026-12-14',deadlineNote:'马德里时间 23:00 截止。',deadlineNoteEn:'23:00 Madrid time.',
    referenceDeadline:'2026-12-12',fundingDeadline:'2026-12-08'};
  const zh=applicationExcerpt(source,'zh'),en=applicationExcerpt(source,'en');
  assert.doesNotMatch(zh,/未单独核验/);assert.doesNotMatch(en,/Check the entry/);
  assert.match(zh,/马德里时间 23:00/);assert.match(en,/23:00 Madrid time/);
  assert.match(zh,/英语和西班牙语/);assert.match(en,/English and Spanish/);
  for(const date of [source.deadline,source.referenceDeadline,source.fundingDeadline])assert.ok(en.includes(date)&&zh.includes(date));
  const conflict=applicationExcerpt({...source,deadlineConflict:true,deadlineNote:'两处分别列明 1 月 4 日和 1 月 5 日。'},'zh');
  assert.doesNotMatch(conflict,/2026-12-14/);assert.match(conflict,/有冲突/);assert.match(conflict,/1 月 4 日和 1 月 5 日/);
});

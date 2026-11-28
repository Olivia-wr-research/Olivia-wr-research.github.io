import {test} from 'node:test';import assert from 'node:assert/strict';
import {match,profile,terms} from '../dist/matching.mjs';import {positions} from '../dist/positions.mjs';
const j=positions.find(p=>p.id==='delft-3815'),day='2026-10-15';
test('no profile means no invented score',()=>assert.equal(match(j,{},day).score,null));
test('interest-only uses available component',()=>assert.equal(match(j,{topics:'组织治理'},day).score,100));
test('explicit weights are 70 topics and 30 methods',()=>assert.equal(match(j,{topics:'组织治理',methods:'not-a-required-method'},day).score,70));
test('duplicate terms do not inflate score',()=>assert.equal(match(j,{topics:'组织治理,组织治理'},day).score,100));
test('country preference never inflates research score',()=>assert.equal(match(j,{topics:'组织治理',countries:['奥地利']},day).score,match(j,{topics:'组织治理',countries:['荷兰']},day).score));
test('degree gap does not hide high interest overlap',()=>{const m=match(j,{topics:'组织治理',degree:'bachelor'},day);assert.equal(m.score,100);assert.equal(m.checks.find(c=>c.label==='学历要求').state,'gap');});
test('unknown requirements remain unknown',()=>assert.equal(match({...j,degree:'unknown'},{degree:'master'},day).checks.find(c=>c.label==='学历要求').state,'unknown'));
test('expired snapshot is flagged',()=>assert.equal(match(j,{},'2027-01-01').expired,true));
test('short tokens do not match inside unrelated words',()=>assert.equal(match({...j,topics:['chair']},{topics:'AI'},day).score,0));
test('methods-only profile works',()=>assert.equal(match(j,{methods:'访谈'},day).score,100));
test('arbitrary profile state rejected',()=>assert.throws(()=>profile({degree:'guaranteed-admission'})));
test('bounded token normalization handles Chinese separators',()=>assert.deepEqual(terms('AI，ai；Python'),['ai','python']));
test('English country preference matches Chinese country data',()=>assert.equal(match({...j,country:'荷兰'},{countries:['Netherlands']},day).checks.find(c=>c.label==='地区偏好').state,'preference'));
test('Chinese profile recognizes an English research method',()=>assert.ok(match({...j,methods:['network analysis']},{methods:'网络分析'},day).overlap.includes('网络分析')));
test('each real source snapshot has an official origin and no person contact fields',()=>{for(const x of positions){assert.ok(['careers.tudelft.nl','jobs.univie.ac.at','werkenbij.uva.nl','careers.universiteitleiden.nl','jobportal.ku.dk','jobs.ethz.ch','www.jobs.ethz.ch','www.jobbnorge.no'].includes(new URL(x.url).hostname));assert.equal(x.email,undefined);}});
test('official doctoral requirement stays separate from AI topic match',()=>{
 const result=match({...j,degree:'phd',country:'美国',analysisKeywords:['decarbonization']},
  {degree:'master',topics:'decarbonization',countries:['United States']},day);
 assert.equal(result.score,100);
 assert.equal(result.checks.find(c=>c.label==='学历要求').state,'gap');
 assert.equal(result.checks.find(c=>c.label==='地区偏好').state,'preference');
});
test('equivalent bilingual terms do not reduce match coverage',()=>{
 assert.equal(match({...j,analysisKeywords:['machine learning']},{topics:'机器学习, machine learning'},day).score,100);
});

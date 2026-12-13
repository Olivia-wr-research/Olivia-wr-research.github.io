import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {decision,byPreferences,hasProfile} from '../dist/decision.mjs';
import {noticeCriteria} from '../dist/notice-criteria.mjs';
import {joinNotices} from '../dist/reviewed-catalogue.mjs';
import {extendPeople} from '../dist/role-directory.mjs';
import {profile} from '../dist/matching.mjs';
import {extendScholars,rankLabel,scopeIncludes,scholarTopics,scholarProfile,scholarHits,topicIndex,relatedToSchool} from '../dist/scholars.mjs';

const read=n=>JSON.parse(readFileSync(new URL('../dist/'+n+'.json',import.meta.url)));
const packet=read('geography-scholars'),base=extendPeople(read('mentor-pilot').mentors);
const people=extendScholars(base,packet);
const supplement=read('europe-reviewed'),day=supplement.date;
const jobs=joinNotices(read('public-dataset').records,supplement,null,day);
const notices=jobs.filter(j=>j.europeIssue);
const user=profile({degree:'master',topics:'经济地理,创新地理',target:'phd',countries:['Netherlands'],support:'paid'});

test('Subject ranking coverage counts schools and respects ties and the published band',()=>{
 for(const [scope,count] of [['10',10],['50',50],['100',100],['band',50]]){
  const rows=people.filter(p=>scopeIncludes(p,scope));
  assert.equal(new Set(rows.map(p=>p.institutionEn)).size,count);
  if(scope==='band')assert.ok(rows.every(p=>rankLabel(p)==='51–100'));
 }
 assert.deepEqual([...new Set(packet.schools.filter(s=>s.tied).map(s=>s.rank))],[26,32,41,49]);
 assert.ok(!scopeIncludes({qsGeographyRank:72,qsYear:2026,qsEvidenceUrl:'x'},'100'));
});
test('Extension preserves legacy links and unique IDs through reordering and repeated imports',()=>{
 assert.deepEqual(people.slice(0,base.length).map(p=>p.id),base.map(p=>p.id));
 assert.equal(new Set(people.map(p=>p.id)).size,people.length);
 const again=extendScholars(people,packet);
 assert.equal(again.length,people.length);
 assert.deepEqual(new Set(extendScholars(base,{...packet,schools:[...packet.schools].reverse()}).map(p=>p.id)),new Set(people.map(p=>p.id)));
});
test('New faculty listings are traceable without inferring vacancies',()=>{
 const extra=people.filter(p=>p.fromDirectory);
 assert.ok(extra.length>=1600);
 for(const p of extra){
  assert.ok(p.name&&p.position&&p.institutionZh);
  assert.equal(new URL(p.officialUrl).protocol,'https:');
  assert.ok(p.evidence.some(e=>e.url===p.officialUrl&&e.observedAt===packet.checked));
  assert.equal(p.application?.recruiting,undefined);
  assert.equal(p.email,undefined);
 }
 const statements=people.filter(p=>p.statement);
 assert.equal(statements.length,packet.signals.length);
 assert.ok(statements.every(p=>new URL(p.statement.url).protocol==='https:'));
 assert.ok(statements.find(p=>p.name==='古恒宇').statement.zh.includes('2027'));
});
test('Display distinguishes source terms and deduplicates translated labels',()=>{
 const tags={topics:['Bibliometrics','Scientometrics','scientometrics','GIS','data mining']};
 assert.deepEqual(scholarTopics(tags,'zh'),['文献计量','科学计量','GIS','数据挖掘']);
 assert.deepEqual(scholarTopics({topics:['Bibliometrics','Scientometrics']},'en'),['Bibliometrics','Scientometrics']);
});
test('Matching uses bilingual topics, skips missing tags, and never uses institutional prestige',()=>{
 const hit=(p,t)=>scholarHits(topicIndex(p),scholarProfile({topics:t}));
 assert.deepEqual(hit(people.find(p=>p.name==='Nees Jan van Eck'),'科学计量,网络分析'),['科学计量','网络分析']);
 assert.equal(hit({topics:['chair']},'AI,R').length,0);
 assert.equal(hit({position:'Professor of Sociology',qsGeographyRank:1},'sociology').length,0);
 assert.ok(people.some(p=>hit(p,'创新网络').length));
 assert.ok(!relatedToSchool({institution:'University of Washington'},{institution:'Washington University'}));
});
test('Reviewed criteria cannot alter the application status and stop applying when source summaries change',()=>{
 const criteria=notices.map(noticeCriteria);
 assert.equal(criteria.filter(c=>c?.level).length,68);
 assert.equal(criteria.filter(c=>c?.clause).length,44);
 for(const j of notices){
  assert.equal(noticeCriteria({...j,requirements:j.requirements+' (updated)'}),null);
  assert.equal(noticeCriteria({...j,localImport:true}),null);
  const result=decision(j,user,day);
  assert.notEqual(result.next,'近期核过受理，核对材料和提交时区');
  assert.ok(!result.prompt||j.requirements.includes(result.prompt));
  assert.equal(j.degree,'unknown');
 }
});
test('A preference is not turned into a language requirement and a doctoral requirement is visible',()=>{
 const soft=notices.find(j=>j.requirements.includes('斯堪的纳维亚语加分'));
 const hard=notices.find(j=>j.requirements.includes('瑞典语听说读写是硬条件'));
 assert.match(decision(soft,user,day).prompt,/加分/);
 assert.match(decision(hard,user,day).prompt,/硬条件/);
 const doctorate=notices.find(j=>j.requirements.includes('社会数据和网络分析'));
 assert.equal(decision(doctorate,user,day).degreeRisk,true);
 assert.equal(decision(doctorate,profile({}),day).degreeRisk,false);
});
test('Old profiles, funding and regional preferences do not inflate research overlap',()=>{
 assert.equal(hasProfile(profile({})),false);
 assert.equal(hasProfile(profile({target:'phd'})),true);
 const j=notices[0];
 const a=decision(j,user,day),b=decision({...j,country:'荷兰'},user,day);
 assert.equal(a.m.score,b.m.score);
 assert.equal(a.funding,true);
 assert.equal(a.target,true);
 assert.ok(byPreferences({decision:b},{decision:a})<0);
 assert.equal(decision({...j,funding:'未核实'},user,day).funding,false);
});
test('Conflicts and past deadlines take precedence over a strong topical match',()=>{
 const j=notices[0];
 assert.match(decision({...j,deadlineConflict:true},user,day).next,/冲突/);
 assert.match(decision({...j,deadline:'2025-01-01'},user,day).next,/已过/);
 assert.match(decision({...j,fundingDeadline:'2025-01-01'},user,day).dateChecks,/已过/);
});

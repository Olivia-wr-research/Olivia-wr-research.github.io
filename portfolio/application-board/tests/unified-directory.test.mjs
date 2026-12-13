import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {extendPeople} from '../dist/role-directory.mjs';
import {acceptsRanks,extendScholars,extendWorld,fold,scholarHits,scholarProfile,
 sourceWorld,topicIndex,worldLabel,worldRank} from '../dist/scholars.mjs';

const read=name=>JSON.parse(readFileSync(new URL('../dist/'+name+'.json',import.meta.url)));
const old=extendScholars(extendPeople(read('mentor-pilot').mentors),read('geography-scholars'));
const packet=read('world-scholars'),people=extendWorld(old,packet);
const added=people.slice(old.length);
const schools=(w='all',g='all')=>new Set(people.filter(p=>acceptsRanks(p,w,g)).map(p=>p.institutionZh));

test('Overall and geography filters intersect without double-counting shared universities',()=>{
 assert.equal(schools().size,216);
 assert.equal(schools('200').size,200);
 assert.equal(schools('all','100').size,100);
 assert.equal(schools('200','100').size,86);
 const top=schools('all','50'),band=schools('all','band');
 assert.equal(top.size,50);
 assert.equal(band.size,50);
 assert.ok([...top].every(s=>!band.has(s)));
 assert.ok(added.every(p=>!p.qsGeographyRank));
});
test('Keep published ties and use the rank cutoff, including both schools tied at 100',()=>{
 assert.equal(schools('50').size,50);
 assert.equal(schools('100').size,102);
 const at100=people.filter(p=>p.qsWorldRank===100);
 assert.equal(new Set(at100.map(p=>p.institutionZh)).size,2);
 assert.ok(at100.every(p=>worldLabel(p)==='=100'&&acceptsRanks(p,'100','all')));
 assert.equal(worldRank({qsWorldRank:12,qsWorldSource:sourceWorld,qsWorldYear:2026}),Infinity);
 assert.equal(worldLabel({qsWorldYear:2027,qsWorldRank:12}),'');
});
test('The combined directory preserves saved IDs and independent geography ranks on re-import',()=>{
 assert.equal(new Set(people.map(p=>p.id)).size,people.length);
 const identity=p=>[p.id,p.qsYear,p.qsGeographyRank,p.qsEvidenceUrl,p.institutionZh];
 assert.deepEqual(people.slice(0,old.length).map(identity),old.map(identity));
 assert.deepEqual(extendWorld(people,packet).map(p=>p.id),people.map(p=>p.id));
});
test('Each new school has sourced staff, including profiles with no confirmed topics',()=>{
 assert.equal(new Set(added.map(p=>p.institutionZh)).size,111);
 assert.deepEqual(schools('200'),new Set(packet.schools.map(s=>s.institutionZh)));
 assert.ok(added.some(p=>!p.topics.length));
 for(const p of added){
  assert.ok(p.name&&p.position&&p.institutionZh&&p.country&&p.countryEn);
  assert.equal(new URL(p.roleSource).protocol,'https:');
  assert.equal(p.roleDate,packet.checked);
  assert.equal(p.officialUrl,p.evidence[0].url);
  assert.ok(!p.vacancy&&!p.funding&&!p.deadline);
 }
});
test('A supervision statement links to the named person and retains its precise scope',()=>{
 const notes=added.filter(p=>p.statement);
 assert.equal(notes.length,packet.signals.length);
 for(const s of packet.signals){
  const p=notes.find(p=>p.name===s.name&&p.institutionEn===s.institution);
  assert.equal(p.statement.kind,s.kind);
  assert.equal(p.statement.url,s.url);
  assert.equal(p.statement.checked,packet.checked);
  assert.match(s.url,/^https:\/\//);
  if(s.kind==='graduate')assert.match(p.statement.zh,/层次待核实/);
 }
 assert.ok(added.some(p=>p.position.includes('Professor')&&!p.statement));
});
test('New profiles match Chinese research interests through their documented English topics',()=>{
 const person=added.find(p=>fold(p.name)==='tom brokel');
 assert.equal(worldRank(person),104);
 for(const topics of ['经济地理','创新网络','社会网络分析']){
  assert.ok(scholarHits(topicIndex(person),scholarProfile({topics})).length,topics);
 }
 assert.deepEqual(scholarHits(topicIndex(added.find(p=>!p.topics.length)),scholarProfile({topics:'GIS'})),[]);
});
test('Unsupported, partial or repeated overall ranking releases are rejected',()=>{
 for(const change of [{year:2026},{scope:'Geography'},{source:''},{schools:packet.schools.slice(1)}]){
  assert.throws(()=>extendWorld(old,{...packet,...change}),/invalid_world_release/);
 }
 assert.throws(()=>extendWorld(old,{...packet,schools:[packet.schools[1],...packet.schools.slice(1)]}),/invalid_world_school/);
});
test('Every overall top 200 university has searchable research topics with traceable evidence',()=>{
 assert.deepEqual(new Set(people.filter(p=>p.topics?.length).map(p=>p.institutionZh)),schools());
 const withTopics=people.filter(p=>acceptsRanks(p,'200','all')&&p.topics?.length);
 assert.deepEqual(new Set(withTopics.map(p=>p.institutionZh)),schools('200'));
 for(const p of withTopics.filter(p=>p.topicSource)){
  assert.equal(new URL(p.topicSource).protocol,'https:');
  assert.ok(p.evidence.some(e=>e.url===p.topicSource));
  assert.ok(p.evidence.some(e=>e.url===p.roleSource));
 }
 const toronto=withTopics.find(p=>p.name==='Christopher Higgins');
 assert.ok(toronto.topicSource&&toronto.topicSource!==toronto.roleSource);
});

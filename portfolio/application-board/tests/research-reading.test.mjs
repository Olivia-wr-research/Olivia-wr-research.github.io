import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {extendScholars,extendWorld,acceptsRanks} from '../dist/scholars.mjs';
import {attachReadings,readingLabel,readingShortcuts,readingIdentity,readingType,researchIndex,indexPapers,queryTerms,hasWords,readingFor,
 relatedReadings,articleSearch,displayedTopics} from '../dist/research-reading.mjs';
import {extendPeople} from '../dist/role-directory.mjs';

const read=n=>JSON.parse(readFileSync(new URL('../dist/'+n+'.json',import.meta.url)));
const roster=extendWorld(extendScholars(extendPeople(read('mentor-pilot').mentors),read('geography-scholars')),read('world-scholars'));
const packet=read('research-readings');
const people=attachReadings(roster,packet);
const byName=name=>people.find(p=>p.name===name);
const record=p=>({who:readingIdentity(p),works:indexPapers(p),what:researchIndex(p).join(' ')});
const find=(p,query)=>readingFor(record(p),queryTerms(query));
const ds=byName('Dashun Wang'),tb=byName('Tom Brökel'),vt=byName('Vincent Traag');

test('Study notes bind once to the actual staff record and carry traceable public sources',()=>{
 const notes=people.flatMap(p=>p.readings||[]);
 assert.equal(notes.length,packet.readings.length);
 assert.equal(new Set(notes.map(w=>w.url.toLowerCase())).size,notes.length);
 assert.equal(new Set(notes.map(w=>w.title.toLowerCase())).size,notes.length);
 assert.ok(people.filter(p=>p.readings).length>=100);
 for(const w of notes){
  assert.ok(w.question.endsWith('？')&&w.approach.length>=12&&w.finding.length>=12,w.title);
  assert.ok(w.tags.length>=2);
  assert.equal(new Set(w.tags.map(t=>readingLabel(t,'zh'))).size,w.tags.length);
  for(const t of w.tags)assert.doesNotMatch(readingLabel(t,'en'),/[\u3400-\u9fff]/);
  for(const u of [w.url,w.source])assert.equal(new URL(u).protocol,'https:');
 }
 assert.equal(readingType(notes.find(w=>w.type==='preprint'),'zh'),'预印本');
 assert.equal(readingType(notes.find(w=>w.type==='report'),'en'),'Report');
});
test('A reading never overwrites a profile, creates a vacancy or changes rank or supervision',()=>{
 assert.deepEqual(people.map(({readings,...p})=>p),roster);
 const signals=people.filter(p=>p.statement);
 assert.ok(signals.length>=58&&signals.every(p=>p.readings?.length));
 const core=people.filter(p=>acceptsRanks(p,'200','100'));
 assert.equal(new Set(core.map(p=>p.institutionZh)).size,86);
 const supplemented=people.find(p=>p.readings&&!p.topics.length);
 assert.ok(supplemented&&researchIndex(supplemented).length);
 assert.deepEqual(displayedTopics(supplemented,'zh'),[]);
});
test('Identity mismatch, duplicate, unsafe or incomplete readings cannot be presented as evidence',()=>{
 const one=packet.readings[0];
 for(const invalid of [{name:'Wrong name'},{id:'missing-person'},{year:2099},{url:'http://example.com'},{source:'javascript:void(0)'},{tags:[]},{finding:''}]){
  assert.ok(!attachReadings(roster,{...packet,readings:[{...one,...invalid}]}).some(p=>p.readings));
 }
 assert.equal(attachReadings(roster,{...packet,readings:[one,one]}).flatMap(p=>p.readings||[]).length,1);
 assert.throws(()=>attachReadings(roster,{}),/invalid_readings/);
});
test('Search picks the specific paper by question, evidence, method, English title or researcher',()=>{
 assert.equal(find(ds,'论文影响力').year,2014);
 assert.equal(find(ds,'深度学习').year,2021);
 assert.equal(find(ds,'hot streaks').year,2021);
 assert.equal(find(ds,'Dashun Wang 学者流动').year,2014);
 assert.equal(find(vt,'Web of Science').year,2021);
 assert.equal(find(vt,'社群发现').year,2019);
 assert.equal(find(vt,'OpenAlex').type,'preprint');
 assert.equal(find(tb,'ERGM').year,2018);
 assert.equal(find(tb,'亚琛工业大学 生物技术').year,2018);
 assert.equal(find(tb,'ERGM 荷兰'),null);
 assert.equal(find(tb,'创新网络').year,2012);
 assert.equal(find(tb,'深度学习'),null);
});
test('Specialized mobility and method queries exclude adjacent populations and incidental substrings',()=>{
 assert.ok(find(ds,'科学家流动')&&find(ds,'人才流动'));
 assert.ok(find(byName('John Connell'),'人才流动'));
 assert.equal(find(byName('John Connell'),'科学家流动'),null);
 assert.equal(find(byName('古恒宇'),'researcher mobility'),null);
 assert.equal(hasWords('bergman',queryTerms('ERGM')),false);
 assert.equal(hasWords('logistics',queryTerms('GIS')),false);
 assert.equal(hasWords('urban planning',queryTerms('AI')),false);
});
test('Related reading requires specific shared evidence and excludes the current author and duplicates',()=>{
 const links=relatedReadings(ds,people);
 assert.ok(links.length>0&&links.length<=3);
 assert.equal(new Set(links.map(n=>n.author.id)).size,links.length);
 for(const {author,article,shared} of links){
  assert.notEqual(author.id,ds.id);
  assert.ok(author.readings.includes(article)&&shared.length);
  assert.ok(shared.every(k=>article.tags.includes(k)));
 }
 assert.deepEqual(relatedReadings({id:'blank',topics:[]},people),[]);
});
test('Search links send only public name and institution, without profile fields',()=>{
 const url=new URL(articleSearch({...tb,notes:'secret',interest:'secret'}));
 assert.equal(url.origin,'https://scholar.google.com');
 assert.equal(url.searchParams.get('q'),'"Tom Brökel" "RWTH Aachen University"');
 assert.equal(url.searchParams.size,1);
});

test('Quick searches use distinct topic labels and do not take a job title as study evidence',()=>{
 const person=byName('Sander Buningh');
 const transport=record({...person,position:'Senior Researcher Mobility'});
 for(const lang of ['zh','en']){
  const labels=readingShortcuts(lang);
  assert.equal(new Set(labels).size,8);
  const [broad,specific]=labels;
  assert.ok(find(ds,specific)&&find(byName('John Connell'),broad));
  assert.equal(find(byName('John Connell'),specific),null);
  assert.equal(hasWords(transport.what+' | '+transport.who,queryTerms(specific)),false);
  assert.ok(hasWords(transport.who,queryTerms('Sander Buningh')));
 }
});
test('Read next follows the selected study, including a method on a secondary paper',()=>{
 const paper=find(tb,'ERGM');
 const related=relatedReadings(tb,people,3,paper);
 assert.ok(related.some(r=>r.author.name==='James Moody'&&r.shared.includes('指数随机图模型')));
 assert.ok(related[0].shared.some(t=>paper.tags.includes(t)));
});

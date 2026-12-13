import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {extendScholars,extendWorld} from '../dist/scholars.mjs';
import {extendPeople} from '../dist/role-directory.mjs';
import {attachReadings} from '../dist/research-reading.mjs';
import {attachPeriods} from '../dist/research-periods.mjs';
import {classify,fields,fieldCounts,fieldQuery,mixFields} from '../dist/geography-fields.mjs';

const read=n=>JSON.parse(readFileSync(new URL('../dist/'+n+'.json',import.meta.url)));
const people=extendWorld(extendScholars(extendPeople(read('mentor-pilot').mentors),read('geography-scholars')),read('world-scholars'));
const rows=attachPeriods(attachReadings(people,read('research-readings')),read('research-periods')).map(p=>({p,areas:classify(p)}));
const labels=name=>rows.find(r=>r.p.name===name).areas;

test('Every field has a distinct bilingual search, real results and coherent counts',()=>{
 const counts=fieldCounts(rows);
 assert.equal(counts.get('all'),people.length);
 const ids=new Set();
 for(const field of fields){
  for(const b of [field,...field.branches]){
   assert.ok(!ids.has(b.id));ids.add(b.id);
   for(const key of [b.zh,b.en,...b.aliases])assert.equal(fieldQuery(key),b.id,key);
   const matches=rows.filter(r=>r.areas.has(b.id));
   assert.ok(matches.length>0,b.id);
   assert.equal(matches.length,counts.get(b.id));
   assert.ok(matches.every(r=>r.areas.has(field.id)),b.id);
  }
 }
 for(const key of ['GIS','gis','GIScience','地理信息科学','geographic information science'])assert.equal(fieldQuery(key),'gis');
 assert.equal(fieldQuery('自然地理'),'physical');
 assert.equal(fieldQuery('遥感'),'sensing');
 assert.equal(fieldQuery('logistics'),undefined);
});

test('Topic evidence can span fields even if an old department label points elsewhere',()=>{
 const samples=[
  ['Wei Luo','gis','systems','spatial','networks'],['Hao Li','gis','computing'],
  ['Yingwei Yan','gis','participatory'],['Yi-Chen Wang','gis','remote','spatial'],
  ['Matt Tomkins','physical','landforms','ice'],['Patrice Carbonneau','physical','landforms','remote','sensing'],
  ['Gareth Rees','ice','remote','lidar'],['Myles Allen','climate'],['Jinbao LI','past','bio'],
  ['Andy Large','water'],['Gail L. Chmura','bio'],['George Zhizhao LIU','survey','climate'],
  ['Lorenz Hurni','maps'],['亢孟军','maps','computing'],['Patrick Hostert','sensing']
 ];
 for(const [name,...ids] of samples)for(const id of ids)assert.ok(labels(name).has(id),name+' '+id);
 for(const name of ['Wei Luo','Hao Li','Yi-Chen Wang'])assert.ok(!labels(name).has('human'),name);
 const joint=classify({discipline:'人文地理',topics:['河流遥感','气候学'],topicsEn:['River remote sensing','Climatology']});
 assert.equal(joint.get('remote'),'河流遥感');
 assert.equal(joint.get('physical'),'河流遥感');
 assert.equal(fieldCounts([{areas:joint}]).get('physical'),1);
 assert.ok(!joint.has('human'));
});

test('No assignment from an appointment, a substring or a personal preference',()=>{
 for(const [name,id] of [['Sung Ho HUR','gis'],['Craig Thomas','remote'],['Connor Barker','remote'],
  ['Juanita Sundberg','physical'],['Matthew Evenden','physical'],['Harriet Bulkeley','physical']]){
  assert.ok(!labels(name).has(id),name);
 }
 assert.equal(classify({discipline:'自然地理',position:'GIS professor',department:'Cartography',mine:['GIS']}).size,0);
 assert.equal(classify({topics:['政治生态学','气候治理','卫星治理','河流政治']}).has('physical'),false);
 assert.equal(classify({topics:['sediment transport','bird migration']}).has('regional'),false);
 assert.equal(classify({topics:['spatial econometrics']}).has('economic'),false);
 assert.equal(classify({topics:['GIS'],period:{recent:['历史地理']}}).has('human'),false);
 assert.equal(classify({period:{recent:['第四纪']}}).get('past'),'第四纪');
 assert.equal(classify({readings:[{tags:['冰川水文']}]}).get('water'),'冰川水文');
});

test('The default directory mixes schools and disciplines, with one card per original record',()=>{
 const mixed=mixFields(rows,fields);
 assert.equal(mixed.length,rows.length);
 assert.deepEqual(new Set(mixed.map(r=>r.p.id)),new Set(people.map(p=>p.id)));
 const first=mixed.slice(0,fields.length);
 assert.equal(new Set(first.map(r=>r.p.institutionZh||r.p.institutionEn)).size,fields.length);
 for(const f of fields)assert.ok(first.some(r=>r.areas.has(f.id)),f.id);
 assert.deepEqual(mixFields([],fields),[]);
});

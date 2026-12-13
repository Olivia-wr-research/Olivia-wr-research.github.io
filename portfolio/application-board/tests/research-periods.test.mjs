import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {attachPeriods,periodRows,identify,lookupPeriods,summarizeWorks} from '../dist/research-periods.mjs';
import {extendScholars,extendWorld} from '../dist/scholars.mjs';
import {extendPeople} from '../dist/role-directory.mjs';
const read=n=>JSON.parse(readFileSync(new URL('../dist/'+n+'.json',import.meta.url)));
const people=extendWorld(extendScholars(extendPeople(read('mentor-pilot').mentors),read('geography-scholars')),read('world-scholars'));
const file=read('research-periods');
const catalog=attachPeriods(people,file);
const get=n=>catalog.find(x=>x.name===n);
test('Published period summaries belong to distinct public profiles and preserve the original records',()=>{
 assert.equal(catalog.filter(p=>p.period).length,file.records.length);
 assert.ok(file.records.length>=150);
 assert.deepEqual(catalog.map(({period,...p})=>p),people);
 for(const r of file.records){
  const [a,b]=periodRows(r);
  assert.ok(b.count>0&&a.count<=b.count);
  assert.ok(b.tags.length>0);
  assert.equal(Boolean(a.count),Boolean(a.tags.length));
  assert.ok(['lead','international','journalItems',undefined].includes(r.scope));
 }
});
test('Nested calendar windows count each year once and report missing evidence separately',()=>{
 const tom=get('Tom Brökel').period;
 assert.deepEqual(periodRows(tom).map(x=>[x.start,x.end,x.count]),[[2024,2026,10],[2022,2026,16]]);
 assert.ok(!periodRows(tom)[0].tags.includes('学生流动'));
 assert.ok(periodRows(tom)[1].tags.includes('学生流动'));
 assert.equal(get('古恒宇').period.scope,'lead');
 assert.equal(periodRows({annual:[1,0,0,0,0],recent:[],earlier:['A']})[0].count,null);
 assert.equal(periodRows()[1].count,null);
 assert.deepEqual(periodRows({readings:[{year:2026}],annual:[0,0,0,0,0]})[0].tags,[]);
});
test('Mismatched, unsafe or duplicate records cannot attach to a person',()=>{
 const r=file.records[0];
 assert.equal(attachPeriods([{id:r.id,name:'Other'}],file)[0].period,undefined);
 for(const records of [[r,r],[{...r,annual:[2]}],[{...r,source:'javascript:alert(1)'}],[{...r,recent:[],annual:[1,1,1,1,1]}]]){
  assert.throws(()=>attachPeriods(people,{...file,records}));
 }
});
const a={display_name:'Alex Smith',id:'https://openalex.org/A123',last_known_institutions:[{display_name:'Test University'}]};
const p={name:'Alex Smith',institutionEn:'Test University (TU)',private:'secret'};
test('Name-only, ambiguous and conflicting identifiers fail closed',()=>{
 assert.equal(identify(p,[a]),a.id);
 assert.throws(()=>identify(p,[a,{...a,id:'https://openalex.org/A124'}]));
 assert.throws(()=>identify({...p,institutionEn:'Example College'},[a]));
 assert.throws(()=>identify({...p,externalIds:{orcid:'x'}},[a]));
});
const work=(id,year,topic)=>({id,doi:'10.0000/'+id,publication_year:year,primary_topic:{display_name:topic}});
test('Live metadata is counted only after complete pagination and DOI deduplication',async()=>{
 const calls=[];
 const request=async(url,options)=>{
  assert.equal(options.referrerPolicy,'no-referrer');
  assert.ok(!url.includes('secret'));
  calls.push(url);
  const results=[[a],[work('1',2026,'recent')],[work('2',2022,'early')]][calls.length-1];
  return {ok:true,json:async()=>({results,meta:{count:calls.length===1?1:2,next_cursor:'next'}})};
 };
 const result=await lookupPeriods(p,request);
 assert.equal(calls.length,3);
 assert.deepEqual(periodRows(result).map(x=>x.count),[1,2]);
 assert.deepEqual(result.recent,['recent']);
 assert.ok(result.five.includes('early'));
 assert.equal(summarizeWorks([work('1',2026,'n'),{...work('1',2025,'n'),id:'3'}],a.id).annual[4],1);
 await assert.rejects(lookupPeriods(p,async()=>({ok:false,status:429})),/limit/);
 await assert.rejects(lookupPeriods(p,async()=>({ok:true,json:async()=>({meta:{count:2},results:[a]})})),/identity/);
});
test('A verified ORCID mapping skips ambiguous author search and still requires complete pages',async()=>{
 const person=get('Mei-Po Kwan');
 const fetchPage=async url=>{
  const q=new URL(url).searchParams;
  assert.ok(q.get('filter').startsWith('author.id:A5009185228,'));
  const page=Number(q.get('page'));
  const results=page===1?Array.from({length:100},(_,i)=>work('id'+i,2026,'Topic')):[work('other',2023,'Older')];
  return {ok:true,json:async()=>({meta:{count:101},results})};
 };
 const record=await lookupPeriods(person,fetchPage);
 assert.deepEqual(periodRows(record).map(w=>w.count),[100,101]);
 await assert.rejects(lookupPeriods(person,async()=>({ok:true,json:async()=>({meta:{count:101},results:[]})})),/incomplete/);
});

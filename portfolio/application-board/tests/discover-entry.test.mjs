import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {publicReleaseDataset} from '../dist/public-data.mjs';
import {opportunityState} from '../dist/opportunity.mjs';

const read=n=>readFileSync(new URL('../dist/'+n,import.meta.url),'utf8');
const radar=read('radar.mjs'),geo=read('geography-ui.mjs');
const reset=radar.slice(radar.indexOf('function reset('),radar.indexOf('setupShell();'));
const discover=radar.match(/\$\('#discover'\)\.onclick=[^;]+;/)?.[0];
const filters=geo.slice(geo.indexOf('function resetTrack('),geo.indexOf('\n defaultTime();'));
const fresh=publicReleaseDataset.records.find(j=>opportunityState(j,'2026-11-07').eligibleForOpenRecommendation);
for(const [name,jobs,expected] of [
 ['entire catalogue verified',[fresh],'open'],
 ['one verified role cannot hide reviewed notices',[fresh,{type:'phd',review:{result:'notice'},deadline:'2026-11-14'}],'all'],
 ['no verified openings defaults to the labelled catalogue',[{type:'phd',deadline:'2027-10-10'}],'all']
]){
 test('Discover clears saved mode, category, geography, search and sort before rendering. '+name,()=>{
  const time={value:'14'},kind={value:'work'},country={value:'瑞典'};
  const elements={'#discover':{},'#sort':{value:'match'},'#search':{value:'GIS'}};
  const calls=[];
  const context={savedOnly:true,journey:{leave(){calls.push('leave');}},$:s=>elements[s],
   selects:[time,kind,country],time,calendarDate:()=> '2026-11-07',getJobs:()=>jobs,opportunityState,
   scrollTo(){},change(){calls.push([time.value,kind.value,country.value]);}};
  vm.runInNewContext(filters+'\nconst geographyUI={resetTrack,defaultTime};\n'+reset+'\n'+discover,context);
  elements['#discover'].onclick();
  assert.equal(context.savedOnly,false);assert.equal(elements['#search'].value,'');assert.equal(elements['#sort'].value,'default');
  assert.deepEqual(calls,['leave',[expected,'all','all']]);
 });
}

test('Search and categories leave the initial subset, but preserve deliberate time filters',()=>{
 const time={value:'all'},level={value:'all'},type={value:'all'},button={dataset:{task:'masters'}};
 const elements={'#search':{value:'GIS'}};
 const degree={value:'phd'}; const context={time,level,type,degree,selects:[time,level,type,degree],calendarDate:()=> '2026-11-07',getJobs:()=>[fresh],opportunityState,
  $:s=>elements[s],document:{querySelectorAll(){return [button];}},change(){},onChange(){}};
 const bind=geo.slice(geo.indexOf('for(const select of selects)select.onchange'),geo.indexOf('const toolbar='));
 const search=radar.slice(radar.indexOf('function searchCatalogue('),radar.indexOf("$('#reset').onclick="));
 vm.runInNewContext(filters+'\nconst geographyUI={exploreCatalogue};defaultTime();\n'+bind+'\n'+search,context);
 assert.equal(time.value,'open');
 elements['#search'].oninput({isComposing:true});assert.equal(time.value,'open');
 elements['#search'].oncompositionend();assert.equal(time.value,'all');
 context.defaultTime();button.onclick();assert.equal(degree.value,'all');assert.equal(level.value,'masters');assert.equal(time.value,'all');
 for(const value of ['open','14','unknown']){
  time.value=value;time.onchange();elements['#search'].oninput({});button.onclick();level.onchange();
  assert.equal(time.value,value);
 }
});

test('An imminent deadline precedes a rolling role without changing review status',()=>{
 const sort=radar.slice(radar.indexOf('const byDeadline='),radar.indexOf("if(sort==='match')"));
 const row=(d,days,open=false)=>({deadline:d,j:{},state:{deadline:{days},eligibleForOpenRecommendation:open}});
 const rows=[row('9999',null),row('9999',null,true),row('2026-12-18',5),row('2027-02-02',51),row('2026-12-14',1)];
 vm.runInNewContext(sort,{rows,sort:'default',newestCollected:()=>0});
 assert.deepEqual(rows.map(r=>r.state.deadline.days),[1,5,null,51,null]);
 assert.deepEqual(rows.map(r=>r.state.eligibleForOpenRecommendation),[false,false,true,false,false]);
});

test('Shared collections replace unrelated saved filters and never replace a local import',()=>{
 const startup=radar.slice(radar.indexOf('const entry=new URL(location.href)'));
 for(const [key,expect] of [['europe','europe-issue'],['jobs','work'],['leads','#daily-leads'],['review','#focus-reviews'],['sources','#sources-tab'],['unknown',null]]){
  for(const local of [true,false]){
   const jobs=[],context={jobs,geographyOpportunities:local?[]:jobs,supplement:{},savedOnly:true,
    document:{body:{dataset:{route:'list'}}},URL,location:{href:'https://example.org/?collection='+key},
    history:{replaceState(){}},journey:{leave(){}},scrollTo(){},chosen:null,
    collection:(time,work)=>{context.chosen=work?'work':time;},$:selector=>({click:()=>{context.chosen=selector;}})};
   vm.runInNewContext(startup,context);
   assert.equal(context.chosen,local?null:expect);
  }
 }
});

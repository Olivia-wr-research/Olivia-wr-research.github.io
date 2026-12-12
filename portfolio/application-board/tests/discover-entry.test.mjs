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
 ['fresh evidence defaults to verified open',[fresh],'open'],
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

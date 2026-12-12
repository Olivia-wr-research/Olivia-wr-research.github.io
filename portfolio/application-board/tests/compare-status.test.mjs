import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {publicReleaseDataset} from '../dist/public-dataset.mjs';
import {comparisonStatusFields} from '../dist/journey.mjs';
import {sheetRow} from '../dist/geography-ui.mjs';
import {availabilityLabel} from '../dist/atlas.mjs';
import {joinNotices} from '../dist/reviewed-catalogue.mjs';
import {isPublicOpportunity,collapseProgrammeRows} from '../dist/opportunity.mjs';
import {calendarDate} from '../dist/calendar-date.mjs';
const packet=JSON.parse(readFileSync(new URL('../dist/europe-reviewed.json',import.meta.url),'utf8'));
const joined=joinNotices(publicReleaseDataset.records,packet,null,packet.date);
const displayed=collapseProgrammeRows(joined.filter(j=>isPublicOpportunity(j,packet.date)).map(j=>({j})));
test('Shared availability label is nonempty in comparisons and TSV across both languages',()=>{
 const day=calendarDate();
 for(const lang of ['zh','en'])for(const {j} of displayed){
  const text=availabilityLabel(j,lang,day);
  assert.ok(text,j.id);
  assert.equal(comparisonStatusFields(j,lang,day).status,text);
  assert.equal(sheetRow(j,0,lang)[14],text);
 }
});
test('Comparison preserves the distinction between a notice, redirect and a conflict',()=>{
 const describe=j=>comparisonStatusFields(j,'zh',packet.date).status;
 assert.equal(describe(joined.find(j=>j.id==='geo-eth-glaciology')),'原帖已跳转');
 assert.equal(describe(joined.find(j=>j.id==='geo-uis-311742')),'公告已查 · 受理待确认');
 assert.equal(describe(joined.find(j=>j.europeIssue&&j.deadlineConflict)),'信息有冲突');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isPublicOpportunity} from '../dist/opportunity.mjs';
import {chineseSchool, chineseRole, cleanDisplay} from '../dist/chinese-display.mjs';

test('public visibility excludes expired and closed records on every listing path', () => {
  const today = '2026-12-01';
  const job = {type: 'faculty', deadlineType: 'fixed'};
  assert.equal(isPublicOpportunity({...job, deadline: '2026-11-30'}, today), false);
  assert.equal(isPublicOpportunity({...job, deadline: today}, today), true);
  assert.equal(isPublicOpportunity({...job, deadline: '2026-12-02', releaseStatus: 'closed'}, today), false);
  assert.equal(isPublicOpportunity({...job, status: 'closed'}, today), false);
  assert.equal(isPublicOpportunity({...job, deadlineType: 'rolling'}, today), true);
  assert.equal(isPublicOpportunity({type: 'phd-programme', status: 'programme'}, today), true);
});

test('Chinese directory can render every current school and does not guess an unknown position', () => {
  const {mentors} = JSON.parse(readFileSync(new URL('../dist/mentor-pilot.json', import.meta.url)));
  for (const person of mentors) assert.match(chineseSchool(person.institution) || chineseSchool(person.institutionEn), /[\u3400-\u9FFF]/);
  assert.equal(chineseRole('Professor of Earth System Science'), '地球系统科学教授');
  assert.equal(chineseRole('Tenured Assistant Professor'), '助理教授');
  assert.equal(chineseRole('Unmapped honorary appointment'), '');
  assert.equal(cleanDisplay('地理\u200b学'), '地理学');
});

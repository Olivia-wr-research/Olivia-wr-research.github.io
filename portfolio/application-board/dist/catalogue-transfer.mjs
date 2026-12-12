// Catalogue snapshots and personal application backups use separate formats.
// A local copy can retain restrictions, never a trusted verification result.
import {safeUrl,validDate} from './core.mjs?v=product-ready-20261106';
import {calendarDate} from './calendar-date.mjs?v=product-ready-20261106';
import {hasCriticalConflict} from './opportunity.mjs?v=20261213qa';
import {availabilityLabel} from './atlas.mjs?v=20261213touch';

export const MAX_CATALOGUE_BYTES=3_000_000;
const required=['id','title','institution','country','city','field','degree','language','funding','deadline','summary','requirements','caution','url'];
const optional=[
 'type','category','recordKind','short','salary','titleEn','institutionEn','countryEn','cityEn','fieldEn','summaryEn',
 'requirementsEn','cautionEn','fundingEn','salaryEn','languageEn','duration','durationEn','checkedAt','collectedAt',
 'degreeType','deadlineType','deadlineKind','deadlineNote','deadlineNoteEn','reviewDate','startDate','startDateEn',
 'materials','materialsEn','applicationProcess','applicationProcessEn','fit','fitEn','applicationUrl','applicationInstructionsUrl'
];
const dates=['opensAt','fundingDeadline','priorityDeadline','priorityDate','referenceDeadline','mainRoundDeadline','clearingDeadline','portalSubmissionDeadline'];
const archiveValues=new Set(['closed','expired','withdrawn','archived']);
function archiveStatus(j){
 const statuses=[j.status,j.releaseStatus,j.announcementStatus,j.announcement_status,j.currentOpenStatus,j.applicationPortalStatus,j.review?.result,j.review?.signal];
 if(statuses.includes('expired'))return 'expired';
 if(statuses.some(v=>archiveValues.has(v))||j.archived===true)return 'closed';
 return '';
}

function checkSize(rows){
 if(!Array.isArray(rows)||rows.length>500)throw Error('目录应为数组，最多 500 条');
 if(new TextEncoder().encode(JSON.stringify(rows)).byteLength>MAX_CATALOGUE_BYTES)throw Error('目录文件超过 3 MB');
}

function copyText(out,row,key){
 if(typeof row[key]!=='string'||row[key].length>2500)throw Error('岗位字段缺失或格式错误：'+key);
 out[key]=row[key];
}

export function checkJobs(rows){
 checkSize(rows);
 const ids=new Set();
 const data=rows.map(row=>{
  if(!row||typeof row!=='object'||Array.isArray(row))throw Error('岗位格式错误');
  const out={short:'',salary:''};
  for(const k of required)copyText(out,row,k);
  for(const k of optional)if(row[k]!==undefined)copyText(out,row,k);
  if(!/^[A-Za-z0-9_-]+$/.test(out.id)||ids.has(out.id)||!validDate(out.deadline)||
    !['master','master_or_exception','phd','any','unknown'].includes(out.degree))throw Error('岗位 ID、日期或学历类型错误');
  ids.add(out.id);
  for(const k of dates){
   if(row[k]==null)continue;
   if(typeof row[k]!=='string'||!validDate(row[k]))throw Error('日期格式错误：'+k);
   out[k]=row[k];
  }
  for(const k of ['url','applicationUrl','applicationInstructionsUrl'])if(out[k])out[k]=safeUrl(out[k]);
  if(!out.url)throw Error('必须提供岗位原始来源');
  for(const k of ['topics','methods']){
   const words=row[k];
   if(!Array.isArray(words)||words.length>40||words.some(s=>typeof s!=='string'||s.length>100))throw Error('关键词格式错误');
   out[k]=[...words];
  }
  if(row.fieldEvidence!=null&&!Array.isArray(row.fieldEvidence))throw Error('证据格式错误');
  // Flatten conflict signals before discarding all supplied evidence and review claims.
  if(hasCriticalConflict(row))out.deadlineConflict=true;
  const archive=archiveStatus(row);
  out.status=archive||(['programme','resource'].includes(row.status)?row.status:'listed');
  if(archive)out.releaseStatus=archive;
  if(row.announcementStatus==='not_yet_open'||row.announcement_status==='not_yet_open')out.announcementStatus='not_yet_open';
  if(row.applicationPortalStatus==='login_required')out.applicationPortalStatus='login_required';
  out.localImport=true;
  out.statusLabel='本地导入 · 未经本站核验';
  out.statusLabelEn='Local import · not independently verified';
  return out;
 });
 checkSize(data);
 return data;
}

function exportLabel(row,lang,today){
 const archive=archiveStatus(row),en=lang==='en';
 if(archive==='closed')return en?'Closed or withdrawn':'已关闭或撤下';
 if(archive==='expired')return en?'Deadline passed':'截止日期已过';
 return availabilityLabel(row,lang,today);
}

// Keep the original array contract, including archival rows, for existing backups.
export function exportCatalogue(rows,today=calendarDate()){
 const result=rows.map(row=>({...row,statusLabel:exportLabel(row,'zh',today),statusLabelEn:exportLabel(row,'en',today)}));
 checkSize(result);
 return result;
}

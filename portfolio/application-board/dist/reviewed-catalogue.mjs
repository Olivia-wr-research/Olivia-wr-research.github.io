import {opportunityState,deadlineInfo} from './opportunity.mjs?v=zh-visibility-20261201';
import {calendarDate} from './calendar-date.mjs?v=product-ready-20261106';

// A dated, editorially checked notice never supplies portal-acceptance evidence.
// The daily sidecar only reports whether the recorded notice is still visible.
function guardURL(value){
 const u=new URL(value);
 if(u.protocol!=='https:'||u.username||u.password)throw Error('invalid_source');
}
export function joinNotices(baseline,packet,health,today=calendarDate()){
 const ids=new Set(baseline.map(row=>row.id));
 const urls=new Set(baseline.map(row=>row.url));
 if(!Array.isArray(packet.records)||!Array.isArray(packet.reviews)||deadlineInfo(packet.date,today).days===null||packet.date>today)throw Error('notice_release_date');
 const reviews=new Map();
 for(const r of packet.reviews){
  if(!ids.has(r.id)||reviews.has(r.id)||!['notice','uncertain','closed','future'].includes(r.result))throw Error('notice_reference');
  guardURL(r.url);reviews.set(r.id,r);
 }
 const checked=health?.date>=packet.date&&health.date<=today&&deadlineInfo(health.date,today).days!==null&&Array.isArray(health.checks);
 const observations=new Map(checked?health.checks.map(c=>[c.id,c.status]):[]);
 const records=baseline.map(j=>{
  const r=reviews.get(j.id);
  if(!r)return j;
  const result=r.result==='uncertain'&&j.id.startsWith('geo-eth-')?'redirect':r.result;
  const updated={...j,review:{...r,result,date:packet.date}};
  if(result==='closed'&&!opportunityState(j,today).eligibleForOpenRecommendation)updated.releaseStatus='closed';
  return updated;
 });
 for(const j of packet.records){
  if(!/^geo-[a-zA-Z0-9_-]+$/.test(j.id)||ids.has(j.id)||urls.has(j.url)||!j.quote||!j.requirements||!j.fit||!j.title||!j.titleEn||deadlineInfo(j.deadline,packet.date).days===null)throw Error('notice_incomplete');
  ids.add(j.id);urls.add(j.url);
  for(const key of ['url','applicationUrl','quoteUrl','evidenceUrl','eligibilityUrl','secondaryUrl','additionalSource','ruleUrl','fundingSource'])if(j[key])guardURL(j[key]);
  const signal=observations.get(j.id),retired=signal==='withdrawn';
  const review={date:packet.date,url:j.quoteUrl||j.evidenceUrl||j.url,quote:j.quote,result:retired?'closed':'notice'};
  if(signal){review.observed=health.date;review.signal=signal;}
  records.push({...j,review,europeIssue:true,checkedAt:packet.date,collectedAt:packet.date,
   status:retired?'closed':'listed',currentOpenStatus:'unknown',announcementStatus:retired?'closed':'unknown',
   degree:'unknown',deadlineType:'fixed',contentReviewStatus:'notice_reviewed',
   fieldEvidence:[{field:'deadline',status:j.deadlineConflict?'conflict':'supported',url:review.url,quote:j.quote,observedAt:packet.date,value:j.deadline}],
   methods:j.methods||[],topics:j.topics||[],analysisKeywords:[],language:'未单独核验，请查看申请要求。',languageEn:'Check the entry requirements and official notice.',
   caution:j.fit,cautionEn:j.fitEn,applicationProcess:j.portalNote||'通过官方公告确认当前申请入口与所需文件。',applicationProcessEn:'Verify the submission route and documents with the institution.'
  });
 }
 return records;
}
export function noticeCategory(j,today=calendarDate()){
 const state=opportunityState(j,today).state;
 if(state!=='unknown')return state;
 if(j.review?.result==='redirect')return 'redirect';
 if(j.review?.signal==='changed')return 'changed';
 if(j.review?.result==='notice')return 'notice';
 if(j.review?.result==='uncertain')return 'uncertain';
 return 'unknown';
}
export function noticeText(j,lang='zh'){
 const r=j.review;
 if(!r)return '';
 const en=lang==='en';
 const action=({
  confirmed:['此日仍能在公告中找到相应截止依据，申请系统另查。','Deadline evidence matched the notice. Check the submission portal separately.'],
  changed:['未能再匹配原来的公告或截止依据，请重新核对。','The recorded notice or deadline could not be matched. Recheck the official source.'],
  blocked:['网站限制了自动核查，请直接查看原文。','Automated access restricted. Check the original.'],
  failed:['自动读取失败，请直接查看原文。','The automatic check failed. Visit the source.'],
  skipped:['本次未执行自动核查。','No automated check on this run.']
 })[r.signal];
 return [r.note&&(en?'Review note (Chinese) · '+r.note:r.note),action&&r.observed+' · '+action[en?1:0]].filter(Boolean).join(' ');
}
export async function readSupplement(baseline){
 const read=async name=>{
  const c=new AbortController(),timer=setTimeout(()=>c.abort(),8000);
  try{
   const r=await fetch(new URL(name,import.meta.url),{cache:'no-cache',credentials:'omit',redirect:'error',signal:c.signal});
   if(!r.ok)throw Error('supplement_unavailable');
   return await r.json();
  }finally{clearTimeout(timer);}
 };
 const [packet,health]=await Promise.all([read('europe-reviewed.json'),read('notice-health.json').catch(()=>null)]);
 return {records:joinNotices(baseline,packet,health),packet,health};
}


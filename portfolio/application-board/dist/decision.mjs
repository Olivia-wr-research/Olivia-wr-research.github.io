import {levelOf} from './geography-filters.mjs?v=20261213guide';
import {match,terms,canonicalTerm,termLabel} from './matching.mjs?v=20261213guide2';
import {opportunityState,fundingKinds,deadlineInfo} from './opportunity.mjs?v=20261213qa';
import {noticeCriteria} from './notice-criteria.mjs';
import {noticeCategory} from './reviewed-catalogue.mjs';

export const hasProfile=p=>Boolean(terms(p.topics).length||terms(p.methods).length||p.countries?.length||
 [p.target,p.support].some(v=>v&&v!=='any')||[p.degree,p.english].some(v=>v&&v!=='unknown'));

const levels={masters:['硕士','Master’s'],phd:['博士','Doctoral'],postdoc:['博士后','Postdoc'],research:['科研岗位','Research'],faculty:['教职','Faculty']};
const degrees={master:['硕士','Master’s'],phd:['博士','Doctorate'],bachelor:['学士','Bachelor’s']};
const priorities={
 closed:['受理已结束，留意下一轮','Closed. Check the next cycle'],
 past:['所列日期已过，先查新公告','Past date. Check for a new notice'],
 not_yet_open:['尚未开放，先准备材料','Not yet open. Prepare documents'],
 conflict:['信息有冲突，先核对原公告','Resolve conflicting information first'],
 programme:['先找当期招生简章和资助轮次','Find the current intake and funding round'],
 changed:['公告或日期有变化，先复核原文','Recheck the notice or date that changed'],
 redirect:['链接发生跳转，先找原岗位','Redirect detected. Locate the original vacancy'],
 unknown:['先到官网确认仍在受理','Check whether applications are still accepted'],
 open:['近期核过受理，核对材料和提交时区','Recently checked. Review documents and the local cut-off'],
 degree:['先核对学位取得时间与同等资格','Check degree timing and equivalent qualifications'],
 today:['今天是所列截止日，立即核对时区和入口','Listed deadline today. Check the time zone and portal']
};
export function decision(job,p,today,lang='zh'){
 const en=lang==='en',say=(zh,eng)=>en?eng:zh;
 const state=opportunityState(job,today),status=noticeCategory(job,today);
 const extra=noticeCriteria(job),level=levelOf(job);
 const min=degrees[job.degree]?job.degree:extra?.level;
 const m=match(min?{...job,degree:min}:job,p,today);
 const degreeRisk=m.checks[1].state==='gap';
 const country=p.countries?.length?m.checks[3].state==='preference':null;
 const target=p.target&&p.target!=='any'?level===p.target:null;
 const kinds=fundingKinds(job);
 const funding=p.support==='paid'?kinds.includes('employment'):
  p.support==='funded'?kinds.some(k=>k!=='unspecified')||/全额资助|竞争性资助|受薪岗位/.test(job.funding||''):null;
 const topics=m.components.find(c=>c.label==='研究兴趣')?.hits||[];
 const methods=m.components.find(c=>c.label==='方法与技能')?.hits||[];
 const requested=[...new Set([...terms(p.topics),...terms(p.methods)].map(canonicalTerm))];
 const missing=requested.filter(x=>!m.overlap.includes(x));
 const list=arr=>arr.map(t=>termLabel(t,lang)).join(' · ');
 const category=priorities[status]?status:'unknown';
 const todayOnly=state.deadline.kind==='today';
 const reason=['open','unknown'].includes(category)?todayOnly?'today':degreeRisk?'degree':category:category;
 const next=say(...priorities[reason]);
 const prompt=extra?.clause?(en?job.requirementsEn||extra.clause:extra.clause):'';
 const flag=degreeRisk?say('学历层级需复核','Check degree level'):prompt?say('有附加条件或偏好','Specific criteria listed'):'';
 const risk=degreeRisk||Boolean(prompt)||['changed','redirect','conflict'].includes(status);
 const preference=[target===null?'':(target?say('目标一致','Target matches'):say('其他类型','Other track'))+' · '+say(...levels[level]),
  country===null?'':country?say('地区符合偏好','Preferred location'):say('其他地区','Other location'),
  funding===null?'':funding?(p.support==='paid'?say('有受薪记录','Paid role mentioned'):say('有资助线索','Funding mentioned')):
  p.support==='paid'?say('受薪情况待查','Check paid status'):say('经费待查','Check funding')].filter(Boolean).join(' / ');
 const degree=min?say(...degrees[min])+' · '+(degreeRisk?say('比档案学历高，需核对例外','Above your stated degree. Verify exceptions'):
  say('核对专业、同等资格及取得时间','Verify subject, equivalence and timing')):
  say('未提取单一学位门槛，请读完整要求','No single threshold recorded. Read full requirements');
 const dateChecks=[['fundingDeadline','资助','Funding'],['referenceDeadline','推荐信','Reference'],['priorityDeadline','优先轮','Priority round']]
 .flatMap(([key,zh,eng])=>{
  const date=job[key],delta=deadlineInfo(date,today).days;
  if(delta==null||state.conflict)return [];
  return [say(zh,eng)+' · '+date+(delta<0?say(' 已过',' passed'):delta===0?say(' 今天',' today'):'')];
 }).join(' / ');
 const details=[
  [say('方向交集','Shared topics'),list(topics)||say('暂无共同主题','No shared topic tags')],
  [say('方法交集','Shared methods'),list(methods)||say('暂无共同方法','No shared method tags')],
  [say('标签未体现','Absent from tags'),missing.length?list(missing)+say('。可能是资料不全。','. Listing tags may be incomplete.'):''],
  [say('个人偏好','Preferences'),preference],
  [say('公告所列学位','Degree mentioned'),degree],
  [say('重点核对','Check closely'),prompt],
  [say('语言准备','Language preparation'),p.english==='no'?say('预留语言备考时间，查分数、豁免和教学语言。','Allow time for language tests and verify exemptions.'):
    p.english==='yes'?say('已自评英语可用，仍需核对证明和其他语种要求。','Verify accepted certificates and any additional languages.'):''],
  [say('其他截止日','Other cut-offs'),dateChecks]
 ].filter(([,v])=>v);
 // Preferences change order only. An unknown stays visible and does not constitute a rejection.
 return {m,topics,methods,preference,risk,degreeRisk,flag,next,prompt,details,target,funding,country,degree,dateChecks,
  sortKey:[Number(target),topics.length,-Number(degreeRisk),Number(funding)+Number(country),methods.length,
   Number(state.eligibleForOpenRecommendation),-Number(['conflict','changed','redirect','closed','past'].includes(status))]};
}
export function byPreferences(a,b){
 for(let i=0;i<a.decision.sortKey.length;i++){
  const delta=b.decision.sortKey[i]-a.decision.sortKey[i];
  if(delta)return delta;
 }
 return a.deadline.localeCompare(b.deadline);
}

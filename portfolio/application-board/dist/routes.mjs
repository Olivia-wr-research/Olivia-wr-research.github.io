import {fields,classify,fieldCounts,fieldName,fieldQuery,mixFields} from './geography-fields.mjs?v=20261214fields';
import {attachPeriods,periodRows,lookupPeriods} from './research-periods.mjs?v=20261213period2';
import {readingType,attachReadings,displayedTopics,readingLabel,readingIdentity,researchIndex,indexPapers,queryTerms,hasWords,readingFor,relatedReadings,articleSearch} from './research-reading.mjs?v=20261214fields';
import {sourceWorld,worldRank,worldLabel,acceptsRanks,extendWorld,sourceQS,comparableRank,rankLabel,fold,scholarHits,scholarQuery,scholarProfile,relatedToSchool,extendScholars} from './scholars.mjs?v=20261214fields';
import {termLabel} from './matching.mjs?v=20261213guide2';
import {hasProfile} from './decision.mjs?v=20261213guide2';
import {fitEntry} from './fit-entry.mjs?v=20261213qa';
import {calendarDate} from './calendar-date.mjs?v=product-ready-20261106';
import {routeURL,parseRoute,REPORT_VERSION} from './research-core.mjs';
import {applicationTimingLabel,applicationEntryLabel,programmeRounds,publicOpportunityLabel as opportunityStatusLabel,effectiveDeadline,hasCriticalConflict} from './opportunity.mjs?v=20261229cn';
import {field,language,t,localizedResearch} from './i18n.mjs?v=product-ready-20261106';
import {chineseRole,chineseSchool,chineseText,cleanDisplay} from './chinese-display.mjs';
import {profileStats} from './mentor-core.mjs';
import {pilotOpportunityEvidence,pilotApplicationLinks} from './research-opportunity-evidence.mjs';
import {noticeText} from './reviewed-catalogue.mjs';
import {availability,verifiedOn} from './atlas.mjs?v=20261229cn';
let app,host,listState=null,serial=0,dataPromise,researchPromise;
function linkedResearch(){
 if(!researchPromise)researchPromise=fetch('research-pilot.json').then(response=>{
  if(!response.ok)throw Error('research_unavailable');
  return response.json();
 }).then(d=>{
  if(!Array.isArray(d.departments)||!Array.isArray(d.groups))throw Error('invalid_research');
  return d;
 }).catch(e=>{researchPromise=null;throw e;});
 return researchPromise;
}

const E=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=t(text);if(cls)n.className=cls;return n;};
const text=(zh,en)=>language==='en'?en:zh;
const researchDiscipline=value=>language==='en'?({
 '人文地理':'Human geography','修辞学':'Rhetoric','地球系统科学':'Earth system science',
 '地理学':'Geography','环境地理':'Environmental geography','社会学':'Sociology',
 '自然地理':'Physical geography','自然地理与环境科学':'Physical geography and environmental science',
 '地理信息科学':'Geographical information science'
})[value]||value:chineseText(value);
function link(label,url,internal=false){const a=E('a',label);if(internal){a.href=url;a.dataset.route='true';}else{try{if(new URL(url).protocol!=='https:')return E('span',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';}catch{return E('span',label);}}return a;}
const local=(label,view,id,from)=>link(label,routeURL(view,id,from),true);
const section=(title,...children)=>{const s=E('section');s.append(E('h2',title),...children);return s;};
function publicCaution(value){
 return String(value||'').replaceAll('The job-bound official form was available and explicitly invited applications at review. No personal information, terms acceptance or application was submitted; final submission receipts were not tested.','').replaceAll('核对时，岗位对应官方申请表可用并明确邀请申请；未填写个人信息、未接受条款、未提交申请，最终提交回执未测试。','').replaceAll('已复核官方公开公告；未重复进入已知登录入口，申请系统当前受理状态仍未确认。','').replaceAll('官方公告与公开说明已复核；申请受理仍未确认，未重复尝试已知登录入口。','').replaceAll('公开入口需要登录；未登录、未重复尝试，保留旧事实，当前受理状态未知。','申请需登录官方系统。').replaceAll('已核对同一职位的实际申请路线，当前先要求注册／登录；本次未登录或注册，账户内受理状态仍未知。','申请需先注册或登录官方系统。').replaceAll('公告内容已核验；申请需登录，登录后受理状态未核实。未来截止日期不等于门户当前受理。未投递申请。','申请需登录官方系统。').trim();
}
function facts(items){const dl=E('dl');for(const [k,v] of items.filter(([,v])=>(v===0||v)&& !['未核实；不提供猜测金额','未公布或尚未核验','未核实／未公布','Not confirmed','Not published or not yet verified'].includes(String(v))))dl.append(E('dt',k),E('dd',Array.isArray(v)?v.join(' → '):v??text('未核实／未公布','Unverified / not stated')));return dl;}
function feedback(object,fieldName='',version=''){return link(text('纠错或补充','Suggest a correction'),'feedback.html?object='+encodeURIComponent([object,fieldName&&'field='+fieldName,version&&'version='+version].filter(Boolean).join('|')),true);}
function controlsSnapshot(){return [...document.querySelectorAll('body>main input[id]:not([type=file]),body>main select[id]')].filter(n=>!n.closest('dialog')).map(n=>({id:n.id,value:n.value,checked:n.checked}));}
function capture(){listState={controls:controlsSnapshot(),extra:app.captureExtra(),scroll:scrollY};try{sessionStorage.setItem('terrafar-list-state',JSON.stringify(listState));}catch{}history.replaceState({...history.state,listState},'',location.href);}
function restore(){const s=history.state?.listState||listState;if(!s||!Array.isArray(s.controls))return;app.restoreExtra(s.extra);for(const c of s.controls||[]){const n=document.getElementById(c?.id);if(n&&n.matches('body>main input:not([type=file]),body>main select')){if(n.tagName==='SELECT'&&![...n.options].some(o=>o.value===c.value))continue;
 if(c.id==='geo-time'&&c.value==='open'&&!s.extra?.savedOnly&&(s.extra?.geo?.automaticTime||s.extra?.day!==calendarDate()))continue;
 n.value=c.value;if(n.type==='checkbox')n.checked=c.checked;}}app.render();requestAnimationFrame(()=>scrollTo(0,s.scroll||0));}
export function navigate(view,id='',from=''){if(!app)return;if(parseRoute(location.search).view==='list')capture();const prior=parseRoute(location.search);if(!from)from=prior.view==='opportunity'?prior.id:prior.from;history.pushState({terrafar:true},'',routeURL(view,id,from));draw();}
// Pages and the local launcher both serve these public files; neither provides /api.
export async function loadRouteData(fetcher=fetch){
 const read=async(file,message)=>{const response=await fetcher(file);if(!response.ok)throw Error(message);return response.json();};
 const [mentors,research]=await Promise.all([
  read('mentor-pilot.json','研究者数据无法加载'),
  read('research-pilot.json','样板内容无法加载')
 ]);
 if(!Array.isArray(mentors.mentors)||!['departments','groups','researchers'].every(key=>Array.isArray(research[key])))throw Error('详情关联数据格式无效');
 return {people:mentors.mentors,...research};
}
async function data(){
 if(!dataPromise)dataPromise=Promise.all([
  loadRouteData(),import('./role-directory.mjs?v=20261213').catch(()=>null),
  ...['geography-scholars.json?v=20261213world','world-scholars.json?v=20261213read','research-readings.json?v=20261213read','research-periods.json?v=20261213period'].map(file=>
   fetch(file,{signal:AbortSignal.timeout?.(12000)}).then(r=>r.ok?r.json():null).catch(()=>null))
 ]).then(([base,roles,packet,world,readings,periods])=>{
  let people=roles?roles.extendPeople(base.people):base.people;
  let schoolsMissing=false,worldMissing=false;
  try{people=extendScholars(people,packet);}catch{schoolsMissing=true;}
  try{people=extendWorld(people,world);}catch{worldMissing=true;}
  let readingsMissing=false;
  try{people=attachReadings(people,readings);}catch{readingsMissing=true;}
  let periodsMissing=false;
  try{people=attachPeriods(people,periods);}catch{periodsMissing=true;}
  return {...base,people,periodsMissing,readingsMissing,roleSupplementMissing:!roles,schoolsMissing,worldMissing};
 }).catch(e=>{dataPromise=null;throw e;});
 return dataPromise;
}

function evidence(items=[]){if(!Array.isArray(items))items=[];const box=E('div');for(const e of items.filter(e=>!['current_open_status','application_portal_status','application_actionability'].includes(e.field))){const row=E('div',null,'evidence-item');row.append(link((e.label&&e.label!==e.field&&!/^(deadlineNote(?:En)?|salary(?:En)?|funding(?:En)?|requirements(?:En)?)$/.test(e.label)?e.label:'')||e.title||text(({salary:'薪酬',salaryEn:'薪酬',funding:'资助',fundingEn:'资助',deadlineNote:'截止安排',deadlineNoteEn:'截止安排',deadline:'截止日期',application_route:'申请方式',requirements:'申请条件',classification:'岗位类型'})[e.field]||'官方依据',({salary:'Compensation',salaryEn:'Compensation',funding:'Funding',fundingEn:'Funding',deadlineNote:'Application dates',deadlineNoteEn:'Application dates',deadline:'Deadline',application_route:'How to apply',requirements:'Requirements',classification:'Role type'})[e.field]||'Official source'),e.url),E('small',`${e.observedAt?' · ':''}${e.observedAt||''}${e.applicableTime?' · '+e.applicableTime:''}`));if(e.value)row.append(E('p',Array.isArray(e.value)?e.value.join(' · '):e.value));if(e.quote||e.excerpt)row.append(E('blockquote',e.quote||e.excerpt));if(e.context)row.append(E('p',e.context));box.append(row);}if(!items.length)box.append(E('p','暂无逐字段摘录，不能将整页链接当作所有字段的证据。'));return box;}
function related(label,description,view,id,from){const c=E('article',null,'related-card');const h=E('h3');h.append(local(label,view,id,from));c.append(h,E('p',description));return c;}
function follow(id){const b=E('button');const read=()=>{const x=JSON.parse(localStorage.getItem('np-mentors')||'[]');if(!Array.isArray(x))throw Error();return x;};const update=()=>{try{b.textContent=read().includes(id)?t('已关注 · 取消关注'):t('关注研究者');b.setAttribute('aria-pressed',String(read().includes(id)));}catch{b.textContent=t('本地收藏无法读取');b.disabled=true;}};b.onclick=()=>{try{const v=read();localStorage.setItem('np-mentors',JSON.stringify(v.includes(id)?v.filter(x=>x!==id):[...v,id]));update();}catch{b.textContent=t('保存失败，请检查浏览器存储');}};update();return b;}
function papers(works=[]){const box=E('div');for(const w of works){const c=E('article',null,'related-card');c.append(link(w.title,w.url||w.doi),E('small',`${w.year} · ${w.type==='journal_article'?text('期刊论文','Journal article'):w.type||text('论文','Publication')}${w.authors?.length?' · '+w.authors.join(', '):''}`));if(w.summary)c.append(E('p',w.summary));if(w.topics?.length)c.append(E('p',text('主题：','Topics: ')+w.topics.join(' · ')));if(w.sourceUrl)c.append(link('官方书目依据 ↗',w.sourceUrl));c.append(feedback('work:'+w.id));box.append(c);}return box;}
function report(g){const r=g.report||{},s=section('毕业去向与读博产出');s.append(E('p','不足以公开统计','notice'),facts([['报告版本',r.version||REPORT_VERSION],['参考名单范围',r.cohortScope||'尚未形成完整、逐人核对的博士毕业生参考名单'],['观察窗口','博士学位授予年份后的第 3 / 5 个自然年；只统计已经结束的目标年度'],['缺失与排除',r.gaps||'缺少毕业时间、当年第 3 / 5 年职业证据或完整入学期间；当前职业不能替代历史观察'],['产出口径','已核对作者身份和入学—毕业期间的期刊研究文章／综述；已确认预印本与正式版只算一次'],['隐私保护','N≥5，公开非零单元格≥3；任一单元格不足则整表抑制，不提供地区筛选，前端不接收隐藏人数'],['解释边界','研究成果不代表导师培养效果，不计算录取概率或导师排名']]),feedback('report:'+g.id,'',r.version||REPORT_VERSION));return s;}
function opportunity(record,d,from){const j={...record,deadline:effectiveDeadline(record)||'',applicationUrl:record.applicationUrl||(!record.localImport&&pilotApplicationLinks[record.id])};for(const key of ['title','institution','summary','requirements','funding','salary','applicationProcess','deadlineNote'])j[key]=field(record,key);if(language==='en')for(const key of ['summary','requirements','language','materials','applicationProcess','applicationSteps','duration','statusLabel','funding','salary','caution','deadlineNote','supervisor','livingCosts'])j[key]=field(record,key);if(hasCriticalConflict(record)){j.deadlineConflict=true;j.deadlineNote=text('日期或关键条件有冲突，请核对原公告。','Dates or key details conflict. Check the source. ')+(field(record,'deadlineNote')||'');}host.append(E('h1',field(j,'title')),E('p',[field(j,'institution'),text(chineseText(j.department),j.department),text(chineseText(field(j,'city')),field(j,'city')),field(j,'country')].filter(Boolean).join(' · ')));
 const roundId=!record.localImport&&programmeRounds[j.id];if(roundId&&app.getJobs().some(x=>x.id===roundId)){host.append(section('当前申请轮次',E('p','本页是常设项目介绍；当期受理状态与截止时间请查看关联轮次。'),local('查看当前申请轮次 →','opportunity',roundId)));}
 const status=E('div',null,'detail-status');
 status.append(availability(record,calendarDate()),E('span',applicationTimingLabel(record,language)));
 const latest=verifiedOn(record);
 if(latest)status.append(E('span',text('在招复核 ','Availability verified ')+latest));
 if(record.localImport)status.append(E('span',text('本地导入 · 未经本站核验','Local import · not independently verified')));
 else if(record.checkedAt)status.append(E('span',text('资料核对 ','Listing checked ')+record.checkedAt));
 host.append(status);
 const actions=E('div',null,'route-actions'),save=E('button',app.isSaved(j)?'已收藏到申请清单':'收藏到申请清单');save.setAttribute('aria-pressed',String(app.isSaved(record)));
 save.onclick=()=>{app.save(record);save.textContent=t(app.isSaved(record)?'已收藏到申请清单':'收藏到申请清单');save.setAttribute('aria-pressed',String(app.isSaved(record)));};const original=link(j.localImport?text('导入来源 ↗','Imported source ↗'):'官方原帖 ↗',j.url);original.className='action-link';actions.append(original);if(j.applicationUrl&&j.applicationUrl!==j.url){const apply=link('申请入口 ↗',j.applicationUrl);apply.className='action-link primary';actions.append(apply);}actions.append(save,fitEntry(j,language));
 if(!record.localImport)actions.append(feedback('opportunity:'+j.id));
 host.append(actions);
 const guide=app.reviewJob(record);
 const preferences=hasProfile(app.getProfile());
 const advice=section(text('申请判断','Application review'),E('p',guide.next,'notice'));
 const items=preferences?guide.details:guide.details.filter(([label])=>![text('方向交集','Shared topics'),text('方法交集','Shared methods')].includes(label));
 if(items.length)advice.append(facts(items));
 const tools=E('div',null,'route-actions'),profileButton=E('button',preferences?text('编辑匹配档案','Edit interests'):text('对照我的背景','Compare with my profile'));
 profileButton.onclick=()=>app.openProfile();
 tools.append(profileButton);
 if(record.topics?.length||record.methods?.length){
  const people=local(text('按此机会查研究者 →','Find researchers by these tags →'),'researchers','',j.id);
  people.dataset.linkedTopics='true';tools.append(people);
 }
 advice.append(tools);host.append(advice);
 host.append(section('中文速览',E('p',j.summary),facts([['项目／岗位类型',({'masters-intake':'硕士当期招生','phd-intake':'博士当期招生','phd-programme':'博士学位项目','masters-programme':'硕士学位项目','phd-project':'博士研究项目',phd:'博士',postdoc:text('博士后','Postdoctoral role'),assistant:text('科研助理','Research assistant'),research:'科研工作',faculty:'教职'}[j.type]||j.type)],[text('研究任务','Research responsibilities'),field(record,'researchTasks')],[text('必备资格','Required qualifications'),j.requirements],[text('地理学关联','Geography connection'),field(record,'fit')],[text('经验与年限','Experience & time limits'),field(record,'experienceYearsText')],[text('合同性质','Contract type'),field(record,'contractNature')],['语言要求',j.europeIssue?'':j.language],['材料清单',j.materials],['申请方式',j.applicationProcess||j.applicationSteps],['期限／学制',j.duration]])));
 host.append(section('申请方式与截止安排',facts([['截止时间',applicationTimingLabel(record,language)],['截止说明',j.deadlineNote],['资助截止',j.fundingDeadline],['优先截止',j.priorityDeadline],['国际申请截止',j.deadlineInternational],['本土申请截止',j.deadlineDomestic],['资助资格结束（非申请截止）',j.fundingEligibilityEnd],['开始评审',j.reviewDate],['主轮／补录',[j.mainRoundDeadline,j.clearingDeadline].filter(Boolean).join(' ／ ')],['推荐信截止',j.referenceDeadline],['招生年度／入学',[j.intake,j.startDate].filter(Boolean).join(' · ')],['来源查看日期',j.checkedAt],['需要注意',j.europeIssue?'':publicCaution(j.caution)]])));
 host.append(section('资金与成本',facts([['资助／学费',j.funding],['工资／津贴（公告口径）',j.salary],['合同工时',j.contractHours],['资助期限',j.fundingDuration],['生活费用',j.livingCosts||'未核实；不提供猜测金额']])));
 if(record.localImport)return;
 if(record.review){
  const note=noticeText(record,language);
  const reviewSection=section(text('公告复核记录','Notice review'),facts([
   [text('公告查阅日期','Notice review date'),record.review.date],
   [text('复核记录','Review notes'),note],
   [text('受理提示','Submission status'),latest?text('近期已核对受理证据。','Recent application evidence checked.'):text('已查阅公告，系统是否接收仍需确认。','Notice reviewed. Confirm submission availability at the source.')]
  ]));
  const seen=new Set([j.url,j.applicationUrl]);
  for(const [url,caption] of [[record.review.url,text('核对依据','Notice evidence')],[j.additionalSource,text('补充来源','Additional source')],[j.ruleUrl,text('申请次数限制','Application limit')],[j.eligibilityUrl,text('资格说明','Eligibility')],[j.secondaryUrl,text('转载信息','Secondary source')],[j.fundingSource,text('资助说明','Funding')]]){
   if(url&&!seen.has(url)){seen.add(url);reviewSection.append(link(caption+' ↗',url),document.createTextNode('  '));}
  }
  if(record.review.quote&&!j.fieldEvidence?.some(e=>e.quote===record.review.quote))reviewSection.append(E('blockquote',record.review.quote));
  host.append(reviewSection);
 }
 const relatedSlot=E('p',text('正在读取关联院系…','Loading related departments…'),'notice');
 host.append(relatedSlot);
 linkedResearch().then(raw=>{
  if(!relatedSlot.isConnected)return;
  const d=localizedResearch(raw);
 const dept=d.departments.find(x=>x.opportunityIds.includes(j.id));if(dept){const rel=section('院系与研究团队',E('p','院系相关研究者，未确认参与本次招生／招聘。先看研究交集，再向官方核实名额。','notice'));rel.append(related(dept.name,dept.summary,'department',dept.id,j.id));for(const g of d.groups.filter(x=>x.departmentIds.includes(dept.id)))rel.append(related(g.name,g.summary,'group',g.id,j.id));relatedSlot.replaceWith(rel);}else relatedSlot.replaceWith(section('院系与研究团队',E('p',j.supervisor?text('公告记录的导师：','Supervisor named in the listing: ')+j.supervisor:'本条尚未建立经核验的导师／团队关联，不将院系成员自动当作招聘导师。')));
 }).catch(()=>{relatedSlot.textContent=text('关联院系暂时无法加载，仍可核对以下官方来源。','Related departments are unavailable. Official sources are listed below.');});
 const urls=[...new Set([j.url,j.applicationUrl,j.requirementsUrl,...j.sourceReview?.sources||[]].filter(Boolean))];host.append(section('官方原文与证据',E('p',text('官方来源及必要原文摘录。','Official sources and selected excerpts.')),...urls.map(u=>link(u,u)),evidence([...(pilotOpportunityEvidence[j.id]||[]),...(j.fieldEvidence||j.evidence||[])])));
}
const institutionLabel=p=>text(p.institutionZh||chineseSchool(p.institution)||chineseSchool(p.institutionEn),p.institutionEn||p.institution)||'';
const unitLabel=p=>text(p.unitZh,p.unitEn)||'';
const officialTitle=p=>p.position||p.role||'';
const roleLabels={
 emeritus:['荣休或退休','Emeritus or retired'],visitor:['荣誉、访问或兼任','Honorary, visiting or affiliated'],
 doctoral:['博士阶段','Doctoral researchers'],postdoc:['博士后','Postdoctoral researchers'],
 professor:['教授系列','Professorial roles'],teacher:['讲师与教学岗位','Lecturing and teaching'],
 research:['研究岗位','Research staff'],other:['其他列名职务','Other listed roles'],
 uncertain:['职务待核实','Unconfirmed title']
};
function roleGroup(person){
 const title=officialTitle(person);
 if(!title||/differs by section/i.test(title))return 'uncertain';
 if(/emerit|retired|荣休|退休/i.test(title))return 'emeritus';
 if(/honorar|visit|adjunct|guest|affiliate|courtesy|荣誉|访问|兼任|客座/i.test(title))return 'visitor';
 if(/post[- ]?doc|博士后/i.test(title))return 'postdoc';
 if(/ph\.?d\.? (student|candidate|researcher)|doctoral (student|candidate|researcher)/i.test(title))return 'doctoral';
 if(/professor|professeur|教授|catedrático|profesor|professur/i.test(title))return 'professor';
 if(/讲师|lecturer|teaching|tutor|reader\b|instructor/i.test(title))return 'teacher';
 if(/研究|research|fellow|investigator/i.test(title))return 'research';
 return 'other';
}
function roleCaption(person){
 const raw=officialTitle(person),group=roleGroup(person);
 const category=text(...roleLabels[group]);
 if(group==='uncertain')return category;
 if(language==='en')return raw;
 if(person.positionZh)return person.positionZh;
 // Do not turn an emeritus listing or a visiting role into a regular professorship.
 if(['emeritus','visitor'].includes(group))return category;
 if(/^senior researcher$/i.test(raw))return '高级研究员';
 if(/^researcher$/i.test(raw))return '研究人员';
 if(/^faculty$/i.test(raw))return '教研人员';
 if(/^faculty \/ research staff$/i.test(raw))return '教学或研究人员';
 if(/research assistant professor/i.test(raw))return '研究助理教授';
 if(/research assistant\b/i.test(raw))return '研究助理';
 if(/senior research associate/i.test(raw))return '高级研究人员';
 if(/research associate/i.test(raw))return '研究人员';
 if(/acting associate professor/i.test(raw))return '代理副教授';
 if(/titular associate professor/i.test(raw))return '名衔副教授';
 if(/associate professor/i.test(raw))return '副教授';
 if(/assistant professor/i.test(raw))return '助理教授';
 if(/distinguished professor/i.test(raw))return '特聘教授';
 if(/associate lecturer/i.test(raw))return '教学岗位（Associate Lecturer）';
 if(/senior lecturer/i.test(raw))return '高级讲师';
 if(/lecturer/i.test(raw))return '讲师';
 if(/reader\b/i.test(raw))return '高级教研岗位（Reader）';
 if(/teaching associate/i.test(raw))return '教学人员';
 return chineseRole(raw)||(person.fromDirectory?raw:category);
}
function roleEvidence(person){
 return person.roleSource||person.evidence?.find(item=>/任职依据|职务依据/.test(item.label||''))?.url||person.officialUrl;
}
const researchTopics=person=>displayedTopics(person,language);
const tagsLine=(tags,cls='reading-tags')=>{
 const line=E('div',null,cls);
 for(const tag of tags)line.append(E('span',tag));
 return line;
};
function credential(p){
 if(p.period?.background)return text(...p.period.background);
 const degree=(p.education||[]).find(x=>x.level==='博士'&&x.institution);
 if(!degree)return '';
 return [text(chineseSchool(degree.institution)||degree.institution,degree.institution),
  text('博士','PhD'),degree.year||degree.award_or_end_year].filter(Boolean).join(' · ');
}
function keyTopics(p){
 const main=researchTopics(p);
 const more=main.length>=3?[]:p.period?.recent?.length?p.period.recent:p.period?.earlier||[];
 const fallback=(p.readings||[]).flatMap(w=>w.tags.map(k=>readingLabel(k,language)));
 return [...new Set([...main,...more,...(!main.length&&!more.length?fallback:[])])].slice(0,5);
}
const sessionStats=new Map();
function periodView(p,detail=false){
 const block=E('div',null,'period-block');
 const r=p.period||sessionStats.get(p.id);
 if(!r){
  block.append(E('small',text('近三年、五年发文量和主题待核实','3- and 5-year records unavailable'),'period-gap'));
  if(detail){
   const run=E('button',text('查询 OpenAlex 发文记录','Check OpenAlex'),'period-lookup');
   const status=E('small',text('仅使用公开姓名或作者标识。数据库归属需要复核。','Only the public name or author ID is sent. Verify the database attribution.'));
   status.setAttribute('role','status');
   run.onclick=async()=>{
    run.disabled=true;status.textContent=text('正在核对作者及发文年份…','Checking author and years…');
    try{
     const result=await lookupPeriods(p);sessionStats.set(p.id,result);
     block.replaceChildren(periodView(p,true));
    }catch(err){
     status.textContent=err.message==='limit'?text('OpenAlex 当前查询额度已用完，请稍后再试。','OpenAlex rate limit reached. Please try later.'):
      err.message==='identity'?text('姓名和机构不足以唯一确认作者，未采用数据。','No unique author match.'):
      err.message==='empty'?text('未检索到符合条件的记录，无法确认发文量。','No qualifying records. Count unconfirmed.'):
      text('未取得完整数据，请稍后重试或查阅校方记录。','Incomplete result. Retry later or see the university profile.');
     run.disabled=false;
    }
   };
   block.append(run,status);
  }
  return block;
 }
 const more=E('div',null,'period-table');
 for(const {size,start,end,count,tags} of periodRows(r)){
  const row=E('div',null,'period-row');
  const label=E('span',text(size===3?'近三年':'近五年',size+' years'));
  label.append(E('small',start+'–'+end));
  row.append(label,E('strong',count?count+text(' 篇',' papers'):'—'),
   E('span',tags.join(' · ')||(count?text('主题待核实','Unclassified'):text('清单未列出','Not listed'))));
  more.append(row);
 }
 const scope=r.scope==='lead'?text('仅第一或通讯作者','First or corresponding author only'):
  r.scope==='international'?text('自列国际同行评议期刊','Self-listed international refereed articles'):
  r.scope==='journalItems'?text('自列期刊文章，含评论','Self-listed journal items incl. comments'):
  r.scope==='openalex'?text('OpenAlex · 姓名与机构或 ORCID 匹配，待复核','OpenAlex · provisional author match'):
  text('校方所列期刊文章','University-listed journal items');
 const evidence=E('div',null,'period-source');
 evidence.append(link(scope+' ↗',r.source));
 block.append(more,evidence);
 if(detail){
  const years=E('div',null,'period-years');
  r.annual.forEach((num,i)=>{
   const y=E('span',String(2022+i));y.append(E('strong',String(num||'—')));years.append(y);
  });
  block.append(years,E('small',r.checked+' · '+(r.scope==='openalex'?
    text('按 OpenAlex 期刊论文与综述去重统计，主题按各期主主题频次排序。作者匹配可能有误。','OpenAlex articles and reviews by primary topic. Verify the author match.'):
    text('按清单中的年份和题名去重，主题据各期题名概括。清单可能不全，横线表示未见记录。','Dated items deduplicated by title. Chinese topic summaries reflect each period. A dash indicates missing records.'))));
 }
 return block;
}
function readingSection(p,preferred){
 const body=E('div',null,'paper-collection');
 for(const item of [...(p.readings||[])].sort((a,b)=>Number(b===preferred)-Number(a===preferred))){
  const box=E('article',null,'paper-detail');
  const tags=tagsLine(item.tags.map(k=>readingLabel(k,language)));
  const heading=E('h2',text(item.question,item.title));
  box.append(E('div',readingType(item,language)+'  ·  '+item.year,'reading-kicker'),heading,tags);
  if(language==='en')box.append(E('small','Reading notes in Chinese'));
  for(const [key,label] of [['approach',text('怎么研究','Approach')],['finding',text('研究发现','Findings')]]){
   const para=E('p');para.append(E('strong',label),E('span',item[key]));box.append(para);
  }
  const cite=E('div',null,'reading-citation');
  const original=link(item.title+' ↗',item.url);
  if(language==='en')original.textContent='Open publication ↗';
  cite.append(original);
  if(item.url!==item.source)cite.append(link(text('核对研究来源 ↗','Check source ↗'),item.source));
  box.append(cite);body.append(box);
 }
 return body;
}
let directoryFilters=null;
function researcherDirectory(d,from){
 const filters=E('div',null,'researcher-filters'),results=E('div',null,'researcher-results');
 const summary=E('p',null,'researcher-count'),more=E('button',text('查看更多研究者','Show more researchers'),'researcher-more');
 const reference=from&&app.getJobs().find(j=>j.id===from);
 const mine=scholarProfile(app.getProfile());
 const theirs=scholarQuery([...(reference?.topics||[]),...(reference?.methods||[])].join(','));
 const query=new URLSearchParams(location.search);
 const last=directoryFilters?.language===language&&directoryFilters.from===from?directoryFilters:null;
 // Old bookmarks become initial filter selections. From here on, filters
 // and previews stay in this directory and never create a new history entry.
 const oldScope=query.get('scope'),oldFocus=query.get('focus');
 if(oldScope||oldFocus){
  const url=new URL(location.href);
  url.searchParams.delete('scope');url.searchParams.delete('focus');
  history.replaceState(history.state,'',url);
 }
 let mode=oldFocus==='signals'?'all':oldFocus||last?.mode||(theirs.length?'opportunity':'all');
 let signals=oldFocus?oldFocus==='signals':last?.signals||false;
 let visible=last?.visible||36;
 const country=p=>field(p,'country')||'',school=institutionLabel;
 const reviewed=text('本轮更新的院系与职务','Recent affiliation updates');
 const notes=text('包含兼任或职务核对说明','Roles with additional notes');
 const roles=p=>[text(...roleLabels[roleGroup(p)]),...(p.roleDate?[reviewed]:[]),...(p.positionConflict?[notes]:[])];
 const meta=d.people.map(p=>{
  const index=[...researchIndex(p),...[...p.period?.recent||[],...p.period?.earlier||[]].map(fold)],areas=classify(p),works=indexPapers(p);
  return {p,areas,rank:comparableRank(p),world:worldRank(p),values:[[country(p)],[school(p)],roles(p)],
   who:readingIdentity(p),directory:fold([readingIdentity(p),officialTitle(p),roleCaption(p),school(p),unitLabel(p),p.unitEn].join(' ')),
   works,what:index.join(' '),mine:scholarHits(index,mine),opportunity:scholarHits(index,theirs)};
 });
 const selectBox=(label,options,value='')=>{
  const container=E('label',label),select=E('select');
  for(const [key,caption] of options){const o=E('option',caption);o.value=key;select.append(o);}
  select.value=value;if(select.selectedIndex<0)select.selectedIndex=0;
  container.append(select);filters.append(container);return select;
 };
 const search=(label,placeholder,value)=>{
  const box=E('label',label),input=E('input');input.type='search';input.placeholder=placeholder;input.value=value||'';
  box.append(input);filters.append(box);return input;
 };
 const nameSearch=search(text('姓名、学校或职务','Name, university or title'),text('输入校名、院系或姓名','University, department or name'),last?.name);
 nameSearch.className='researcher-name-search';
 const topicSearch=E('input');
 topicSearch.type='search';topicSearch.value=last?.topic||'';
 topicSearch.setAttribute('aria-label',text('搜索研究内容、学者或学校','Search research, people or universities'));
 topicSearch.placeholder=text('搜索学科、关键词、研究者或学校','Search fields, topics, researchers or universities');
 const options=[text('国家或地区','Country or region'),text('学校','University'),text('职务类别','Appointment type')];
 const selects=options.map((label,i)=>{
  const sorted=[...new Set(meta.flatMap(r=>r.values[i]).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
  return selectBox(label,[['',text('全部','All')],...sorted.map(key=>[key,key])],last?.selects[i]);
 });
 const limit=n=>text('前 '+n,'Top '+n);
 const all=[['all',text('不限','Any')]];
 const world=selectBox(text('QS 综合排名 · 2027','QS overall · 2027'),[...all,...[50,100,200].map(n=>[String(n),limit(n)])],last?.world);
 const geo=selectBox(text('QS 地理学 · 2026','QS geography · 2026'),[...all,...[10,50,100].map(n=>[String(n),limit(n)]),['band','51–100']],oldScope||last?.geo);
 // Keep related ranking choices together both visually and in tab order.
 filters.insertBefore(world.parentElement,selects[2].parentElement);
 filters.insertBefore(geo.parentElement,selects[2].parentElement);
 const heading=E('div',null,'scholar-summary');
 const schoolCount=arr=>new Set(arr.map(row=>school(row.p))).size;
 const subjectCount=schoolCount(meta.filter(row=>Number.isFinite(row.rank)));
 const worldCount=schoolCount(meta.filter(row=>Number.isFinite(row.world)));
 const tallies=E('strong',text(schoolCount(meta)+' 所学校 · '+d.people.length+' 条任职档案',schoolCount(meta)+' universities · '+d.people.length+' profiles'));
 heading.append(tallies,
  link(text('QS 综合 2027 · '+worldCount+' 所 ↗','QS overall 2027 · '+worldCount+' universities ↗'),sourceWorld),
  link(text('QS 地理 2026 · '+subjectCount+' 所 ↗','QS geography 2026 · '+subjectCount+' universities ↗'),sourceQS));
 const controls=E('div',null,'decision-filters scholar-modes');
 const advanced=E('div',null,'reading-filters');
 const expand=E('button',null,'advanced-button'),panel=E('div',null,'advanced-fields');
 panel.id='research-filters';
 expand.setAttribute('aria-controls',panel.id);
 function showFilters(open){
  panel.hidden=!open;expand.setAttribute('aria-expanded',String(open));
 }
 showFilters(Boolean(oldScope||last?.expanded));
 expand.onclick=()=>{showFilters(panel.hidden);save();};
 const rankText=p=>[
  worldLabel(p)?text('综合 ','Overall ')+worldLabel(p):'',
  Number.isFinite(comparableRank(p))?text('地理 ','Geography ')+rankLabel(p):''
 ].filter(Boolean);
 function refreshSchools(){
  const chosen=selects[1].value;
  const matches=meta.filter(r=>acceptsRanks(r.p,world.value,geo.value)&&(!selects[0].value||r.values[0].includes(selects[0].value)));
  const unique=new Map(matches.map(r=>[school(r.p),r]));
  const entries=[...unique.entries()].sort(([a,ra],[b,rb])=>
   (world.value!=='all'?ra.world-rb.world:geo.value!=='all'?ra.rank-rb.rank:0)||a.localeCompare(b,language==='en'?'en':'zh'));
  const first=E('option',text('全部学校','All universities')+' · '+entries.length);first.value='';
  selects[1].replaceChildren(first);
  for(const [name,row] of entries){
   const option=E('option',[name,...rankText(row.p)].join(' · '));
   option.value=name;selects[1].append(option);
  }
  if(unique.has(chosen))selects[1].value=chosen;
 }
 refreshSchools();
 let selectedField=fields.find(f=>f.id===last?.field);
 let branch=selectedField?.branches.find(b=>b.id===last?.branch);
 const fieldLabel=f=>fieldName(f,language);
 const chooser=E('div',null,'geo-chooser'),subfields=E('div',null,'geo-branches');
 for(const [box,label] of [[chooser,text('按地理学科浏览','Browse geography fields')],[subfields,text('细分方向','Subfields')]]){
  box.setAttribute('role','group');box.setAttribute('aria-label',label);
 }
 const any={id:'all',zh:'全部学科',en:'All fields'};
 function choice(box,f,onPick){
  const b=E('button'),count=E('span');
  b.dataset.field=f.id;b.append(E('span',fieldLabel(f)),count);
  b.onclick=()=>{onPick();visible=36;draw();};
  box.append(b);
 }
 function buildBranches(){
  subfields.replaceChildren();subfields.hidden=!selectedField;
  if(!selectedField)return;
  choice(subfields,{id:'all',zh:'全部方向',en:'All subfields'},()=>{branch=null;});
  for(const b of selectedField.branches)choice(subfields,b,()=>{branch=branch===b?null:b;});
 }
 for(const f of [any,...fields])choice(chooser,f,()=>{
  selectedField=f===any?null:f;branch=null;buildBranches();
 });
 buildBranches();
 function updateChooser(rows){
  const totals=fieldCounts(rows);
  for(const btn of chooser.children){
   btn.setAttribute('aria-pressed',String(btn.dataset.field===(selectedField?.id||'all')));
   btn.lastElementChild.textContent=String(totals.get(btn.dataset.field)||0);
  }
  for(const btn of subfields.children){
   btn.setAttribute('aria-pressed',String(btn.dataset.field===(branch?.id||'all')));
   btn.lastElementChild.textContent=String(totals.get(btn.dataset.field==='all'?selectedField.id:btn.dataset.field)||0);
  }
 }
 const guide=E('div',null,'geo-guide');
 guide.append(E('strong',text('按学科浏览','Browse by field')),
  E('span',text('按研究关键词归类，同一人可跨多个方向。','Profiles can appear in several fields based on their research topics.')));
 const action=E('div',null,'reading-search');
 const edit=E('button',text('编辑匹配档案','Edit interests'));edit.onclick=()=>app.openProfile();
 const clear=E('button',text('清空筛选','Clear filters'),'reading-clear');
 action.append(topicSearch,expand,clear);
 const note=E('small',text('可同时筛选两套排名。地理 51–100 为同一区间。','The rankings can be combined. Geography positions 51–100 share a single band.'));
 const utilities=E('div',null,'advanced-footer');utilities.append(note,edit);
 panel.append(filters,heading,utilities);
 advanced.append(action,panel,guide,chooser,subfields);
 const buttons=new Map();
 const extraModes=E('div',null,'decision-filters extra-modes');
 const modes=[['all',text('全部研究者','All profiles')],['periods',text('有发文统计','Publication counts')],['topics',text('有研究方向','With topics')],['saved',text('我关注的','Following')],['mine',text('与我方向相交','My interests')]];
 if(reference)modes.splice(1,0,['opportunity',text('与此机会同方向','Shared listing topics')],['school',text('同校研究者','Same university')]);
 if(!modes.some(([k])=>k===mode)||mode==='mine'&&!mine.length)mode='all';
 const signalLabel=text('只看有指导意向','Supervision statements only');
 for(const [key,label] of [...modes,['signals',signalLabel]]){
  const b=E('button',label);buttons.set(key,b);
  b.onclick=()=>{
   if(key==='signals')signals=!signals;
   else if(key==='mine'&&!mine.length){save();directoryFilters.mode='mine';app.openProfile();return;}
   else mode=key;
   visible=36;draw();
  };
  (['signals','mine'].includes(key)?extraModes:controls).append(b);
 }
 panel.insertBefore(extraModes,utilities);
 if(signals||mode==='mine')showFilters(true);
 const groups=E('details',null,'profile-background');
 groups.append(E('summary',text('已收录研究团队','Research groups')));
 for(const group of d.groups)groups.append(related(group.name,group.summary,'group',group.id,from));
 function save(){
  directoryFilters={language,from,field:selectedField?.id,branch:branch?.id,expanded:!panel.hidden,world:world.value,geo:geo.value,signals,mode,visible,name:nameSearch.value,topic:topicSearch.value,selects:selects.map(s=>s.value)};
 }
 const matches=(key,q)=>!q||fold(q).split(/[\s,，、]+/).every(word=>key.includes(word));
 function draw(){
  save();results.replaceChildren();
  const q=topicSearch.value.trim();
  const queryField=fieldQuery(q);
  const words=queryField?[]:queryTerms(q);
  const active=branch||selectedField;
  const within=row=>!active||row.areas.has(active.id);
  groups.hidden=!!active||!!q||mode!=='all'||signals||world.value!=='all'||geo.value!=='all'||!!nameSearch.value||selects.some(s=>s.value);
  const restricted=Number(signals)+Number(mode==='mine')+Number(world.value!=='all')+Number(geo.value!=='all')+Number(!!nameSearch.value)+selects.filter(s=>s.value).length;
  expand.textContent=text('更多筛选','More filters')+(restricted?' · '+restricted:'')+(panel.hidden?'  ▾':'  ▴');
  clear.hidden=!restricted&&!q&&!selectedField&&mode==='all';
  for(const [key,b] of buttons)b.setAttribute('aria-pressed',String(key==='signals'?signals:key===mode));
  let followed;
  try{followed=new Set(JSON.parse(localStorage.getItem('np-mentors')||'[]'));}catch{followed=new Set();}
  const hits=row=>mode==='opportunity'?row.opportunity:mode==='mine'?row.mine:[];
  const accept={all:()=>true,mine:r=>r.mine.length,opportunity:r=>r.opportunity.length,school:r=>relatedToSchool(r.p,reference),
   topics:r=>!!r.what,periods:r=>!!r.p.period||sessionStats.has(r.p.id),saved:r=>followed.has(r.p.id),signals:r=>!!r.p.statement};
  const ranked=[];
  for(const row of meta){
   if(!acceptsRanks(row.p,world.value,geo.value)||!selects.every((sel,i)=>!sel.value||row.values[i].includes(sel.value))||!matches(row.directory,nameSearch.value))continue;
   if(queryField&&!row.areas.has(queryField))continue;
   row.paper=readingFor(row,words,hits(row));
   if(row.paper||hasWords(row.what+' | '+row.who,words))ranked.push(row);
  }
  const scoped=signals?ranked.filter(accept.signals):ranked;
  updateChooser(scoped.filter(accept[mode]));
  const filtered=scoped.filter(within);
  buttons.get('signals').textContent=signalLabel+' · '+ranked.filter(within).filter(accept[mode]).filter(accept.signals).length;
  let list=filtered.filter(accept[mode]);
  for(const [key,label] of modes)buttons.get(key).textContent=label+' · '+filtered.filter(accept[key]).length;
  // Prefer profiles with comparable windows. Never order by publication volume.
  const tier=r=>!r.what?3:r.p.period?.recent.length?0:r.p.period?1:2;
  const order=new Map();
  const depth=r=>Number(!!credential(r.p))+Number(!!r.p.period?.earlier.length);
  list.sort((a,b)=>depth(b)-depth(a)||tier(a)-tier(b));
  for(const r of list){
   const k=tier(r)+'|'+school(r.p);r.order=order.get(k)||0;order.set(k,r.order+1);
  }
  const byRank=(a,b)=>world.value!=='all'?a.world-b.world:geo.value!=='all'?a.rank-b.rank:0;
  list.sort((a,b)=>(['mine','opportunity'].includes(mode)?hits(b).length-hits(a).length:0)||
   tier(a)-tier(b)||a.order-b.order||byRank(a,b)||depth(b)-depth(a));
  if((!q||queryField)&&!branch&&!['mine','opportunity'].includes(mode)&&world.value==='all'&&geo.value==='all'){
   const focus=selectedField||fields.find(f=>f.id===queryField);
   if(focus||!queryField)list=mixFields(list,focus?focus.branches:fields);
  }
  const n=list.length,shown=Math.min(visible,n);
  const counted=list.filter(accept.periods).length;
  summary.textContent=text(schoolCount(list)+' 所学校 · '+n+' 条档案 · '+counted+' 份发文统计',
    schoolCount(list)+' universities · '+n+' profiles · '+counted+' with publication counts');
  if(active)summary.textContent=fieldLabel(active)+' · '+summary.textContent;
  if(restricted&&panel.hidden)summary.textContent+=' · '+[mode==='mine'&&text('与我方向相交','My interests'),signals&&text('有指导意向','Supervision statements'),world.value!=='all'&&text('综合前 ','Overall top ')+world.value,geo.value!=='all'&&text('地理 ','Geography ')+(geo.value==='band'?'51–100':limit(geo.value)),...selects.map(s=>s.value),nameSearch.value].filter(Boolean).join(' / ');
  if(signals)summary.textContent+=text(' 主页表态不保证仍有名额或资助。',' Statements do not guarantee places or funding.');
  if(mode==='mine'||mode==='opportunity')summary.textContent+=text(' 仅按已记录的主题与方法排序，不推断导师关系。',' Ordered by documented shared tags. Supervision is unconfirmed.');
  for(const row of list.slice(0,visible)){
   const person=row.p,paper=row.paper,card=E('article',null,'related-card reading-card person-first');
   const title=E('h3'),preview=E('button',person.name,'scholar-open');
   preview.setAttribute('aria-haspopup','dialog');
   title.append(preview);
   const byline=E('div',null,'reading-author');
   const authorInfo=E('div');authorInfo.append(title,E('span',[school(person),roleCaption(person)].filter(Boolean).join(' · ')));
   byline.append(authorInfo);card.append(byline);
   const background=credential(person)||unitLabel(person);
   if(background)card.append(E('span',background,'academic-line'));
   const subjects=keyTopics(person),shared=hits(row);
   const shownFields=fields.filter(f=>row.areas.has(f.id));
   const caption=selectedField?fieldLabel(branch||selectedField):shownFields.map(fieldLabel).join(' · ');
   if(caption)card.append(E('small',caption,'geo-caption'));
   const term=row.areas.get(queryField||active?.id);
   if(term){
    const label=readingLabel(term,language);
    if(!subjects.some(t=>fold(t)===fold(label)||fold(t)===fold(term)))subjects.unshift(label);
    subjects.length=Math.min(subjects.length,5);
   }
   if(subjects.length){
    if(!person.topics?.length)card.append(E('small',text('据所列成果归纳','From listed research'),'reading-extra'));
    card.append(tagsLine(subjects));
   }
   else card.append(E('small',text('个人研究方向待核实','Individual research topics unconfirmed'),'reading-extra'));
   card.append(periodView(person));
   if(shared.length)card.append(E('strong',text(mode==='opportunity'?'与机会相交 · ':'与我相交 · ','Shared · ')+shared.map(s=>readingLabel(s,language)).join(' / '),'scholar-hit'));
   if(person.statement&&signals)card.append(E('span',text(person.statement.zh,person.statement.en),'scholar-signal'));
   const source=E('small',null,'scholar-foot');
   const readMore=E('button',text('学者详情','Profile'),'read-paper');
   readMore.onclick=()=>preview.click();
   source.append(readMore,link(text('校方档案 ↗','University profile ↗'),person.officialUrl||roleEvidence(person)));
   const initialCount=sessionStats.size;
   const mark=follow(person.id);mark.dataset.followId=person.id;
   const updateFollow=()=>{
    if(mark.getAttribute('aria-pressed')==='true')followed.add(person.id);else followed.delete(person.id);
    if(mode==='saved')draw();else{
    const saved=buttons.get('saved');
    const count=Number(saved.textContent.split(' · ').pop());
    if(mark.getAttribute('aria-pressed'))saved.textContent=text('我关注的','Following')+' · '+(count+(mark.getAttribute('aria-pressed')==='true'?1:-1));
   }};
   mark.addEventListener('click',updateFollow);
   preview.onclick=()=>{
    const dialog=E('dialog',null,'scholar-preview'),header=E('div',null,'dialog-header');
    const close=E('button','×'),content=E('div',null,'page-route scholar-content');
    close.setAttribute('aria-label',text('关闭研究者资料','Close researcher profile'));close.onclick=()=>dialog.close();
    dialog.setAttribute('aria-label',person.name);
    header.append(E('strong',text('研究者资料','Researcher profile')),close);dialog.append(header,content);
    const trail=[];
    const back=E('button',text('← 上一位','← Previous'),'reading-back');
    header.prepend(back);
    function view(current,preferred,restore=0){
     content.replaceChildren();
     back.hidden=!trail.length;
     header.querySelector('strong').textContent=text('研究者资料','Research profile');
     dialog.setAttribute('aria-label',current.name);
     researcher(current,d,from,content,preferred,(other,article)=>{
      trail.push({current,preferred,offset:dialog.scrollTop});view(other,article);
     });
     if(dialog.open){dialog.scrollTop=restore;close.focus({preventScroll:true});}
    }
    back.onclick=()=>{const prev=trail.pop();if(prev)view(prev.current,prev.preferred,prev.offset);};
    view(person,paper);
    dialog.addEventListener('close',()=>{
     dialog.remove();
     let now;
     try{now=new Set(JSON.parse(localStorage.getItem('np-mentors')||'[]'));}catch{now=new Set();}
     if(sessionStats.size!==initialCount){draw();return;}
     if(now.size!==followed.size||[...now].some(id=>!followed.has(id))){
      if(mode==='saved')draw();
      else{
       for(const node of results.querySelectorAll('[data-follow-id]')){
        const active=now.has(node.dataset.followId);
        if(!node.disabled){node.setAttribute('aria-pressed',String(active));node.textContent=t(active?'已关注 · 取消关注':'关注研究者');}
       }
       const saved=buttons.get('saved');
       saved.textContent=text('我关注的','Following')+' · '+filtered.filter(r=>now.has(r.p.id)).length;
       followed=now;
      }
     }
     if(preview.isConnected)preview.focus({preventScroll:true});
    },{once:true});
    host.append(dialog);dialog.showModal();
   };
   source.append(mark);card.append(source);results.append(card);
  }
  if(!n)results.append(E('p',mode==='saved'?text('当前筛选中还没有关注的研究者。','No followed profiles match these filters.'):text('没有同时符合这些条件的记录。可清空筛选，或减少关键词。','No results. Clear filters or try fewer keywords.')));
  more.hidden=n<=visible;
  more.textContent=text('查看更多研究者','Show more')+'  ·  '+shown+' / '+n;
 }
 clear.onclick=()=>{
  for(const s of selects)s.value='';
  selectedField=null;branch=null;buildBranches();
  world.value=geo.value=mode='all';signals=false;topicSearch.value=nameSearch.value='';visible=36;
  refreshSchools();draw();
 };
 for(const s of [...selects,world,geo])s.onchange=()=>{
  visible=36;if(s===world||s===geo||s===selects[0])refreshSchools();draw();
 };
 for(const input of [nameSearch,topicSearch])input.oninput=()=>{visible=36;draw();};
 more.onclick=()=>{visible+=36;draw();};
 summary.setAttribute('role','status');
 const headingLine=E('div',null,'reading-head');
 headingLine.append(E('h1',text('认识研究者','Find researchers')),summary);
 host.append(headingLine,
  ...(reference?[E('p',text('关联机会 · ','From listing · ')+field(reference,'title'),'notice')]:[]),
  ...(d.roleSupplementMissing||d.schoolsMissing||d.worldMissing||d.readingsMissing||d.periodsMissing?[E('p',text('部分研究资料暂时无法加载，以下为已读取的内容。','Some research records could not be loaded.'),'notice')]:[]),
  advanced,controls,E('p',text('2026 年尚未结束。发文量只计来源清单中的期刊文章，近五年包含近三年。不同来源的收录范围不同。','2026 is incomplete. Counts reflect listed journal items. The five-year window includes the last three years. Coverage varies by source.'),'period-guide'),results,more);
 draw();
 host.append(groups);
}

function researcher(p,d,from,host,preferred=null,openRelated=null){
 const detail=d.researchers.find(x=>x.id===p.id)||{};
 host.append(E('h1',cleanDisplay(p.name)),E('p',[institutionLabel(p),unitLabel(p)||(p.department!==p.discipline?researchDiscipline(p.department):''),roleCaption(p)].filter(Boolean).join(' · '),'profile-byline'));
 const subjects=researchTopics(p),topicLine=subjects.join(' · ');
 const bio=credential(p);
 if(bio)host.append(p.period?.background?link(bio+' ↗',p.period.background[2]):E('p',bio,'academic-line'));
 const content=section(text('研究方向','Research topics'));
 const areas=classify(p);
 const relatedFields=fields.filter(f=>areas.has(f.id)).map(f=>fieldName(f,language));
 if(relatedFields.length)content.append(E('p',text('相关学科 · ','Related fields · ')+relatedFields.join(' / '),'geo-caption'));
 if(subjects.length)content.append(tagsLine(subjects));
 if(p.summary&&p.summary!==topicLine&&!p.summary.includes(' · '))content.append(E('p',text(chineseText(p.summary),p.summary)));
 if(!subjects.length&&!p.summary){
  if(p.period){
   content.append(E('p',text('根据所列期刊文章概括','Based on listed journal items')),tagsLine(keyTopics(p)));
  }else if(p.readings?.length){
   content.append(E('p',text('据所列成果归纳','Topics from the selected works')),
    tagsLine([...new Set(p.readings.flatMap(w=>w.tags).map(k=>readingLabel(k,language)))]));
  }else content.append(E('p',text('暂未查到个人研究方向说明。','Individual research interests are unconfirmed.')));
 }

 const links=E('div',null,'topic-references');
 links.append(link(p.topicSource?text('核对研究方向来源 ↗','Research topic source ↗'):text('校方来源 ↗','University source ↗'),p.topicSource||p.officialUrl),
  link(text('按姓名与学校检索论文 ↗','Search by name and university ↗'),articleSearch(p)));
 content.append(links);
 host.append(content,section(text('发文量与研究方向','Publication counts and topics'),periodView(p,true)));
 const relatedPapers=relatedReadings(p,d.people,3,preferred||p.readings?.[0]);
 const library=E('details',null,'profile-background reading-optional');
 library.append(E('summary',text('论文选读与延伸阅读','Selected papers and related reading')));
 if(p.readings?.length)library.append(readingSection(p,preferred));
 if(detail.works?.length)library.append(section(text('其他选读','Additional publications'),papers(detail.works)));
 if(p.readings?.length||detail.works?.length||relatedPapers.length)host.append(library);
 if(relatedPapers.length){
  const neighbors=section(text('接着读 · 相同主题','Read next · Shared topics'));
  const list=E('div',null,'related-papers');
  for(const {author,article,shared} of relatedPapers){
   const b=openRelated?E('button'):link('',article.url);
   if(openRelated)b.onclick=()=>openRelated(author,article);
   b.append(E('small',[shared.map(k=>readingLabel(k,language)).join(' / '),author.name,article.year].join(' · ')),E('strong',text(article.question,article.title)));
   list.append(b);
  }
  neighbors.append(list);library.append(neighbors);
 }
 const actions=E('div',null,'route-actions profile-tools');
 actions.append(follow(p.id),link(text('校方档案 ↗','University profile ↗'),p.officialUrl),feedback('mentor:'+p.id));host.append(actions);
 const more=E('details',null,'profile-background');
 more.append(E('summary',text('任职、教育与申请信息','Appointments, education and applications')));
 host.append(more);host=more;
 if(p.statement){
  const signal=p.statement;
  host.append(section(text('公开指导意向','Supervision statement'),E('p',text(signal.zh,signal.en)),
   E('p',text('名额、资助和截止时间需另行核实。','Confirm places, funding and deadlines separately.')),
   link(signal.checked+' · '+text('核对校方原文 ↗','Check university statement ↗'),signal.url)));
 }
 if(worldLabel(p)){
  const label=text('QS 世界大学综合排名 · 2027 年 · ','QS World University Rankings · 2027 · ')+worldLabel(p)+' ↗';
  const ranking=E('p');ranking.append(link(label,sourceWorld));host.append(ranking);
 }
 if(Number.isFinite(comparableRank(p))&&Number.isInteger(p.qsYear)
   &&/^https:\/\/www\.topuniversities\.com\//.test(p.qsEvidenceUrl||'')){
  const label=text(`QS 地理学科排名 · ${p.qsYear} 年 · ${rankLabel(p)} ↗`,
   `QS Geography · ${p.qsYear} · ${rankLabel(p)} ↗`);
  const ranking=E('p');ranking.append(link(label,p.qsEvidenceUrl));host.append(ranking);
 }
 const profile=section(text('任职与院系','Appointment and affiliation'),facts([
  [text('所在学校','University'),institutionLabel(p)],
  [text('院系或研究组','Department or group'),unitLabel(p)],
  [text('校方所列职务','Role at institution'),officialTitle(p)||text('具体职务待核实','Title not confirmed')],
  [text('来源核对日期','Source checked'),p.roleDate||p.verifiedAt]
 ]),link(text('查看校方记录 ↗','University record ↗'),roleEvidence(p)));
 if(p.positionConflict)profile.append(E('p',p.positionConflict,'notice'));
 profile.append(E('p',text('学校列名只说明档案中的身份。当前招生、资助及可指导名额请另行核对。','A directory entry alone does not confirm supervision, vacancies or available funding.')));
 host.append(profile);
 const same=app.getJobs().filter(j=>!j.localImport&&relatedToSchool(p,j));
 if(same.length){
  const nearby=section(text('同校项目与岗位','Programmes and roles at this university'),
   E('p',text('仅按学校关联。该研究者是否参与招生需另行核对。','Linked by institution only. Check the named supervisors in each listing.')));
  const topics=researchIndex(p);
  const linked=same.map(j=>({j,hits:scholarHits(topics,scholarQuery([...(j.topics||[]),...(j.methods||[])].join(',')))}));
  linked.sort((a,b)=>b.hits.length-a.hits.length);
  for(const {j,hits} of linked.slice(0,4)){
   const item=related(field(j,'title'),hits.length?text('共同标签 · ','Shared tags · ')+hits.map(t=>termLabel(t,language)).join(' / '):'','opportunity',j.id);
   item.append(availability(j,calendarDate()));nearby.append(item);
  }
  host.append(nearby);
 }
 const education=(p.education||[]).filter(row=>row.institution||row.subject||row.country).map(row=>{
  const level=row.level||row.degree;
  const year=row.award_or_end_year??row.year;
  const start=row.start_year??row.startYear;
  const end=row.award_date||year;
  const dates=start&&end?start+'–'+end:
   end?String(end):start?text('开始于 ','Started in ')+start:'';
  const degreeLabels={'本科':'Bachelor’s','硕士':'Master’s','博士':'Doctorate',
   '博士阶段':'Doctoral studies','BA (Hons) & MA（官网合列）':'BA (Hons) & MA (combined in source)'};
  return [text(chineseText(level),degreeLabels[level]||level),text(chineseSchool(row.institution)||chineseText(row.country),row.institution||row.country),
   text(chineseText(row.subject),row.subject),dates].filter(Boolean).join(' · ');
 });
 if(p.educationNote)education.push(p.educationNote);
 if(education.length)host.append(section(text('教育背景','Education'),...education.map(row=>E('p',row))));

 const career=p.careerEvidence||{};
 const doctorateYears=(p.education||[])
  .filter(row=>/^(博士|phd|dphil|doctorate)$/i.test(row.level||row.degree||''))
  .map(row=>row.award_or_end_year==null?row.year:null)
  .concat(career.doctorateYear)
  .filter(year=>Number.isInteger(year)&&year>0);
 const observedYear=/^\d{4}-\d{2}-\d{2}$/.test(p.verifiedAt||'')?Number(p.verifiedAt.slice(0,4)):null;
 const doctorateYear=doctorateYears.length?Math.min(...doctorateYears):null;
 const doctoralYears=observedYear&&doctorateYear&&observedYear>=doctorateYear
  ?text(`约 ${observedYear-doctorateYear} 年（按 ${observedYear} 年与最早已核实博士授予年份之差）`,
        `About ${observedYear-doctorateYear} years (from earliest verified doctorate to ${observedYear})`)
  :null;
 const careerUrl=career.url||p.officialUrl;
 if(!p.period&&careerUrl&&(doctoralYears||career.url)){
  host.append(section(text('学术经历与成果口径','Career and publication scope'),facts([
   [text('官网职务','Official appointment'),roleCaption(p)],
   [text('最早已核实博士授予年份','Earliest verified doctoral award year'),doctorateYear],
   [text('获博士后学术年资','Years since doctorate'),doctoralYears],
   [career.publicationScope==='listed_dated_journal_articles'
    ?text('官网档案所列期刊论文','Journal articles listed in the university profile')
    :text('官网公布的成果总数','Official publication total'),career.publicationsTotal],
   [career.publicationScope==='listed_dated_journal_articles'
    ?text(`官网所列期刊论文 · ${career.publicationPeriod}`,`Listed journal articles · ${career.publicationPeriod}`)
    :text('官网公布的近三年成果数','Official publications in the last three years'),career.publicationsLastThreeYears],
   [text('统计范围和日期','Coverage and observation date'),career.scope]
  ]),link(text('官方依据 ↗','Official evidence ↗'),careerUrl)));
 }
 if(p.publicationStatement)host.append(section(text('官网披露的发表情况','University publication statement'),
  E('p',p.publicationStatement),link(text('官方依据 ↗','Official evidence ↗'),p.officialUrl)));
 const honors=(Array.isArray(p.honors)?p.honors:[]).filter(item=>item?.labelZh&&item.labelEn&&/^https:\/\//.test(item.url||''));
 if(honors.length)host.append(section(text('学术荣誉','Academic honors'),...honors.map(item=>{
  const label=text(item.labelZh,item.labelEn);
  return link(item.year?`${label} · ${item.year}`:label,item.url);
 })));
 const stats=profileStats(p,2026);
 if(stats.annual){
  const years=E('div',null,'year-grid');
  for(const entry of stats.annual)years.append(E('p',entry.year+': '+entry.works.length+text(' 项',' works')));
  host.append(section(text('年度成果与合作','Annual publications and collaboration'),years,E('p',stats.notice),E('p',detail.collaborations)));
 }
 const groups=d.groups.filter(g=>g.researcherIds.includes(p.id));const gs=section('所属研究团队与培养信息');for(const g of groups)gs.append(related(g.name,g.boundary,'group',g.id,from));if(groups.length)host.append(gs);const members=groups.flatMap(g=>g.members||[]).filter(m=>m.supervisorId===p.id);if(members.length)host.append(section('官网公开的在读成员',...members.map(m=>{const box=E('div');box.append(E('h3',m.name),E('p',m.role+' · '+m.topic));for(const u of m.sources||[])box.append(link('官方指导关系与主题 ↗',u));return box;})));
 const history=p.supervisionHistory;
 if(history&&/^https:\/\//.test(history.url||'')){
  const topics=text(history.topicsZh,history.topicsEn);
  if(Array.isArray(topics)&&topics.length)host.append(section(text('官网所列博士指导主题','Documented doctoral supervision topics'),
   E('p',topics.join(' · ')),
   E('p',text('具体招生名额和资助尚未确认。','Current places and funding are unconfirmed.')),
   link(text('学校官方档案 ↗','Official university profile ↗'),history.url)));
 }
 if(!p.statement)host.append(section('招生与联系',E('p',p.application?.note||p.supervision_note||'当前指导容量、具体名额和资助尚未确认。官方主页不是正在招生的证明。')));
 host.append(section('身份与来源',facts([[text('官方身份','Official identity'),p.identityStatus==='official_confirmed'?text('学校官网已核对','Confirmed on university website'):p.identityStatus],[text('核验日期','Checked on'),p.verifiedAt],['外部作者编号',Object.keys(p.externalIds||{}).length?JSON.stringify(p.externalIds):null],['同步状态',stats.annual?(p.sync?.reason||p.sync?.state):null]]),evidence([...(p.evidence||[]),...(detail.evidence||[])])));
}
function group(g,d,from){host.append(E('h1',g.name),E('p',g.summary),E('p',g.boundary,'notice'));const actions=E('div',null,'route-actions');actions.append(link('团队官方页面 ↗',g.url),feedback('group:'+g.id));host.append(actions);
 host.append(section('研究与项目',facts([['机构／团队边界',g.institution],['负责人／组织者',g.lead],['当前方向',g.current],['过去方向与变化依据',g.past],['核对日期',g.checkedAt]])));
 const people=section('公开成员与研究');for(const m of g.members||[]){const card=related(m.name,`${m.role} · ${m.topic} · ${m.temporalNote||text('角色以所引页面为准','Role as stated in the cited source')}`,'researcher',m.researcherId||'',from);for(const url of m.sources||[])card.append(link('成员与关系依据 ↗',url));people.append(card);} // Non-profile members below are rendered as sourced text, never empty routes.
 for(const card of [...people.querySelectorAll('a[data-route]')])if(!new URL(card.href).searchParams.get('id')){const span=E('strong',card.textContent);card.replaceWith(span);}if(!g.members?.length)people.append(E('p','当前成员名单未完成核实。'));host.append(people);
 const projects=section('公开项目与经费线索');for(const p of g.projects||[])projects.append(E('h3',p.name),facts([['任务',p.summary],['角色',p.role],['资助方',p.funder],['期限',p.period],['金额／币种',p.amount||'未公开／未核实']]),link('项目依据 ↗',p.url));projects.append(E('p','项目总经费不是可用于招生的余额；参与项目不等于主持项目，历史项目不等于仍在资助。','notice'));host.append(projects);
 host.append(section('代表成果',papers(g.works||[])),section('已知招生与申请',E('p',g.recruitment||'未确认具体在招名额。'),...g.departmentIds.map(id=>related(d.departments.find(x=>x.id===id)?.name||id,'院系相关项目；不代表团队确认招生','department',id,from))),report(g),section('范围、缺失与核验依据',E('p',g.coverage),evidence(g.evidence)));
}
async function draw(){const generation=++serial,r=parseRoute(location.search);document.body.classList.toggle('route-open',r.view!=='list');
 document.body.dataset.route=r.view;
 document.querySelector('#groups-tab').classList.toggle('current',['researcher','researchers','department','group','report'].includes(r.view));
 if(r.view!=='list')for(const selector of ['#discover','#saved-tab'])document.querySelector(selector).classList.remove('current');
 host.hidden=r.view==='list';if(r.view==='list'){restore();document.title='远境 TERRAFAR · 全球地理学升学与科研机会';return;}host.replaceChildren();const crumb=E('nav',null,'breadcrumbs');crumb.setAttribute('aria-label','页面路径');const back=E('button','← 返回机会列表');back.onclick=()=>navigate('list');crumb.append(back);if(r.view!=='researchers')crumb.append(local('认识研究者','researchers'));if(r.from&&r.view!=='opportunity')crumb.append(local('返回关联申请','opportunity',r.from));const share=E('button','复制本页链接');share.onclick=async()=>{try{await navigator.clipboard.writeText(location.href);share.textContent=t('链接已复制');}catch{share.textContent=t('请复制浏览器地址栏链接');}};crumb.append(share);host.append(crumb);host.append(E('p','正在加载…','route-loading'));scrollTo(0,0);
 try{const d=r.view==='opportunity'?null:localizedResearch(await data());if(generation!==serial)return;host.querySelector('.route-loading').remove();if(r.view==='opportunity'){const j=app.getJobs().find(x=>x.id===r.id);if(j)opportunity(j,d,r.from);else host.append(E('h1',text('此机会已下架或不在当前目录','This opportunity is not in the current catalogue')));}
 else if(r.view==='researchers'){researcherDirectory(d,r.from);}
 else if(r.view==='researcher'){const p=d.people.find(p=>p.id===r.id);if(!p)throw Error('研究者未收录，不生成虚构档案。');researcher(p,d,r.from,host);}
 else if(r.view==='group'||r.view==='report'){const g=d.groups.find(g=>g.id===r.id);if(!g)throw Error('课题组未收录');if(r.view==='report')host.append(E('h1',g.name+text(' · 培养报告',' · Doctoral outcomes report')),report(g));else group(g,d,r.from);}
 else if(r.view==='department'){const dep=d.departments.find(x=>x.id===r.id);if(!dep)throw Error('院系未收录');host.append(E('h1',dep.name),E('p',dep.summary),link('院系官网 ↗',dep.url));const opp=section('已收录项目与机会');for(const id of dep.opportunityIds){const j=app.getJobs().find(x=>x.id===id);if(j)opp.append(related(field(j,'title'),field(j,'statusLabel'),'opportunity',id));}host.append(opp,section('官方研究方向',E('p',dep.directions)));const relatedSection=section('院系相关研究者与团队',E('p','未确认参与上述具体招生／招聘。'));for(const g of d.groups.filter(x=>x.departmentIds.includes(dep.id)))relatedSection.append(related(g.name,g.boundary,'group',g.id,r.from));for(const p of d.people.filter(x=>x.departmentId===dep.id))relatedSection.append(related(p.name,p.topics.join(' · '),'researcher',p.id,r.from));host.append(relatedSection,section('收录范围与依据',E('p',dep.coverage),evidence(dep.evidence)),feedback('department:'+dep.id));}
 else throw Error('页面地址无效');document.title=(host.querySelector('h1')?.textContent||'详情')+' · 远境 TERRAFAR';const heading=host.querySelector('h1');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
 }catch(e){if(generation===serial){host.querySelector('.route-loading')?.remove();host.append(E('h1','页面暂时无法显示'),E('p',e.message),E('p','这不是“没有数据”。返回列表或刷新重试。'));}}
}
export function initRoutes(options){app=options;host=E('article',null,'page-route');host.hidden=true;document.body.append(host);try{listState=JSON.parse(sessionStorage.getItem('terrafar-list-state')||'null');}catch{}history.scrollRestoration='manual';document.addEventListener('click',e=>{const a=e.target.closest?.('a[data-route]');if(a&&!a.href.includes('feedback.html')&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();const r=parseRoute(new URL(a.href).search);if(r.view==='researchers'&&a.dataset.linkedTopics){
   directoryFilters=null;history.pushState({terrafar:true},'',a.href);draw();
  }else navigate(r.view,r.id,r.from);}});let saveTimer;const persistList=()=>{if(parseRoute(location.search).view==='list')capture();};for(const event of ['input','change','click'])document.addEventListener(event,e=>{if(e.target.closest?.('body>main')||e.target.closest?.('#saved-tab,#discover')){
  if(event==='input'){clearTimeout(saveTimer);saveTimer=setTimeout(persistList,250);}
  else queueMicrotask(persistList);
 }});window.addEventListener('pagehide',persistList);window.addEventListener('popstate',draw);window.addEventListener('terrafar-profile-change',draw);window.addEventListener('terrafar-data-change',()=>{dataPromise=null;researchPromise=null;if(parseRoute(location.search).view!=='list')draw();});window.addEventListener('languagechange',()=>{if(parseRoute(location.search).view!=='list')draw();});window.addEventListener('terrafar-researchers',()=>navigate('researchers'));for(const id of ['discover','saved-tab'])document.getElementById(id)?.addEventListener('click',()=>{if(parseRoute(location.search).view!=='list'){history.pushState({},'','./');document.body.classList.remove('route-open');document.body.dataset.route='list';host.hidden=true;scrollTo(0,0);}});draw();}

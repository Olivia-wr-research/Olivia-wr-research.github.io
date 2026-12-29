import {decision,hasProfile,byPreferences} from './decision.mjs?v=20261213guide2';
import {readSupplement,noticeText,noticeCategory} from './reviewed-catalogue.mjs';
import {calendarDate} from './calendar-date.mjs?v=product-ready-20261106';
import {publicReleaseDataset} from './public-data.mjs';
import {newestCollected,setupCollectionSort} from './opportunity-sort.mjs?v=product-ready-20261106';
import {initRoutes,navigate} from './routes.mjs?v=20261229cn';
import {checkJobs,exportCatalogue,MAX_CATALOGUE_BYTES} from './catalogue-transfer.mjs?v=20261213touch';
import {fundingKinds,sourceName,opportunityState,effectiveDeadline,isPublicOpportunity,collapseProgrammeRows,programmeRounds} from './opportunity.mjs?v=20261229cn';
import {setupGeographyUI,typeLabel,applicationNotes} from './geography-ui.mjs?v=20261229cn';
import {initLanguage,field,language,t} from './i18n.mjs?v=product-ready-20261106';
import {setupJourney} from './journey.mjs?v=20261213guide';
import {PROFILE_KEY,profile,terms,termLabel,match} from './matching.mjs?v=20261213guide2';
import {KEY,parseBackup,backup,validateRecord} from './core.mjs?v=product-ready-20261106';
import {tr,$,el,icon,setupShell,availability,checkCaption,queryFor,namedPlace,deadlineView,saveControl} from './atlas.mjs?v=20261229cn';

const supplement=await readSupplement(publicReleaseDataset.records).catch(()=>null);
import {mainlandNotices} from './mainland-notices.mjs';
const geographyOpportunities=[...(supplement?.records||publicReleaseDataset.records),...mainlandNotices];
if(!supplement){
 const warning=el('p','欧洲专题暂时无法加载，正在显示基础目录。请刷新重试。 / European supplement unavailable. Showing the base catalogue.','warning');
 $('.focus-tools').before(warning);
}
let jobs=geographyOpportunities,p=profile({}),saved=[],savedOnly=false,blocked=false;
let geographyUI,journey,visibleLimit=20,toastTimer,cache;
const JOBS_KEY='nextposition-geography-imported-v1';
function toast(message){
 const n=$('#toast');n.textContent=message;n.hidden=false;
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.hidden=true,5500);
}
try{const raw=localStorage.getItem(PROFILE_KEY);if(raw)p=profile(JSON.parse(raw));const b=localStorage.getItem(KEY);if(b)saved=parseBackup(b);const j=localStorage.getItem(JOBS_KEY);if(j)jobs=checkJobs(JSON.parse(j));}catch{blocked=true;toast('本地已有数据无法读取，已禁用写入以避免覆盖。请先恢复备份。');}
function unstarred(){const a=JSON.parse(localStorage.getItem('terrafar-unstarred')||'[]');if(!Array.isArray(a)||a.some(x=>typeof x!=='string'))throw Error('收藏状态异常');return a;}
function isSaved(j){try{return saved.some(s=>s.id==='radar-'+j.id)&&!unstarred().includes(j.id);}catch{blocked=true;return saved.some(s=>s.id==='radar-'+j.id);}}
function saveJob(j){
 try{
  const latest=localStorage.getItem(KEY);saved=latest?parseBackup(latest):[];
  const removed=unstarred(),id='radar-'+j.id;
  if(blocked)return toast(tr('需要先恢复本地数据','Restore your local backup first.'));
  const was=isSaved(j);
  if(!saved.some(s=>s.id===id)){
   const record=validateRecord({id,title:field(j,'title'),institution:field(j,'institution'),country:j.country,type:j.type||'PhD',deadline:effectiveDeadline(j)||'',stage:'saved',url:j.url,verified:false,notes:applicationNotes(j,language),materials:[],history:[{at:new Date().toISOString(),action:'Saved from Discover'}]});
   const next=[...saved,record];
   localStorage.setItem(KEY,backup(next));saved=next;
  }
  if(was||removed.includes(j.id)){
   localStorage.setItem('terrafar-unstarred',JSON.stringify(was?[...new Set([...removed,j.id])]:removed.filter(x=>x!==j.id)));
  }
  window.terrafarAnalytics?.track(was?'terrafar_job_unsaved':'terrafar_job_saved');
  const restore=document.activeElement?.dataset.saveId;
  render();
  if(restore){
   const target=[...document.querySelectorAll('[data-save-id]')].find(n=>n.dataset.saveId===restore);
   (target||$('#results-title')).focus({preventScroll:true});
  }
  toast(was?tr('已取消收藏，申请清单中的记录和备注保留。','Removed from Saved. Your application and notes are kept.'):tr('已加入本机申请清单，尚未投递。','Saved to Applications on this browser. No application sent.'));
 }catch(e){toast(tr('未能更新收藏，请检查本地存储。','Could not update Saved. Check browser storage.'));}
}

const publicJobs=(records=jobs,today=calendarDate())=>records.filter(job=>isPublicOpportunity(job,today));
function choices(selector,values,label,caption){
 const s=$(selector),previous=s.value,counts=new Map();
 for(const x of values)counts.set(x,(counts.get(x)||0)+1);
 s.replaceChildren(new Option(label,'all'));
 const entries=[...counts].map(([value,count])=>[value,caption(value),count]);
 entries.sort((a,b)=>a[1].localeCompare(b[1],language));
 for(const [value,name,count] of entries)s.append(new Option(name+' ('+count+')',value));
 s.value=counts.has(previous)?previous:'all';
}
function catalogue(today){
 if(cache?.jobs===jobs&&cache.today===today&&cache.lang===language&&cache.profile===p)return cache;
 const active=publicJobs(jobs,today);
 const rows=active.map(j=>{
  const review=decision(j,p,today,language);
  return {j,m:review.m,decision:review,source:sourceName(j),funding:fundingKinds(j),state:opportunityState(j,today),deadline:effectiveDeadline(j)||'9999'};
 });
 const labels={
  employment:tr('雇佣或受薪','Employment'),stipend:tr('提及津贴','Stipend mentioned'),
  scholarship:tr('提及奖学金','Scholarship mentioned'),unspecified:tr('未分类或待核实','Not classified')
 };
 const countries=new Map(active.map(j=>[j.country,field(j,'country')]));
 choices('#country',active.map(j=>j.country),tr('全部国家或地区','All countries & regions'),v=>countries.get(v)||tr('未核实','Unverified'));
 choices('#funding',rows.flatMap(r=>r.funding),tr('全部资助方式','All funding types'),v=>labels[v]);
 choices('#source',rows.map(r=>r.source),tr('全部来源','All sources'),v=>v);
 const count=collapseProgrammeRows(rows).length,places=[...countries.keys()].filter(namedPlace).length;
 const confirmedOpen=rows.filter(r=>r.state.eligibleForOpenRecommendation).length;
 cache={jobs,profile:p,today,lang:language,rows,confirmedOpen,count,places};
 return cache;
}

function cardFor({j,m,decision:review},today){
 const en=language==='en',card=el('article',null,'job');
 const head=el('div',null,'card-head'),badge=el('div',null,'institution-logo');
 const logoText=String(j.short||'').trim();
 const initials=/^[A-Z]{2,5}$/.test(logoText)?logoText:'';
 const tone=[...(j.institutionEn||j.institution)].reduce((h,c)=>h+c.charCodeAt(0),0)%5;
 badge.dataset.tone=tone;badge.setAttribute('aria-hidden','true');
 badge.append(initials||icon('school'));
 const info=el('div',null,'job-info'),h=el('h3'),open=el('button',field(j,'title'),'detail');
 open.onclick=()=>show(j);h.append(open);
 const origin=el('div',null,'origin');
 origin.append(el('strong',field(j,'institution')));
 const country=field(j,'country'),city=field(j,'city');
 const places=[country,city].filter(namedPlace);
 if(places.length){
  const location=el('span');location.append(icon('pin'),document.createTextNode([...new Set(places)].join(' · ')));origin.append(location);
 }
 info.append(h,origin);head.append(badge,info,saveControl(j,isSaved(j),saveJob));card.append(head);
 const factsRow=el('div',null,'opportunity-facts-row');
 factsRow.append(el('span',typeLabel(j.type,language),'type'));
 const tags=[...new Set([...(j.analysisKeywords||[]),...(j.topics||[]),...(j.methods||[]).filter(x=>j.methodEvidence?.some(e=>e.value===x&&e.url))])];
 const keywords=tags.filter(x=>!/^(地理学|Geography|独立研究|申请机会|地理学综合|跨学科|地理及空间研究|Geography and spatial research)$/i.test(x))
  .filter(x=>en?!/[\u4e00-\u9fff]/.test(x):/[\u4e00-\u9fff]/.test(x)||/^[A-Za-z]{2,8}$/.test(x));
 for(const word of keywords.slice(0,3))factsRow.append(el('span',word,'keyword'));
 const contract=field(j,'contractNature');
 if(j.europeIssue&&!contract){
  const options=fundingKinds(j);
  const label=options.includes('employment')?tr('受薪岗位','Salaried'):options.includes('scholarship')?tr('提及奖学金','Scholarship mentioned'):options.includes('stipend')?tr('提及津贴','Stipend mentioned'):'';
  if(label)factsRow.append(el('span',label,'funding-tag'));
 }
 if(contract&&!/未核实|未注明|unknown|not specified/i.test(contract))factsRow.append(el('span',contract,'contract'));
 factsRow.append(j.mainlandNotice?el('span',tr('余缺未知','Vacancies unconfirmed')):availability(j,today));
 if(jobs!==geographyOpportunities)factsRow.append(el('span',tr('本地导入','Local import')));
 const check=checkCaption(j,today);
 if(check)factsRow.append(el('small',check,'checked-date'));
 card.append(factsRow);
 const guidance=field(j,'fit')||noticeText(j,language);
 if(guidance)card.append(el('p',guidance,'geo-guidance'));
 if(hasProfile(p)){
  const topicHits=m.components.find(c=>c.label==='研究兴趣')?.hits||[];
  const prefix=topicHits.length?tr('主题匹配','Shared topics'):tr('仅方法匹配','Shared methods only');
  const output=el('div',null,'match-reasons');
  if(m.score!==null)output.append(el('strong',m.overlap.length?prefix+' · '+m.overlap.map(tag=>termLabel(tag,language)).join(' / '):tr('暂无共同标签','No shared tags')));
  if(review.preference)output.append(el('span',review.preference));
  output.append(el('span',review.next));
  if(review.flag)output.append(el('span',review.flag,'review-risk'));
  card.append(output);
 }
 const overview=el('details',null,'card-more');
 overview.append(el('summary',tr('要求与资助','Requirements & funding')));
 const essentials=el('dl',null,'geo-card-essentials');
 for(const [label,key] of [[tr('简介','Overview'),'summary'],[tr('申请要求','Entry requirements'),'requirements'],[tr('语言','Language'),'language'],[tr('经验与年限','Experience & time limits'),'experienceYearsText'],[tr('导师','Supervisor'),'supervisor'],[tr('材料','Documents'),'materials'],[tr('资助','Funding'),'funding'],[tr('薪资','Salary'),'salary'],[tr('资助截止','Funding deadline'),'fundingDeadline'],[tr('截止说明','Deadline notes'),'deadlineNote'],[tr('核对日期','Last checked'),'checkedAt']]){
  if(j.mainlandNotice&&key==='funding')continue;
  if(key==='language'&&j.europeIssue)continue;
  const value=field(j,key);if(value)essentials.append(el('dt',label),el('dd',value));
 }
 if(j.europeIssue&&noticeText(j,language))essentials.append(el('dt',tr('公告复查','Notice check')),el('dd',noticeText(j,language)));
 if(review.prompt){
  essentials.prepend(el('dt',tr('重点核对','Check closely')),el('dd',review.prompt));
 }
 overview.append(essentials);card.append(overview);
 const programmeId=Object.keys(programmeRounds).find(id=>programmeRounds[id]===j.id);
 if(programmeId){
  const link=el('button',tr('项目介绍','Programme overview'),'programme-link');
  link.onclick=()=>navigate('opportunity',programmeId,j.id);overview.append(link);
 }
 const side=el('div',null,'job-side'),source=el('a',tr('官网原文','Official page'),'official-card-link');
 source.href=j.url;if(j.localImport)source.textContent=tr('导入来源','Imported source');source.title=sourceName(j);source.target='_blank';source.rel='noopener noreferrer';source.append(icon('external'));
 const detail=el('button',tr('查看详情','Details'),'open-job');detail.onclick=()=>show(j);
 side.append(j.mainlandNotice&&!j.deadline?el('strong',j.deadlineType==='unknown'?tr('未列截止日','No deadline stated'):j.longTerm?tr('长期招聘','Rolling call'):tr('招满即止','Until filled')):deadlineView(j,today));
 journey.attachComparison(side,j);side.append(source,detail);card.append(side);
 return card;
}

let decisionFilter='all';
function narrow(rows,enabled){
 const box=$('#decision-filters');box.replaceChildren();box.hidden=!enabled;
 if(!enabled){decisionFilter='all';return rows;}
 const options=[
  ['all',tr('全部','All'),()=>true],
  ...(p.target!=='any'&&p.support!=='any'&&terms(p.topics).length?[
   ['combined',tr('目标、主题和经费均匹配','Target + topics + funding'),r=>r.decision.target&&r.decision.topics.length&&r.decision.funding]
  ]:[]),
  ...(p.target!=='any'?[['target',tr('目标类型','Target track'),r=>r.decision.target]]:[]),
  ['topic',tr('共同主题','Shared topics'),r=>r.decision.topics.length],
  ['method',tr('仅方法','Methods only'),r=>!r.decision.topics.length&&r.decision.methods.length],
  ...(p.support!=='any'?[['funding',tr('符合经费偏好','Funding leads'),r=>r.decision.funding]]:[]),
  ['check',tr('有条件提醒','Criteria to check'),r=>r.decision.risk],
  ['degree',tr('学历需复核','Check degree'),r=>r.decision.degreeRisk]
 ];
 if(!options.some(([key])=>key===decisionFilter))decisionFilter='all';
 let filtered=rows;
 for(const [key,name,accept] of options){
  const subset=rows.filter(accept),chosen=key===decisionFilter;
  if(chosen)filtered=subset;
  const b=el('button',name+' · '+subset.length);b.setAttribute('aria-pressed',String(chosen));
  b.onclick=()=>{decisionFilter=key;change();};box.append(b);
 }
 return filtered;
}
function render(){
 const today=calendarDate(),{rows:all,confirmedOpen,count,places}=catalogue(today);
 const set=hasProfile(p);
 const savedCount=all.filter(({j})=>isSaved(j)).length;
 $('#saved-count').textContent=savedCount;
 $('#discover').classList.toggle('current',!savedOnly);$('#saved-tab').classList.toggle('current',savedOnly);
 $('#scope-stats').textContent=jobs!==geographyOpportunities?tr('本地导入目录 · 未经本站核验','Local import · not independently verified'):
  tr('收录 '+count+' 个项目与岗位，覆盖 '+places+' 个国家和地区。','Browse '+count+' programmes and roles across '+places+' countries and regions.');
 const query=queryFor($('#search').value),country=$('#country').value,source=$('#source').value,fund=$('#funding').value;
 let rows=all.filter(r=>(!savedOnly||isSaved(r.j))&&(country==='all'||r.j.country===country)&&(source==='all'||r.source===source)&&(fund==='all'||r.funding.includes(fund))&&geographyUI.accepts(r.j,today)&&query(r.j));
 if(!savedOnly)rows=collapseProgrammeRows(rows);
 const sort=$('#sort').value;
 const pool=rows;
 rows=narrow(rows,set&&sort==='match');
 const byDeadline=(a,b)=>a.deadline.localeCompare(b.deadline);
 const topicHits=r=>r.m.components.find(c=>c.label==='研究兴趣')?.hits.length||0;
 if(sort==='newest')rows.sort((a,b)=>newestCollected(a.j,b.j));
 if(sort==='default'){
  // An undated rolling role should not bury an imminent fixed deadline.
  const urgent=r=>r.state.deadline?.days!=null&&r.state.deadline.days>=0&&r.state.deadline.days<=14;
  rows.sort((a,b)=>Number(urgent(b))-Number(urgent(a))||
   (urgent(a)&&urgent(b)?byDeadline(a,b):0)||
   Number(b.state.eligibleForOpenRecommendation)-Number(a.state.eligibleForOpenRecommendation)||byDeadline(a,b)||newestCollected(a.j,b.j));
 }
 if(sort==='match')rows.sort(byPreferences);
 if(sort==='deadline')rows.sort(byDeadline);
 const list=$('#list');list.replaceChildren();
 geographyUI.update(rows.map(({j})=>j),language,today);
 const direction=$('#current-direction');direction.replaceChildren();direction.hidden=!set&&sort!=='match';
 if(!direction.hidden){
  const b=el('button',tr('编辑匹配档案','Edit interests'));b.onclick=openProfile;
  direction.append(el('span',set?[p.topics,p.methods,...p.countries,
   ...['target','support'].filter(k=>p[k]!=='any').map(k=>$('#profile-form').elements[k].querySelector('[value="'+p[k]+'"]').textContent)
  ].filter(Boolean).join(' · ')||tr('已使用匹配档案','Profile active'):tr('请先填写研究主题或方法，再按共同标签排序。','Add topics or methods to rank by shared tags.')),b);
 }
 const note=$('#results-note');note.hidden=!set||sort!=='match';
 if(!note.hidden){
  const topics=pool.filter(topicHits).length,methods=pool.filter(r=>!topicHits(r)&&r.m.overlap.length).length;
  note.textContent=tr(topics+' 条主题有交集，'+methods+' 条仅方法相同。排序依次参考目标、共同主题、学历提醒、经费与地区、方法。缺失标签可能造成遗漏。',topics+' topic matches, '+methods+' method-only matches. Sorted by goal, topics, degree alerts, funding and region, then methods. Tags may be missing.');
 }
 journey.updateComparison();
 $('#results-count').textContent=savedOnly?savedCount:count;
 $('#results-title').textContent=tr((savedOnly?'已收藏 ':'共 ')+rows.length+' 条',rows.length+(savedOnly?' saved':' results'));
 $('.focus-tools').hidden=savedOnly||jobs!==geographyOpportunities||!supplement;
 $('#focus-cn b').textContent=all.filter(({j})=>j.country==='中国大陆').length;
 $('#focus-cn').setAttribute('aria-pressed',String($('#country').value==='中国大陆'));
 $('#focus-europe b').textContent=all.filter(({j})=>j.europeIssue).length;
 $('#focus-europe').setAttribute('aria-pressed',String($('#geo-time').value==='europe-issue'));
 $('#focus-work').setAttribute('aria-pressed',String($('#geo-region').value==='europe'&&$('#geo-kind').value==='work'));
 const coverage=$('#coverage-note');coverage.replaceChildren();
 if(savedOnly){
  const tracker=el('a',tr('在申请清单查看全部记录与笔记','All records and notes in Applications'));tracker.href='tracker.html';coverage.append(tracker);
 }else{
  const verified=$('#geo-time').value==='open';
  const noteText=$('#geo-time').value==='europe-issue'?tr('按地理相关性选入，请核对专业、语言和资助限制。','Check field, language and funding restrictions.'):geographyUI.isFeatured()?tr('先看近期核实在招的机会，搜索和筛选可查全部收录。','Showing verified openings first. Search or filter the full catalogue.'):!confirmedOpen?tr('暂无近期核实在招的机会，请到官网确认受理状态。','No recently verified openings. Check availability at the source.'):verified?tr('仅显示近期核实在招的机会。','Only recently verified openings are shown.'):tr('收录不代表正在招生或招聘。','Check current availability with the institution.');
  const about=el('button',verified?tr('浏览全部收录','Browse all records'):tr('核验说明','How we check'));
  about.onclick=()=>{if(verified){geographyUI.exploreCatalogue();$('#geo-time').value='all';render();}else $('#data-info').click();};
  coverage.append(document.createTextNode(noteText));
  if(!verified&&confirmedOpen&&$('#geo-time').value==='all'&&jobs===geographyOpportunities){
   const verifiedCount=rows.filter(r=>r.state.eligibleForOpenRecommendation).length;
   if(verifiedCount){
    const filter=el('button',tr('仅看核实在招','Verified open')+' · '+verifiedCount);
    filter.onclick=()=>{geographyUI.exploreCatalogue();$('#geo-time').value='open';change();};
    coverage.append(filter);
   }
  }
  coverage.append(about);
 }
 if(!rows.length){
  const noSaved=savedOnly&&!savedCount,box=el('div',null,'empty');
  box.append(icon(noSaved?'bookmark':'search'),el('h3',noSaved?tr('还没有收藏的机会','No saved opportunities yet'):tr('没有符合这些条件的结果','No results for these filters')),
   el('p',noSaved?tr('点击收藏即可加入本机申请清单。下架记录与笔记仍可在清单中查看。','Save a listing to track it here. Archived records and notes stay in Applications.'):tr('试着减少一个条件，或直接查找学校官网。','Remove a filter or browse official sources.')));
  const reset=el('button',noSaved?tr('浏览机会','Browse opportunities'):tr('清除筛选','Reset filters'),'primary');
  reset.onclick=()=>$(noSaved?'#discover':'#reset').click();
  const sources=el('button',savedOnly?tr('申请清单','Applications'):tr('来源目录','Official sources'));
  sources.onclick=()=>savedOnly?location.assign('./tracker.html'):$('#sources-tab').click();
  box.append(reset,sources);list.append(box);return;
 }
 if(list.hidden)return;
 const fragment=document.createDocumentFragment();
 for(const row of rows.slice(0,visibleLimit))fragment.append(cardFor(row,today));
 if(rows.length>visibleLimit){
  const more=el('button',tr('查看更多','Load more')+' · '+visibleLimit+' / '+rows.length,'load-more');
  more.onclick=()=>{
   const previous=visibleLimit;visibleLimit+=20;render();
   list.children[previous]?.querySelector('.detail')?.focus({preventScroll:true});
  };
  fragment.append(more);
 }
 list.append(fragment);
}
function show(j){window.terrafarAnalytics?.track('terrafar_job_detail_open');navigate('opportunity',j.id);}

function refreshProfile(){
 if(document.body.classList.contains('route-open'))window.dispatchEvent(new Event('terrafar-profile-change'));
 else $('#current-direction').scrollIntoView({block:'center'});
}
function openProfile(){const f=$('#profile-form').elements;for(const k of ['topics','methods','degree','english','target','support'])f[k].value=p[k];f.countries.value=p.countries.join(', ');$('#profile-dialog').showModal();}
$('#profile-close').onclick=()=>$('#profile-dialog').close();$('#profile-form').onsubmit=e=>{e.preventDefault();if(blocked)return toast('需要先恢复本地数据');try{const f=e.currentTarget.elements,next=profile({target:f.target.value,support:f.support.value,topics:f.topics.value,methods:f.methods.value,degree:f.degree.value,english:f.english.value,countries:terms(f.countries.value)});localStorage.setItem(PROFILE_KEY,JSON.stringify(next));p=next;decisionFilter='all';window.terrafarAnalytics?.track('terrafar_profile_saved');$('#profile-dialog').close();geographyUI.exploreCatalogue();$('#sort').value='match';change();refreshProfile();toast('档案只保存在本浏览器；未上传。');}catch(err){toast('未保存：'+err.message);}};
$('#clear-profile').onclick=()=>{if(!confirm('清空本浏览器的匹配档案？不会删除申请清单。'))return;try{localStorage.removeItem(PROFILE_KEY);p=profile({});$('#sort').value='default';$('#profile-dialog').close();render();refreshProfile();}catch{toast('无法清空浏览器存储');}};
$('#import-jobs').onclick=()=>$('#jobs-file').click();$('#jobs-file').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{if(blocked||file.size>MAX_CATALOGUE_BYTES)throw Error('无法导入：存储异常或文件超过 3 MB');const rows=checkJobs(JSON.parse(await file.text()));if(!confirm('将用导入快照替换当前浏览岗位列表。匹配档案与申请清单不受影响；请先导出原快照。继续？'))return;localStorage.setItem(JOBS_KEY,JSON.stringify(rows));jobs=rows;location.reload();}catch(err){toast(err.message);}finally{e.target.value='';}};
$('#export-jobs').onclick=()=>{
 try{
  const file=new Blob([JSON.stringify(exportCatalogue(jobs))],{type:'application/json'});
  if(file.size>MAX_CATALOGUE_BYTES)throw Error(tr('目录文件超过 3 MB，请改用筛选结果导出。','The catalogue exceeds 3 MB. Export filtered results instead.'));
  const u=URL.createObjectURL(file),a=el('a');
  a.href=u;a.download='terrafar-'+calendarDate()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);
 }catch(err){toast(err.message);}
};
function change(resetLimit=true){if(resetLimit)visibleLimit=20;render();}
function reset(defaultView=false){
 geographyUI.resetTrack();$('#search').value='';$('#sort').value='default';
 if(defaultView&&!savedOnly)geographyUI.defaultTime();change();
}
function switchList(savedView){
 journey.leave();savedOnly=savedView;reset(true);scrollTo(0,0);
}
setupShell();setupCollectionSort($('#sort'));
$('#profile-open').onclick=openProfile;
$('#guide-start').onclick=openProfile;
function collection(time,work=false){
 geographyUI.resetTrack();$('#search').value='';$('#sort').value='default';$('#geo-time').value=time;
 if(work){$('#geo-kind').value='work';$('#geo-region').value='europe';}
 change();$('#results-title').focus({preventScroll:true});
}
function mainland(on){
 geographyUI.resetTrack();decisionFilter='all';$('#search').value='';$('#sort').value='default';
 for(const id of ['country','source','funding'])$('#'+id).value='all';
 if(on){$('#country').value='中国大陆';$('#geo-kind').value='work';}
 change();
}
$('#focus-cn').onclick=()=>mainland($('#country').value!=='中国大陆');
$('#focus-europe').onclick=()=>collection($('#geo-time').value==='europe-issue'?'all':'europe-issue');
$('#focus-work').onclick=()=>collection('all',$('#focus-work').getAttribute('aria-pressed')!=='true');
$('#daily-leads').onclick=()=>window.dispatchEvent(new Event('terrafar-open-leads'));
$('#focus-reviews').onclick=()=>{
 const d=el('dialog',null,'notice-dialog'),bar=el('div',null,'dialog-header'),close=el('button','×');
 close.setAttribute('aria-label',tr('关闭','Close'));close.onclick=()=>d.close();
 bar.append(el('h2',tr('受理状态复核','Availability review')),close);d.append(bar);
 const data=supplement?.packet;
 if(!data)return;
 d.append(el('p',tr(data.date+' 对照公告核对了 '+data.reviews.length+' 条旧记录。下方按当日可见目录分类，点击查看详情。','On '+data.date+' we checked '+data.reviews.length+' earlier records. Browse today’s visible catalogue by status.')));
 const rows=collapseProgrammeRows(publicJobs().map(j=>({j}))).map(r=>r.j),counts=new Map();
 for(const row of rows){const k=noticeCategory(row);counts.set(k,(counts.get(k)||0)+1);}
 const count=(...keys)=>keys.reduce((n,k)=>n+(counts.get(k)||0),0);
 for(const [key,caption,n,hint] of [
  ['open',tr('近期核实在招','Verified open'),count('open'),tr('有近期受理证据。仍须在官网确认资格。','Recent acceptance evidence. Check eligibility with the institution.')],
  ['notice',tr('公告已查，受理待确认','Notice reviewed'),count('notice'),tr('已有公告信息。未确认系统是否仍接受材料。','The notice was reviewed. Current submission availability is unconfirmed.')],
  ['manual',tr('需进一步复核','Needs follow-up'),count('unknown','redirect','uncertain','conflict','changed'),tr('包含跳转、日期冲突、材料不足或页面变动。','Includes redirects, conflicting dates, page changes and incomplete evidence.')]
 ]){
  const go=el('button',caption+' · '+n+'  →','notice-go');go.onclick=()=>{d.close();collection(key);};
  d.append(go,el('p',hint));
 }
 const programmes=count('programme');
 if(programmes)d.append(el('p',tr('另有 '+programmes+' 个常设项目。申请日期和受理情况请查看对应的招生轮次。','Another '+programmes+' records describe standing programmes. Check individual intakes for dates and availability.')));
 const withdrawn=supplement.records.filter(j=>j.review?.result==='closed');
 if(withdrawn.length){
  d.append(el('h3',tr('已撤下的公告','Withdrawn notices')));
  for(const j of withdrawn){const a=el('a',field(j,'title')+' ↗');a.href=j.review.url;a.rel='noopener noreferrer';a.target='_blank';d.append(a,el('p',j.review.note||tr('原公告已明确撤下。','Original notice withdrawn.')));}
 }
 d.addEventListener('close',()=>d.remove(),{once:true});document.body.append(d);d.showModal();
};
$('#sort').onchange=()=>{geographyUI.exploreCatalogue();change();};
function searchCatalogue(){
 if($('#search').value.trim())geographyUI.exploreCatalogue();
 change();
}
$('#search').oninput=e=>{if(!e.isComposing)searchCatalogue();};
$('#search').oncompositionend=searchCatalogue;
$('#reset').onclick=()=>reset();
$('#saved-tab').onclick=()=>switchList(true);
$('#discover').onclick=()=>switchList(false);
$('#data-info').onclick=()=>{
 const d=el('dialog'),close=el('button','×');close.setAttribute('aria-label',tr('关闭','Close'));close.onclick=()=>d.close();
 const head=el('div',null,'dialog-header');
 head.append(el('h2',tr('收录与核验说明','About this catalogue')),close);d.append(head);
 d.append(el('p',tr('公开目录整理日期 ','Catalogue release date ')+publicReleaseDataset.asOf));
 for(const item of [
  tr('仅将过去 7 天内有官方受理证据、且通过审核的具体机会列入「近期核实在招」。首页默认显示全部可见资料并逐条标明状态。','Verified open requires recent official acceptance evidence within seven days and a reviewed listing. The catalogue shows all visible records with individual status labels.'),
  tr('常设项目、滚动评审或未来截止日期都不能单独证明仍在接受申请。申请前请核对原帖、时区与资助条件。','A programme page, rolling review, or future deadline does not establish current availability. Check dates, time zones and funding at the source.'),
  tr('截止倒计时按北京时间的日历日计算。综合排序先列出 14 天内截止的机会，再优先显示近期核实在招的机会。','Countdowns use calendar days in Beijing. Default order prioritises deadlines within 14 days, followed by verified openings.'),
  tr('首页排除已归档和截止日期已过的记录。关联项目与当前轮次在总览中合并，国家和地区的数量不包含地点未知的记录。','Totals exclude archived records and past deadlines. Linked programme and intake rows are combined in the overview. Country counts exclude unknown locations.')
 ])d.append(el('p',item));
 document.body.append(d);d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();
};
if(jobs!==geographyOpportunities){
 const restore=el('button',tr('恢复公开目录','Restore public catalogue'),'restore-catalogue');
 $('#scope-stats').after(restore);
 restore.onclick=()=>{
  if(!confirm(tr('清除本地导入的岗位快照并恢复公开目录？收藏和申请清单保留。','Remove your imported catalogue and restore public records? Saved applications will remain.')))return;
  try{localStorage.removeItem(JOBS_KEY);location.reload();}catch{toast(tr('无法恢复目录','Could not restore catalogue'));}
 };
}
journey=setupJourney({getJobs:()=>publicJobs(),getOfficialJobs:()=>publicJobs(geographyOpportunities),reviewJob:j=>decision(j,p,calendarDate(),language),matchJob:j=>match(j,p,calendarDate()),showJob:show,
 applyProfile:(input,{persist=true}={})=>{
  if(blocked)return false;
  try{
   const next=profile({...p,...input});if(persist)localStorage.setItem(PROFILE_KEY,JSON.stringify(next));
   p=next;decisionFilter='all';geographyUI.exploreCatalogue();$('#sort').value='match';change();refreshProfile();return true;
  }catch{return false;}
 }
});
geographyUI=setupGeographyUI({getJobs:()=>publicJobs(),onChange:change,onOpen:show,onSave:saveJob,isSaved,attachComparison:journey.attachComparison});
window.addEventListener('languagechange',render);
window.addEventListener('storage',e=>{
 if(e.key!==null&&![KEY,PROFILE_KEY,'terrafar-unstarred'].includes(e.key))return;
 try{const raw=localStorage.getItem(KEY);saved=raw?parseBackup(raw):[];p=profile(JSON.parse(localStorage.getItem(PROFILE_KEY)||'{}'));render();}
 catch{blocked=true;toast(tr('本地数据异常，已停止写入。','Local data could not be read. Writes paused.'));}
});
function refreshDay(){
 if(document.hidden||cache?.today===calendarDate())return;
 const wasOpen=geographyUI.isFeatured()&&!savedOnly;
 if(wasOpen)geographyUI.defaultTime();
 render();window.dispatchEvent(new Event('terrafar-data-change'));
}
document.addEventListener('visibilitychange',refreshDay);
window.addEventListener('pageshow',refreshDay);setInterval(refreshDay,60000);
initLanguage();render();
initRoutes({getProfile:()=>p,openProfile,reviewJob:j=>decision(j,p,calendarDate(),language),getJobs:()=>publicJobs(),isSaved,save:saveJob,render,
 captureExtra:()=>({decisionFilter,geo:geographyUI.getState(),visibleLimit,savedOnly,day:calendarDate(),advanced:$('.advanced-filters').open}),
 restoreExtra:s=>{decisionFilter=s?.decisionFilter||'all';geographyUI.restoreState(s?.geo);visibleLimit=s?.visibleLimit||20;savedOnly=!!s?.savedOnly;$('.advanced-filters').open=!!s?.advanced;}
});

// A shared collection takes precedence over a previous tab's saved view, never a local import.
const entry=new URL(location.href);
const requested=entry.searchParams.get('collection');
if(requested&&document.body.dataset.route==='list'&&jobs===geographyOpportunities&&supplement&&
   ['mainland','europe','jobs','review','leads','sources','salaried-phd','europe-phd'].includes(requested)){
 if(requested!=='mainland')entry.searchParams.delete('collection');
 history.replaceState(history.state,'',entry.href);
 journey.leave();savedOnly=false;
 collection(requested==='europe'?'europe-issue':'all',requested==='jobs');
 if(requested==='mainland')mainland(true);
 if(requested==='salaried-phd'||requested==='europe-phd'){
  $('#geo-level').value='phd';
  if(requested==='europe-phd')$('#geo-region').value='europe';
  else if([...$('#funding').options].some(o=>o.value==='employment'))$('#funding').value='employment';
  else $('#search').value=tr('岗位制博士','Salaried PhD');
  change();
 }
 scrollTo(0,0);
 if(requested==='leads')$('#daily-leads').click();
 if(requested==='review')$('#focus-reviews').click();
 if(requested==='sources')$('#sources-tab').click();
}

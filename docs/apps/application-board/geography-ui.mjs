import './community-entry.mjs?v=20261213';
import {setupCoverage} from './geography-coverage-ui.mjs?v=20261213';
import {matchesGeo} from './geography-filters.mjs?v=20261213';
import {setupCommunity} from './geography-community.mjs?v=product-ready-20261106';
import {fieldForLanguage,field,language,t} from './i18n.mjs?v=product-ready-20261106';
import {publicOpportunityLabel as opportunityStatusLabel,applicationTimingLabel,effectiveDeadline} from './opportunity.mjs?v=public-copy-20261107';
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
export function typeLabel(type,lang='zh'){
 const labels={'masters-intake':['硕士当期招生','Master’s intake'],'phd-programme':['博士学位项目','Doctoral programme'],'masters-programme':['硕士学位项目','Master’s programme'],'phd-intake':['博士当期招生','Doctoral intake'],'phd-project':['博士研究项目','Doctoral project'],phd:['博士机会','Doctoral opportunity'],PhD:['博士机会','Doctoral opportunity'],postdoc:['博士后','Postdoctoral role'],faculty:['教职','Faculty position'],research:['研究岗位','Research role'],'research-fellow':['研究员','Research fellow'],learning:['学习资源','Learning resource']};
 return labels[type]?.[lang==='en'?1:0]||(lang==='en'?'Other opportunity':'其他机会');
}
const value=(j,key,lang)=>fieldForLanguage(j,key,lang);
export const sheetHeaders=['序号','收集时间','国家或地区','学校／机构','项目名称／岗位','项目类型','项目年限（学制／合同）','简介','研究方向（关键词）','申请截止日期','网址链接（招生广告／部门／项目）','资金／费用','学历及其他要求','语言要求','信息状态','资助截止日期','申请路径','申请开放日期','推荐信截止日期','预计入学日期','申请材料','截止日期说明','主轮截止','补录截止','申请入口'];
export const sheetHeadersEn=['No.','Last checked','Country / region','Institution','Opportunity','Type','Duration','Summary','Keywords','Application deadline','Official source','Funding / fees','Academic and other requirements','Language requirements','Status','Funding deadline','Application route','Applications open','References deadline','Expected start','Application documents','Deadline notes','Main-round deadline','Clearing deadline','Admissions link'];
export function tableTopics(topics,lang=language){
 const labels=(topics||[]).map(topic=>lang==='zh'&&topic==='Geography and spatial research'?'地理及空间研究':t(topic));
 return [...new Set(labels)].join(' · ');
}
export function sheetRow(j,i,lang='zh'){
 const unknown=lang==='en'?'Not stated':'未说明',f=k=>value(j,k,lang)||unknown;
 const route=value(j,'applicationProcess',lang)||value(j,'applicationSteps',lang);
 return [i+1,j.checkedAt||'',f('country'),f('institution'),f('title'),typeLabel(j.type,lang),f('duration'),f('summary'),[...new Set([...(j.topics||[]),...(j.methods||[])])].join('; '),effectiveDeadline(j)||unknown,j.url,f('funding'),f('requirements'),f('language'),opportunityStatusLabel(j,lang),j.fundingDeadline||unknown,Array.isArray(route)?route.join(' → '):route||unknown,j.opensAt||unknown,j.referenceDeadline||unknown,j.startDate||unknown,f('materials'),value(j,'deadlineNote',lang)||unknown,j.mainRoundDeadline||unknown,j.clearingDeadline||unknown,j.applicationUrl||j.url];
}
export function applicationNotes(j,lang='zh'){
 const items=[['checkedAt','信息核对日期','Last checked'],['deadline','申请截止','Application deadline'],['deadlineNote','截止说明','Deadline notes'],['mainRoundDeadline','主轮截止','Main-round deadline'],['clearingDeadline','补录截止','Clearing deadline'],['applicationUrl','申请入口','Admissions link'],['fundingDeadline','资助截止','Funding deadline'],['opensAt','申请开放','Applications open'],['referenceDeadline','推荐信截止','References deadline'],['applicationProcess','申请路径','Application route'],['applicationSteps','申请步骤','Application steps'],['materials','官方材料说明','Documents stated by source'],['language','语言要求','Language requirements'],['requirements','申请要求','Requirements'],['caution','申请前核对','Before applying']];
 return items.flatMap(([k,zh,en])=>{const v=k==='deadline'?effectiveDeadline(j):value(j,k,lang);return v?[(lang==='en'?en:zh)+': '+(Array.isArray(v)?v.join(' → '):v)]:[];}).join('\n').slice(0,6000);
}
export function toTSV(rows,lang='zh'){const clean=v=>{const s=String(v??'').replace(/[\t\r\n]+/g,' ');return /^[=+@-]/.test(s)?"'"+s:s;};return '\ufeff'+[lang==='en'?sheetHeadersEn:sheetHeaders,...rows.map((j,i)=>sheetRow(j,i,lang))].map(row=>row.map(clean).join('\t')).join('\r\n');}
import {$,tr,availability,checkCaption,saveControl} from './atlas.mjs?v=20261213b';
import {calendarDate} from './calendar-date.mjs?v=product-ready-20261106';
import {opportunityState} from './opportunity.mjs?v=zh-visibility-20261201';
export function setupGeographyUI({getJobs,onChange,onOpen,onSave,isSaved,attachComparison}){
 const cards=$('#cards'),tableButton=$('#table'),download=$('#download'),sourcesButton=$('#sources-tab');
 const tableWrap=$('.geo-table-wrap'),list=$('#list'),active=$('.active-filters');
 let rows=[],mode='cards',sourcesData=[],sourceQuery='';
 function facet(id,choices){
  const select=$('#'+id);
  for(const [v,zh,en] of choices){
   const o=node('option',zh);o.value=v;o.dataset.zh=zh;o.dataset.en=en;select.append(o);
  }
  return select;
 }
 const level=facet('geo-level',[['all','全部学历／岗位','All degrees / roles'],['masters','硕士 · MA / MSc / MRes','Master’s · MA / MSc / MRes'],['phd','博士 · PhD / DPhil','Doctorate · PhD / DPhil'],['postdoc','博士后','Postdoctoral roles'],['faculty','教职','Faculty positions'],['research','研究员及其他工作','Research & other jobs']]);
 const region=facet('geo-region',[['all','全部地区','All regions'],['europe','欧洲','Europe'],['americas','美洲','Americas'],['seasia','东南亚','Southeast Asia'],['oceania','澳洲及新西兰','Australia & New Zealand'],['easia','东亚','East Asia'],['other','其他地区','Other regions']]);
 const discipline=facet('geo-discipline',[['all','全部地理方向','All geography fields'],['human','人文 · 城市 · 经济','Human · urban · economic'],['physical','自然 · 环境 · 气候','Physical · environment · climate'],['gis','GIS · 遥感 · 空间数据','GIS · remote sensing · spatial data'],['general','综合地理','General geography']]);
 const time=facet('geo-time',[['all','全部收录','All listings'],['open','近期核实在招','Verified open'],['14','14天内截止','Due within 14 days'],['30','30天内截止','Due within 30 days'],['90','90天内截止','Due within 90 days'],['rolling','滚动评审','Rolling review'],['unknown','待核实或有冲突','Unverified or conflicting']]);
 const sourceDialog=node('dialog');sourceDialog.id='geo-sources-dialog';const sourceHead=node('div',undefined,'dialog-header'),sourceTitle=node('h2'),close=node('button','×');close.setAttribute('aria-label','Close / 关闭');close.onclick=()=>sourceDialog.close();sourceHead.append(sourceTitle,close);const sourceNote=node('p'),search=node('input');search.type='search';search.setAttribute('aria-label','Find an institution or source / 查找机构或来源');const sourceList=node('div');sourceDialog.append(sourceHead,sourceNote,search,sourceList);document.body.append(sourceDialog);
 function drawSources(){const en=language==='en';sourceTitle.textContent=en?'Source directory':'来源目录';sourceNote.textContent=en?'Checked official pages, followed by historical source domains. A programme page is not an open vacancy. Historical leads still need checking.':'先列出已核对的官方页面，再列出待核验的历史来源。项目页不等于在招岗位；历史线索仍需逐站核验。';search.placeholder=en?'Search institution or domain':'搜索机构或网站';sourceList.replaceChildren();const filtered=sourcesData.filter(s=>(s.domain+' '+s.institutions.join(' ')).toLowerCase().includes(sourceQuery));for(const s of filtered){const card=node('article',undefined,'geo-source-card'),a=node('a',s.institutions[0]+' · '+s.domain);a.href=s.url;a.target='_blank';a.rel='noopener noreferrer';card.append(a,node('p',s.institutions.slice(0,5).join(' · ')),node('small',s.verificationStatus==='official_verified'?(en?'Official page checked · see record status':'官方页面已核对 · 招生状态见对应记录'):(en?'Historical lead · verify at the institution':'历史来源线索 · 请回到机构核验')));sourceList.append(card);}if(!filtered.length)sourceList.append(node('p',en?'No matching sources.':'未找到匹配来源。'));}
 search.oninput=()=>{sourceQuery=search.value.trim().toLowerCase();drawSources();};sourcesButton.onclick=async()=>{drawSources();sourceDialog.showModal();search.focus();if(!sourcesData.length)try{sourceList.replaceChildren(node('p',tr('正在加载来源…','Loading sources…')));const response=await fetch(new URL('./geography-sources.json',import.meta.url));if(!response.ok)throw Error();const historical=(await response.json()).sources;const official=await fetch(new URL('./geography-official-sources.json',import.meta.url));if(!official.ok)throw Error();sourcesData=[...(await official.json()).sources,...historical];drawSources();}catch{sourceList.replaceChildren(node('p',language==='en'?'Source directory could not load. Please retry.':'来源目录加载失败，请重试。'));}};
 const type=facet('geo-kind',[
  ['all','全部类型','All listing types'],['programme','常设学位项目','Degree programmes'],
  ['intake','当期招生','Current intakes'],['study','具体硕博项目','Specific projects'],['work','工作与科研','Research jobs']
 ]);
 const selects=[level,region,time,discipline,type,$('#country'),$('#funding'),$('#source')];
 for(const select of selects)select.onchange=()=>{
  if(select===time)automaticTime=false;
  else exploreCatalogue();
  if(select===level){
   if(['masters','phd'].includes(level.value)&&type.value==='work')type.value='all';
   if(['faculty','postdoc','research'].includes(level.value)&&type.value!=='work')type.value='all';
  }
  if(select===type&&type.value!=='all'){
   if(type.value==='work'&&['masters','phd'].includes(level.value))level.value='all';
   if(type.value!=='work'&&['faculty','postdoc','research'].includes(level.value))level.value='all';
  }
  onChange();
 };
 // Keep the category in visible selects. Never leave a second hidden track filter.
 const buttons=[...document.querySelectorAll('[data-task]')];
 for(const b of buttons)b.onclick=()=>{
  const v=b.dataset.task;
  exploreCatalogue();
  type.value=v==='work'?'work':'all';
  level.value=['masters','phd'].includes(v)?v:'all';
  onChange();
 };
 const toolbar=$('.utilities');setupCommunity(toolbar);setupCoverage(toolbar);
 function setMode(next){
  mode=next;
  try{localStorage.setItem('terrafar-view',mode);}catch{}
  onChange(false);
 }
 try{if(localStorage.getItem('terrafar-view')==='table')mode='table';}catch{}
 cards.onclick=()=>setMode('cards');tableButton.onclick=()=>setMode('table');
 download.onclick=()=>{
  const url=URL.createObjectURL(new Blob([toTSV(rows,language)],{type:'text/tab-separated-values;charset=utf-8'}));
  const a=node('a');a.href=url;a.download='terrafar-'+calendarDate()+'.tsv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 function renderTable(today){
  const table=node('table'),thead=node('thead'),trh=node('tr');
  const labels=language==='en'?['Opportunity','Institution','Country / region','Type','Deadline','Status','Actions','Duration','Summary','Keywords','Last checked']:['项目或岗位','学校或机构','国家或地区','类型','截止时间','状态','操作','年限','简介','研究方向与关键词','核对日期'];
  for(const h of labels){const th=node('th',h);th.scope='col';trh.append(th);}
  thead.append(trh);table.append(thead);const tbody=node('tbody');
  for(const j of rows){
   const row=node('tr'),title=node('th'),open=node('button',field(j,'title'),'detail');
   open.onclick=()=>onOpen(j);title.scope='row';title.append(open);row.append(title);
   for(const v of [field(j,'institution'),field(j,'country'),typeLabel(j.type,language),applicationTimingLabel(j,language,today)])row.append(node('td',v));
   const status=node('td');status.append(availability(j,today));row.append(status);
   const action=node('td'),source=node('a',tr('原帖','Source'));source.href=j.url;source.target='_blank';source.rel='noopener noreferrer';
   action.append(saveControl(j,isSaved(j),onSave),source);attachComparison(action,j);row.append(action);
   for(const v of [field(j,'duration'),field(j,'summary'),tableTopics(j.topics,language),checkCaption(j,today)])row.append(node('td',v||'—'));
   tbody.append(row);
  }
  table.append(tbody);tableWrap.append(table);
 }
 function update(next,lang,today){
  rows=next;const en=lang==='en';
  for(const select of [level,region,time,discipline,type])for(const o of select.options)o.textContent=o.dataset[en?'en':'zh'];
  const task=['masters','phd'].includes(level.value)?level.value:type.value==='work'||['faculty','postdoc','research'].includes(level.value)?'work':'all';
  for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.task===task));
  active.replaceChildren();
  for(const select of selects){
   if(select.value==='all')continue;
   const name=select.selectedOptions[0]?.textContent||select.value;
   const chip=node('button',name+' ×');chip.setAttribute('aria-label',tr('取消筛选：','Remove filter: ')+name);
   chip.onclick=()=>{select.value='all';onChange();(active.firstElementChild||$('#results-title')).focus({preventScroll:true});};
   active.append(chip);
  }
  if(active.childElementCount||$('#search').value){
   const clear=node('button',tr('清空筛选','Clear filters'),'clear-filters');
   clear.onclick=()=>$('#reset').click();active.append(clear);
  }
  $('#filter-done').textContent=tr('查看结果（'+rows.length+'）','Show results ('+rows.length+')');
  const table=mode==='table'&&!!rows.length;
  cards.setAttribute('aria-pressed',String(mode==='cards'));tableButton.setAttribute('aria-pressed',String(mode==='table'));
  download.disabled=!rows.length;
  list.hidden=table;tableWrap.hidden=!table;
  const x=tableWrap.scrollLeft,y=tableWrap.scrollTop;
  tableWrap.replaceChildren();
  if(table){renderTable(today);tableWrap.scrollLeft=x;tableWrap.scrollTop=y;}
  if(sourceDialog.open)drawSources();
 }
 function resetTrack(){automaticTime=false;for(const s of selects)s.value='all';}
 // An initial featured subset must never constrain a catalogue query.
 // Keep an explicitly chosen status or deadline when other facets change.
 let automaticTime=false;
 function exploreCatalogue(){
  if(automaticTime&&time.value==='open')time.value='all';
  automaticTime=false;
 }
 function isFeatured(){return automaticTime&&time.value==='open';}
 function defaultTime(today=calendarDate()){
  time.value=getJobs().some(j=>opportunityState(j,today).eligibleForOpenRecommendation)?'open':'all';
  automaticTime=time.value==='open';
 }
 defaultTime();
 return {
  getState:()=>({track:'all',mode,automaticTime:isFeatured()}),restoreState:s=>{
   automaticTime=s?.automaticTime===true;
   mode=s?.mode==='table'?'table':'cards';
  },resetTrack,defaultTime,exploreCatalogue,isFeatured,update,
  accepts:(j,today)=>matchesGeo(j,{track:'all',level:level.value,region:region.value,discipline:discipline.value,time:time.value,kind:type.value},today)
 };
}

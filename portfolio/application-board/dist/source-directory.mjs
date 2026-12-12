import {language} from './i18n.mjs?v=product-ready-20261106';
import {calendarDate} from './calendar-date.mjs?v=product-ready-20261106';
import {safeUrl} from './core.mjs?v=product-ready-20261106';

const PAGE_SIZE=12;
export function openLeads(){
 window.dispatchEvent(new Event('terrafar-open-leads'));
}
const tr=(zh,en)=>language==='en'?en:zh;
const kinds={
 jobs:['招聘岗位','Jobs'],projects:['项目与招生','Programmes'],list:['综合列表','Listings'],
 home:['机构主页','Homepages'],other:['其他入口','Other']
};
const statuses={
 checked:['已读取','Read'],empty:['无结果','Empty'],partial:['部分读取','Partial'],
 blocked:['访问受限','Blocked'],failed:['读取失败','Failed'],missing:['无采集记录','No check']
};
const text=v=>typeof v==='string'?v.trim():'';
const label=pair=>tr(...pair);
const fold=s=>String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const amount=v=>Number.isSafeInteger(v)&&v>=0?v:null;
function linkURL(s){try{return safeUrl(text(s));}catch{return '';}}
const names=new Map();
if(typeof Intl.DisplayNames==='function'){
 const zh=new Intl.DisplayNames('zh-CN',{type:'region'}),en=new Intl.DisplayNames('en',{type:'region'});
 for(const key of 'AT AU BE BG BR CA CH CN CY CZ DE DK EE ES FI FR GB GR HK HR HU IE IL IN IS IT JP KR LT LU LV MT MX NL NO NZ PL PT RO SE SG SI SK TW US ZA'.split(' ')){
  const pair=[zh.of(key),en.of(key)];
  for(const variant of [key,...pair])names.set(fold(variant),pair);
 }
}
for(const [alias,key] of [['UK','GB'],['USA','US'],['中国香港','HK'],['Holland','NL'],['Netherland','NL'],['German','DE'],['Czech Republic','CZ'],['Hong Kong SAR, China','HK']]){
 if(names.has(fold(key)))names.set(fold(alias),names.get(fold(key)));
}
for(const pair of [['欧洲','Europe'],['欧洲多国','Several European countries'],['全球','Global'],['跨国','International'],['未标注','Unspecified']])
 for(const v of pair)names.set(fold(v),pair);

// Keywords belong to the title. A university's other research areas say
// nothing about this particular job. Keep doctoral and postdoctoral roles apart.
const leadRoles=[
 ['postdoc',/\bpost[- ]?(?:doc\w*|doktor\w*)\b/,'博士后','Postdoc'],
 ['phd',/\b(?:ph\.?d|doctoral|doctorant\w*|doktorand\w*|stipendiat\w*)\b/,'博士','PhD'],
 ['faculty',/\b(?:professor\w*|lecturer\w*)\b/,'教职','Faculty']
];
const leadAliases=[
 [/\b(?:research\w*|forskare|chercheur\w*)\b/,'研究'],
 [/\b(?:geograph\w*|geograf\w*)\b/,'地理'],
 [/\b(?:gis|geospatial|geoinform\w*|geomati\w*)\b/,'地理信息 gis'],
 [/\b(?:remote sensing|teledetection|fjarranalys)\b/,'遥感'],
 [/\b(?:urban\w*|urbain\w*|cities|city)\b/,'城市'],
 [/\b(?:spatial planning|samhallsplanering)\b/,'空间规划'],
 [/\b(?:climat\w*|klimat\w*)\b/,'气候'],
 [/\b(?:environment\w*|environnement\w*|miljo\w*)\b/,'环境'],
 [/\b(?:transport\w*|traffic|trafik\w*)\b/,'交通'],
 [/\b(?:mobilit\w*|migration\w*)\b/,'流动 迁移'],
 [/\b(?:housing|logement\w*|bostad\w*)\b/,'住房'],
 [/\b(?:sustainab\w*|hallbar\w*)\b/,'可持续'],
 [/\bhydrolog\w*\b/,'水文'],
 [/\b(?:glaci\w*|glaciar\w*)\b/,'冰川'],
 [/\b(?:energy|energi\w*)\b/,'能源'],
 [/\b(?:ecolog\w*|ekolog\w*)\b/,'生态'],
 [/\bmeteorolog\w*\b/,'气象']
];
function leadDetails(title,s){
 // EGU titles end with "| country | contract". An aggregator's scope is
 // not the location of its vacancies. Never guess it from free text.
 const parts=title.split('|');
 const location=s.domain==='egu.eu'&&parts.length>=3?names.get(fold(parts.at(-2))):null;
 const unknown=names.get('unspecified');
 const pair=location||(['Several European countries','Europe','Global','International'].includes(s.region[1])?unknown:s.region);
 const normalized=fold(title),role=leadRoles.find(([,re])=>re.test(normalized));
 const tags=leadAliases.filter(([re])=>re.test(normalized)).map(([,tag])=>tag);
 const terms=fold([normalized,s.institution,s.domain,...pair,...tags,role?.[2],role?.[3]].join(' '));
 return {place:label(pair),fromSource:!location&&pair!==unknown,terms,role:role?.[0]||'other'};
}

function validDay(date){
 return /^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(Date.parse(date))&&new Date(date).toISOString().slice(0,10)===date;
}
function recent(date,today){
 return validDay(date)&&date<=today&&Date.parse(today)-Date.parse(date)<3*86400000;
}
// Missing, malformed, duplicate and future-dated observations are not successes.
export function sourceChecks(report,today=calendarDate()){
 const date=text(report?.date),checks=new Map();
 if(!validDay(date)||date>today||!Array.isArray(report.checks))return {date:'',checks};
 const seen=new Set();
 for(const row of report.checks){
  const id=text(row?.id),status=text(row?.status);
  if(!id)continue;
  if(seen.has(id)){checks.delete(id);continue;}
  seen.add(id);
  if(!Object.hasOwn(statuses,status)||status==='missing')continue;
  const useful=['checked','empty','partial'].includes(status);
  checks.set(id,{status,count:useful?amount(row.count):null,rawCount:useful?amount(row.rawCount):null});
 }
 return {date,checks};
}
export function sourceEntries(data,checks=new Map()){
 if(!Array.isArray(data?.sources))return [];
 const rows=[],ids=new Set();
 for(const s of data.sources){
  const url=linkURL(s?.url),id=text(s?.id);
  if(!url||!id||ids.has(id))continue;
  ids.add(id);
  const country=text(s.country)||'未标注',pair=names.get(fold(country))||[country,country];
  const kind=Object.hasOwn(kinds,s.kind)?s.kind:'other';
  const domain=new URL(url).hostname.replace(/^www\./,'');
  const name=text(s.name)||domain,focus=text(s.focus),feed=linkURL(s.feed);
  const adapter=['utrecht','varbi'].includes(s.adapter)?s.adapter:'';
  const observation=checks.get(id),status=observation?.status||'missing';
  const institution=[name,text(s.nameZh),text(s.nameEn)].filter(Boolean).join(' ');
  const withdrawn=validDay(s.withdrawnAsOf)?s.withdrawnAsOf:'';
  rows.push({id,url,name,domain,feed,adapter,focus,kind,place:label(pair),region:pair,layer:s.layer,status,observation,institution,withdrawn,
   terms:fold([institution,focus,url,feed,country,...pair,...kinds[kind],withdrawn?'已撤下 withdrawn':''].join(' '))});
 }
 return rows.sort((a,b)=>Number(b.layer==='europe')-Number(a.layer==='europe')||
  Number(!['jobs','projects'].includes(a.kind))-Number(!['jobs','projects'].includes(b.kind)));
}
// Compare only specific notice URLs or stable, host-scoped vacancy IDs.
// Title similarity, organisation or a shared application portal are insufficient.
function noticeKey(raw){
 const safe=linkURL(raw);
 if(!safe||!safe.startsWith('https:'))return '';
 const {hostname,pathname,search,hash}=new URL(safe);
 const cleanPath=pathname.replace(/%3A/ig,':');
 let id;
 if(/^[a-z0-9-]+\.varbi\.com$/.test(hostname))id=cleanPath.match(/\/jobID:(\d+)(?:\/|$)/i)?.[1];
 if(hostname==='www.jobbnorge.no')id=cleanPath.match(/\/(?:stilling|joblisting(?:\/pdf)?|job)\/(\d+)(?:\/|$)/i)?.[1];
 if(id)return hostname+'/'+id;
 if(pathname==='/'&&!search)return '';
 return hostname+pathname+search+hash;
}
export function relatedNotices(jobs){
 const index=new Map();
 for(const j of jobs){
  if(j.localImport||!j.europeIssue||!/^geo-[a-zA-Z0-9_-]+$/.test(j.id))continue;
  const key=noticeKey(j.url);
  if(key)index.set(key,index.has(key)?null:j.id);
 }
 return url=>index.get(noticeKey(url))||'';
}
// Leads never enter the application catalogue, counts or availability checks.
export function sourceLeads(report,rows,today=calendarDate()){
 const {date,checks}=sourceChecks(report,today);
 if(!recent(date,today)||!Array.isArray(report?.leads))return [];
 const bySource=new Map(),seen=new Set();
 for(const item of report.leads){
  const id=text(item?.id),check=checks.get(id);
  if(!check||!['checked','partial'].includes(check.status)||check.count===0)continue;
  const url=linkURL(item.url),title=text(item.title),deadline=text(item.deadline);
  if(!title||!url||!url.startsWith('https:')||seen.has(id+' '+url))continue;
  if(deadline&&(!validDay(deadline)||deadline<today))continue;
  seen.add(id+' '+url);
  if(!bySource.has(id))bySource.set(id,[]);
  bySource.get(id).push({title,url,deadline,date});
 }
 const leads=[];
 for(const s of rows){
  for(const l of bySource.get(s.id)||[])leads.push({...l,source:s,kind:s.kind,...leadDetails(l.title,s)});
 }
 return leads.sort((a,b)=>(a.deadline||'9999').localeCompare(b.deadline||'9999'));
}
export function matchingSources(rows,{scope='all',q='',kind='',country='',status='',role=''}={}){
 const words=fold(q).split(/[\s,，、]+/).filter(Boolean);
 return rows.filter(s=>(scope==='all'||(scope==='feeds'?s.feed||s.adapter||s.observation:s.layer===scope))&&
  (!country||s.place===country)&&(!kind||s.kind===kind)&&(!status||s.status===status)&&(!role||s.role===role)&&
  words.every(w=>s.source&&w==='博士'?/博士(?!后)/.test(s.terms):s.terms.includes(w)));
}
async function loadFile(name){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),9000);
 try{
  const response=await fetch(new URL(name,import.meta.url),{signal:controller.signal,cache:'no-cache'});
  if(!response.ok)return null;
  return await response.json();
 }catch{return null;}finally{clearTimeout(timer);}
}
async function fallbackEntries(){
 const pages=await Promise.all(['./geography-official-sources.json','./geography-sources.json'].map(loadFile));
 return sourceEntries({sources:pages.flatMap((file,i)=>Array.isArray(file?.sources)?file.sources.map((s,j)=>({
  id:'older-'+i+'-'+j,layer:'older',name:s.institutions?.[0],url:s.url,
  focus:s.institutions?.slice(1,5).join(' · '),country:s.countries?.join(' / '),kind:i?'home':
   /programme|intake/.test(s.recordType)?'projects':'other'
 })):[])});
}
function make(tag,content,cls){
 const e=document.createElement(tag);
 if(cls)e.className=cls;
 if(content!=null)e.textContent=content;
 return e;
}
function outbound(label,href){
 const a=make('a',label+' ↗');a.href=href;a.target='_blank';a.rel='noopener noreferrer';
 return a;
}
function sourceCard(s,date,n,view){
 const item=make('article',null,'source-entry');
 const meta=make('div',null,'source-meta');
 meta.append(make('span',label(kinds[s.kind])),make('span',s.place));
 if(s.layer==='europe')meta.append(make('small',tr('欧洲新增','New in Europe')));
 const heading=make('h3'),link=outbound(s.name,s.url);
 heading.append(link);
 const host=make('p',s.domain,'source-host');host.title=s.url;
 item.append(meta,heading,host);
 if(s.focus&&s.focus!==s.name)item.append(make('p',s.focus,'source-focus'));
 const bottom=make('div',null,'source-check'),check=s.observation;
 if(s.withdrawn){
  const warning=make('span',tr('公告已撤下 · ','Notice withdrawn · ')+s.withdrawn);
  warning.dataset.status='blocked';
  bottom.append(warning);
 }
 const result=make('span',label(statuses[s.status]));result.dataset.status=s.status;
 bottom.append(result);
 if(check){
  result.title=date;
  if(check.rawCount!==null)bottom.append(make('span',tr('原始 '+check.rawCount,check.rawCount+' raw')));
  if(check.count!==null)bottom.append(make('span',tr('线索 '+check.count,check.count+' leads')));
 }
 if(s.feed)bottom.append(outbound(tr('订阅源','Feed'),s.feed));
 else if(s.adapter)bottom.append(outbound(tr('官方列表','Official list'),s.url));
 item.append(bottom);
 if(n){
  const b=make('button',tr('查看 '+n+' 条待查线索 →','View '+n+' unverified leads →'),'source-view-leads');
  b.onclick=()=>view('leads',s.id);item.append(b);
 }
 return item;
}
function leadCard(lead){
 const s=lead.source,item=make('article',null,'source-entry source-lead');
 const meta=make('div',null,'source-meta');
 const where=lead.fromSource?tr('机构所在地 · ','Institution · ')+lead.place:lead.place;
 meta.append(lead.relatedId?make('span',tr('欧洲专题已收录','In Europe selection'),'in-catalogue'):make('span',tr('待查线索','Unverified lead')),make('span',where));
 const heading=make('h3');heading.append(outbound(lead.title,lead.url));
 const origin=make('p',null,'source-host');
 origin.append(outbound(s.name,s.url));
 const times=make('div',null,'source-check');
 times.append(make('span',tr('采集 ','Collected ')+lead.date),make('span',lead.deadline?
  tr('截止待核对 ','Reported deadline ')+lead.deadline:tr('截止日期待查','Check deadline')));
 item.append(meta,heading,origin);
 if(lead.relatedId){
  const detail=outbound(tr('查看目录详情与申请要求','View listing and requirements'),'./?view=opportunity&id='+encodeURIComponent(lead.relatedId));
  detail.className='source-view-leads';item.append(detail);
 }
 item.append(times);
 return item;
}
function notes(rows,date,legacy){
 const box=make('section',null,'source-notes');
 if(legacy){
  box.append(make('p',tr('新目录暂时无法读取，以下为旧版备用入口，采集情况未知。','The current directory could not load. Showing older links without check results.')));
  return box;
 }
 const checked=rows.filter(r=>r.observation),issues=checked.filter(r=>r.status==='blocked'||r.status==='failed').length;
 const feeds=rows.filter(s=>s.feed).length,lists=rows.filter(s=>s.adapter).length;
 const summary=make('p',checked.length?
  tr(date+' · '+checked.length+' 个入口有采集记录，其中 '+issues+' 个受限或失败。',date+' · '+checked.length+' checks, including '+issues+' blocked or failed.'):
  tr('尚无可用的采集记录，仍可打开来源自行查找。','No collection report is available. Visit the sources directly.'));
 const explanation=make('details');
 explanation.append(make('summary',tr('检查说明','About checks')),make('p',tr(
  '配置了 '+feeds+' 个订阅源和 '+lists+' 个官方列表入口。','Configured sources include '+feeds+' feeds and '+lists+' official lists. ')+tr(
  '同一机构或链接可能有多个入口。只有报告中有记录的入口才显示读取结果。原始条目经过关键词筛选后成为候选线索，可能重复或过期。请到原站确认申请资格和受理状态。',
  'A source may have multiple entries. Only reported sources show results. Raw items are filtered for leads, which may overlap or be closed. Confirm eligibility and availability at the source.')));
 box.append(summary,explanation);return box;
}
export async function showSources(dialog,panel,initial='all',jobs=[]){
 const [data,report]=await Promise.all(['./source-index.json','./source-health.json'].map(loadFile));
 const today=calendarDate(),{date,checks}=sourceChecks(report,today);
 let rows=sourceEntries(data,checks);
 const legacy=!rows.length;
 if(legacy)rows=await fallbackEntries();
 if(!rows.length)throw Error('source_directory_unavailable');
 if(!panel.isConnected||!dialog.open)return;
 const leads=legacy?[]:sourceLeads(report,rows,today),leadCounts=new Map();
 const findNotice=relatedNotices(jobs);
 let matched=0;
 for(const l of leads){
  leadCounts.set(l.source.id,(leadCounts.get(l.source.id)||0)+1);
  l.relatedId=findNotice(l.url);
  if(l.relatedId)matched++;
 }
 const hideKnown=make('label',null,'hide-known'),exclude=make('input');
 exclude.type='checkbox';
 hideKnown.append(exclude,document.createTextNode(tr('隐藏已在欧洲专题收录的 '+matched+' 条','Hide '+matched+' already in the Europe selection')));
 exclude.onchange=()=>filter();
 const scopes=make('div',null,'source-scopes');
 scopes.setAttribute('role','group');scopes.setAttribute('aria-label',tr('目录范围','Directory scope'));
 const fields=make('div',null,'source-fields'),search=make('input');
 search.type='search';search.maxLength=130;
 fields.append(search);
 function select(name,entries){
  const el=make('select');el.setAttribute('aria-label',name);el.add(new Option(name,''));
  for(const [id,v] of entries)el.add(new Option(v,id));
  fields.append(el);return el;
 }
 const kind=select(tr('全部类别','All types'),Object.entries(kinds).map(([k,v])=>[k,label(v)]));
 const role=select(tr('全部岗位','All roles'),[
  ...leadRoles.map(([id,,zh,en])=>[id,tr(zh,en)]),['other',tr('其他线索','Other leads')]
 ]);
 const country=select(tr('全部国家或地区','All regions'),[]);
 function setPlaces(items){
  country.length=1;
  const places=[...new Set(items.map(s=>s.place))].sort((a,b)=>a.localeCompare(b,language));
  for(const place of places)country.add(new Option(place,place));
 }
 const status=select(tr('全部采集状态','All checks'),Object.entries(statuses).map(([k,v])=>[k,label(v)]));
 const source=select(tr('全部来源','All sources'),rows.filter(s=>leadCounts.has(s.id)).map(s=>[s.id,s.name]));
 const reset=make('button',tr('重置','Reset'),'source-reset');fields.append(reset);
 const list=make('div',null,'source-grid'),pager=make('div',null,'source-pager'),count=make('span');
 count.setAttribute('role','status');
 const prev=make('button',tr('上一页','Prev')),next=make('button',tr('下一页','Next')),jump=make('select');
 jump.setAttribute('aria-label',tr('跳到指定页','Go to page'));
 pager.append(count,prev,jump,next);
 let page=0,scope=initial,current=[];
 const intro=make('p',null,'source-intro');
 function showPage(n){
  const total=current.length,pages=Math.max(1,Math.ceil(total/PAGE_SIZE));
  page=Math.max(0,Math.min(n,pages-1));
  const start=page*PAGE_SIZE,visible=current.slice(start,start+PAGE_SIZE);
  const unit=scope==='leads'?tr(' 条线索',' leads'):tr(' 个入口',' links');
  count.textContent=(total?String(start+1)+'–'+(start+visible.length):'0')+tr(' / ',' of ')+total+unit;
  if(jump.length!==pages){
   jump.replaceChildren();
   for(let i=0;i<pages;i++)jump.add(new Option((i+1)+' / '+pages,String(i)));
  }
  jump.value=String(page);prev.disabled=page===0;next.disabled=page===pages-1;
  for(const e of [jump,prev,next])e.hidden=pages===1;
  list.replaceChildren(...visible.map(s=>scope==='leads'?leadCard(s):sourceCard(s,date,leadCounts.get(s.id),view)));
  if(!total){
   const general=tr('没有符合条件的结果。请减少筛选条件或重置。','No matches. Remove a filter or reset.');
   const none=recent(date,today)?tr('该报告暂无可展示的线索。请到来源网站继续查找。','This report has no displayable leads. Visit the sources directly.'):
    tr('近三天暂无可用的线索报告，请到来源网站继续查找。','No usable feed report from the last three days. Browse the sources directly.');
   list.append(make('p',scope==='leads'&&!leads.length?none:general));
  }
  panel.scrollTop=0;
 }
 function view(id,sourceId=''){
  if(scope==='leads'||id==='leads')search.value=kind.value=country.value=status.value=role.value='';
  if((scope==='leads')!==(id==='leads'))setPlaces(id==='leads'?leads:rows);
  scope=id;source.value=sourceId;exclude.checked=false;filter();
  if(sourceId)source.focus({preventScroll:true});
 }
 function filter(){
  const isLead=scope==='leads';
  hideKnown.hidden=!isLead||!matched;
  for(const b of scopes.children)b.setAttribute('aria-pressed',String(b.dataset.scope===scope));
  search.placeholder=isLead?tr('搜索线索标题、机构或方向','Search title, source or topic'):tr('搜索机构、域名或研究方向','Search institution, domain or topic');
  search.setAttribute('aria-label',isLead?tr('搜索待查线索','Search unverified leads'):tr('查找机构或来源','Find an institution or source'));
  status.hidden=legacy||isLead;source.hidden=role.hidden=!isLead;kind.hidden=isLead;
  intro.textContent=isLead?
   tr('近三天的最新报告，按截止日期排序，日期不明的排在最后。机构所在地仅供参考，岗位地点和受理状态请查原文。线索不计入正式岗位。','Latest report within three days, sorted by deadline with unknown dates last. Confirm the work location and availability at the source. Leads are separate from listings.'):
   tr('这里列出查找岗位和项目的入口，线索数不代表在招数量。','These links help you find jobs and programmes. Leads are not verified openings.');
  const criteria={q:search.value,kind:kind.value,country:country.value,role:role.value};
  current=isLead?matchingSources(leads,criteria).filter(l=>(!source.value||l.source.id===source.value)&&(!exclude.checked||!l.relatedId)):
   matchingSources(rows,{...criteria,scope,status:status.value});
  showPage(0);
 }
 const groups=[['all',tr('全部','All')],['europe',tr('欧洲新增','New in Europe')],['registry',tr('原始清单','Original list')],['feeds',tr('订阅与检查','Feeds & checks')],['leads',tr('待查线索','Leads')]];
 for(const [id,name] of groups){
  const n=id==='leads'?leads.length:matchingSources(rows,{scope:id}).length;
  if(!n&&id!=='leads')continue;
  const b=make('button',name+' '+n);b.dataset.scope=id;
  if(id==='feeds')b.title=tr('已配置订阅源、官方列表或有检查记录的入口','Configured feeds, official lists and checked sources');
  b.onclick=()=>view(id);scopes.append(b);
 }
 reset.onclick=()=>{exclude.checked=false;search.value=kind.value=role.value=country.value=status.value=source.value='';filter();};
 search.oninput=filter;kind.onchange=role.onchange=country.onchange=status.onchange=source.onchange=filter;
 prev.onclick=()=>showPage(page-1);next.onclick=()=>showPage(page+1);jump.onchange=()=>showPage(Number(jump.value));
 panel.replaceChildren(intro,notes(rows,date,legacy),scopes,fields,hideKnown,list);
 setPlaces(scope==='leads'?leads:rows);
 dialog.append(pager);filter();
 if(matchMedia('(pointer:fine)').matches)search.focus({preventScroll:true});
}

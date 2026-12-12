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
  rows.push({id,url,name,domain,feed,adapter,focus,kind,place:label(pair),layer:s.layer,status,observation,
   terms:fold([name,focus,url,feed,country,...pair,...kinds[kind]].join(' '))});
 }
 return rows.sort((a,b)=>Number(b.layer==='europe')-Number(a.layer==='europe')||
  Number(!['jobs','projects'].includes(a.kind))-Number(!['jobs','projects'].includes(b.kind)));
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
  const items=bySource.get(s.id)||[];
  items.sort((a,b)=>(a.deadline||'z').localeCompare(b.deadline||'z'));
  for(const l of items)leads.push({...l,source:s,place:s.place,kind:s.kind,terms:s.terms+' '+fold(l.title+' '+l.url)});
 }
 return leads;
}
export function matchingSources(rows,{scope='all',q='',kind='',country='',status=''}={}){
 const words=fold(q).split(/[\s,，、]+/).filter(Boolean);
 return rows.filter(s=>(scope==='all'||(scope==='feeds'?s.feed||s.adapter||s.observation:s.layer===scope))&&
  (!country||s.place===country)&&(!kind||s.kind===kind)&&(!status||s.status===status)&&
  words.every(w=>s.terms.includes(w)));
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
 meta.append(make('span',tr('待查线索','Unverified lead')),make('span',s.place));
 const heading=make('h3');heading.append(outbound(lead.title,lead.url));
 const origin=make('p',null,'source-host');
 origin.append(outbound(s.name,s.url));
 const times=make('div',null,'source-check');
 times.append(make('span',tr('采集 ','Collected ')+lead.date),make('span',lead.deadline?
  tr('截止待核对 ','Reported deadline ')+lead.deadline:tr('截止日期待查','Check deadline')));
 item.append(meta,heading,origin,times);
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
export async function showSources(dialog,panel,initial='all'){
 const [data,report]=await Promise.all(['./source-index.json','./source-health.json'].map(loadFile));
 const today=calendarDate(),{date,checks}=sourceChecks(report,today);
 let rows=sourceEntries(data,checks);
 const legacy=!rows.length;
 if(legacy)rows=await fallbackEntries();
 if(!rows.length)throw Error('source_directory_unavailable');
 if(!panel.isConnected||!dialog.open)return;
 const leads=legacy?[]:sourceLeads(report,rows,today),leadCounts=new Map();
 for(const l of leads)leadCounts.set(l.source.id,(leadCounts.get(l.source.id)||0)+1);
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
 const country=select(tr('全部国家或地区','All regions'),[...new Set(rows.map(s=>s.place))].sort((a,b)=>a.localeCompare(b,language)).map(p=>[p,p]));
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
  if(scope==='leads'||id==='leads')search.value=kind.value=country.value=status.value='';
  scope=id;source.value=sourceId;filter();
  if(sourceId)source.focus({preventScroll:true});
 }
 function filter(){
  const isLead=scope==='leads';
  for(const b of scopes.children)b.setAttribute('aria-pressed',String(b.dataset.scope===scope));
  search.placeholder=isLead?tr('搜索线索标题、机构或方向','Search title, source or topic'):tr('搜索机构、域名或研究方向','Search institution, domain or topic');
  search.setAttribute('aria-label',isLead?tr('搜索待查线索','Search unverified leads'):tr('查找机构或来源','Find an institution or source'));
  status.hidden=legacy||isLead;source.hidden=!isLead;
  intro.textContent=isLead?
   tr('只展示近三天报告中匹配地理关键词的线索，已排除明确过期项。受理状态待查，不计入正式岗位。','Geography keywords from reports in the last three calendar days, excluding known past deadlines. Availability is unverified. Leads do not count as listed jobs.'):
   tr('这里列出查找岗位和项目的入口，线索数不代表在招数量。','These links help you find jobs and programmes. Leads are not verified openings.');
  const criteria={q:search.value,kind:kind.value,country:country.value};
  current=isLead?matchingSources(leads,criteria).filter(l=>!source.value||l.source.id===source.value):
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
 reset.onclick=()=>{search.value=kind.value=country.value=status.value=source.value='';filter();};
 search.oninput=filter;kind.onchange=country.onchange=status.onchange=source.onchange=filter;
 prev.onclick=()=>showPage(page-1);next.onclick=()=>showPage(page+1);jump.onchange=()=>showPage(Number(jump.value));
 panel.replaceChildren(intro,notes(rows,date,legacy),scopes,fields,list);
 dialog.append(pager);filter();
 if(matchMedia('(pointer:fine)').matches)search.focus({preventScroll:true});
}

// Academic appointments and topic evidence only. This directory never establishes
// a supervision relationship, vacancy or funding award.
import {searchAliases,canonicalTerm,terms,termLabel,gisTerm} from './matching.mjs?v=20261213guide2';
export const sourceQS='https://www.topuniversities.com/university-subject-rankings/geography';
export const rankBand='51-100';
export const comparableRank=p=>p.qsYear===2026&&p.qsEvidenceUrl?
 (p.qsGeographyRank===rankBand?51:Number.isInteger(p.qsGeographyRank)&&p.qsGeographyRank>0&&p.qsGeographyRank<=50?p.qsGeographyRank:Infinity):Infinity;
export function rankLabel(p){
 return comparableRank(p)===51?'51–100':(p.qsTie?'=':'')+p.qsGeographyRank;
}
export function scopeIncludes(p,scope){
 const n=comparableRank(p);
 return scope==='50'?n<=50:scope==='band'?n===51:scope==='100'?n<=51:scope==='10'?n<=10:true;
}
export function fold(value){
 return String(value||'').normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f’'.-]/g,'').replace(/\s+/g,' ').trim();
}
export const institutionKey=s=>fold(s).replace(/^the /,'').replace(/ \([^)]+\)$/,'');
const personKey=(name,school)=>institutionKey(school)+'|'+fold(name).replace(/^(?:(?:dr|prof|professor) )+/,'');
function stableID(key){
 let hash=2166136261;
 for(const c of key)hash=Math.imul(hash^c.codePointAt(0),16777619);
 return 'person-geo-'+(hash>>>0).toString(36);
}
export const sourceWorld='https://www.topuniversities.com/qs-top-uni-wur';
export const worldRank=p=>p.qsWorldYear===2027&&p.qsWorldSource===sourceWorld&&
 Number.isInteger(p.qsWorldRank)&&p.qsWorldRank>=1&&p.qsWorldRank<=200?p.qsWorldRank:Infinity;
export function worldLabel(p){
 return Number.isFinite(worldRank(p))?(p.qsWorldTie?'=':'')+p.qsWorldRank:'';
}
export function worldIncludes(p,band){
 const n=worldRank(p);
 return band==='all'||!band||(['50','100','200'].includes(band)&&n<=Number(band));
}
export function acceptsRanks(p,world,geography){
 return worldIncludes(p,world)&&scopeIncludes(p,geography);
}

// The curated institution labels align to the geography table and legacy
// European records. Keep both rank series, names, evidence and years independent.
export function extendWorld(base,packet){
 if(packet?.year!==2027||packet.scope!=='overall'||packet.source!==sourceWorld||
    packet.schools?.length!==200)throw Error('invalid_world_release');
 const index=new Map(),english=new Map();
 for(const s of packet.schools){
  if(!Number.isInteger(s.rank)||s.rank<1||s.rank>200||!s.institution||!s.institutionZh||index.has(s.institutionZh))
   throw Error('invalid_world_school');
  index.set(s.institutionZh,s);english.set(institutionKey(s.institution),s);
 }
 const rank=s=>({qsWorldRank:s.rank,qsWorldTie:s.tied,qsWorldYear:packet.year,qsWorldSource:packet.source,
  qsWorldSchool:s.institution});
 const people=base.map(p=>{
  const s=index.get(p.institutionZh)||(!p.institutionZh&&english.get(institutionKey(p.institutionEn||p.institution)));
  if(!s)return p;
  return {...p,...rank(s),institutionZh:s.institutionZh};
 });
 return addProfiles(people,packet,rank);
}

export function extendScholars(base,packet){
 if(packet.year!==2026||packet.subject!=='Geography'||packet.schools?.length!==100)throw Error('invalid_schools');
 const schools=new Map(packet.schools.map(s=>[institutionKey(s.institution),s]));
 const rank=s=>({qsYear:2026,qsEvidenceUrl:sourceQS,qsGeographyRank:s.rank,qsTie:s.tied,qsTable:s.source});
 const people=base.map(p=>{
  const s=schools.get(institutionKey(p.institutionEn||p.institution));
  if(!s)return p;
  if(p.qsGeographyRank&&p.qsGeographyRank!==s.rank)throw Error('school_mismatch');
  return {...p,...rank(s),institutionZh:s.institutionZh,institutionEn:s.institution};
 });
 return addProfiles(people,packet,rank);
}
function addProfiles(people,packet,rank){
 const keys=new Map(people.map((p,i)=>[personKey(p.name,p.institutionEn||p.institution),i]));
 const ids=new Set(people.map(p=>p.id));
 const checked=packet.checked;
 for(const s of packet.schools){
  const {institution,institutionZh,country:countryEn,countryZh:country}=s;
  // The optional fifth field keeps topic evidence separate from a staff roster.
  for(const [name,position,subjects,homepage,topicSource] of s.people||[]){
   const key=personKey(name,institution);
   if(keys.has(key))continue;
   const id=stableID(key);
   if(ids.has(id))throw Error('duplicate_person_id');
   const topics=[...new Set((subjects||'').split(/[,，、;；]/).map(x=>x.trim()).filter(Boolean))];
   const officialUrl=homepage||s.url;
   if(!name||!officialUrl?.startsWith('https://'))throw Error('invalid_scholar');
   const rosterOnly=!homepage||s.url===homepage&&s.people.length>1&&s.people.some(x=>!x[3]);
   const evidence=[{url:officialUrl,label:rosterOnly?'院系名录':'学校官方来源',observedAt:checked}];
   if(topicSource){
    if(!topics.length||!topicSource.startsWith('https://'))throw Error('invalid_topic_source');
    evidence.push({url:topicSource,label:'研究方向',observedAt:checked});
   }
   people.push({id,name,position,institution,institutionZh,institutionEn:institution,country,countryEn,
    ...rank(s),topics,topicsEn:topics,topicSource,rosterOnly,officialUrl,verifiedAt:checked,roleDate:checked,
    roleSource:officialUrl,evidence,fromDirectory:true});
   keys.set(key,people.length-1);ids.add(id);
  }
 }
 for(const statement of packet.signals||[]){
  const index=keys.get(personKey(statement.name,statement.institution));
  if(index==null)continue;
  const texts={
   plan2027:['主页计划 2027 年招 1 名博士、2 名硕士','2027 plan for one doctoral and two master’s students'],
   phd:['主页注明接收博士生申请','Profile welcomes PhD applications'],
   graduate:['主页注明接收研究生，学位层次待核实','Graduate students welcome. Check the degree level.'],
   enquiries:['主页欢迎博士申请咨询','Prospective PhD enquiries welcome']
  }[statement.kind];
  if(!Array.isArray(texts)||!statement.url?.startsWith('https://'))continue;
  people[index]={...people[index],statement:{url:statement.url,checked,kind:statement.kind,zh:texts[0],en:texts[1]}};
 }
 return people;
}
export function scholarTopics(p,lang){
 const tags=lang==='en'&&p.topicsEn?.length?p.topicsEn:p.topics||[];
 const labels=tags.map(t=>{
  if(!searchAliases(t).length)return t;
  if(lang==='en'&&/^[a-z]/i.test(t))return t;
  if(lang!=='en'&&/^(bibliometrics|文献计量)$/i.test(t))return '文献计量';
  return termLabel(t,lang);
 });
 return [...new Set(labels.filter(Boolean))];
}
export function topicIndex(p){
 return [...new Set([...(p.topics||[]),...(p.topicsEn||[])].flatMap(t=>[t,...searchAliases(t)]).map(fold))];
}
export function scholarQuery(value){
 return [...new Set(terms(value).map(canonicalTerm))].map(term=>[term,[...new Set([term,...searchAliases(term)].map(fold))]]);
}
export function scholarHits(index,query){
 return query.filter(([key,words])=>words.some(word=>index.some(tag=>tag===word||
  (word==='gis'?gisTerm.test(tag):word.length>=3||/[\u3400-\u9fff]/.test(word)?tag.includes(word):false)
 ))).map(([key])=>key);
}
export function scholarProfile(p){
 return scholarQuery([p.topics,p.methods].filter(Boolean).join(','));
}
export function topicalArea(p){
 if(p.discipline)return p.discipline;
 const tagged=topicIndex(p).join(' ');
 if(gisTerm.test(tagged)||/遥感|地理信息|空间分析|remote sensing|geoinformatics|spatial analysis|geospatial/i.test(tagged))return '地理信息科学';
 if(/经济地理|人文地理|人口地理|城市|住房|社会地理|交通地理|urban|human geography|economic geography|migration|housing|social geography|population geography|transport geography/i.test(tagged))return '人文地理';
 if(/地貌|自然地理|气候|水文|physical geography|climatology|glaciology|geomorphology|hydrology/i.test(tagged))return '自然地理';
 return '';
}
export function relatedToSchool(p,job){
 const names=[p.institution,p.institutionEn,p.institutionZh,p.qsWorldSchool].filter(Boolean).map(institutionKey);
 return [job.institution,job.institutionEn].some(n=>n&&names.includes(institutionKey(n)));
}

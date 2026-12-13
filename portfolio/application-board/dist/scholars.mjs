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
const institutionKey=s=>fold(s).replace(/^the /,'').replace(/ \([^)]+\)$/,'');
const personKey=(name,school)=>institutionKey(school)+'|'+fold(name).replace(/^(?:(?:dr|prof|professor) )+/,'');
function stableID(key){
 let hash=2166136261;
 for(const c of key)hash=Math.imul(hash^c.codePointAt(0),16777619);
 return 'person-geo-'+(hash>>>0).toString(36);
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
 const keys=new Map(people.map((p,i)=>[personKey(p.name,p.institutionEn||p.institution),i]));
 const ids=new Set(people.map(p=>p.id));
 const checked=packet.checked;
 for(const s of packet.schools){
  const {institution,institutionZh,country:countryEn,countryZh:country}=s;
  for(const [name,position,subjects,homepage] of s.people||[]){
   const key=personKey(name,institution);
   if(keys.has(key))continue;
   const id=stableID(key);
   if(ids.has(id))throw Error('duplicate_person_id');
   const topics=[...new Set((subjects||'').split(/[,，、;；]/).map(x=>x.trim()).filter(Boolean))];
   const officialUrl=homepage||s.url;
   if(!name||!officialUrl?.startsWith('https://'))throw Error('invalid_scholar');
   const rosterOnly=!homepage||s.url===homepage&&s.people.length>1&&s.people.some(x=>!x[3]);
   const evidence=[{url:officialUrl,label:rosterOnly?'院系名录':'学校官方来源',observedAt:checked}];
   people.push({id,name,position,institution,institutionZh,institutionEn:institution,country,countryEn,
    ...rank(s),topics,topicsEn:topics,rosterOnly,officialUrl,verifiedAt:checked,roleDate:checked,
    roleSource:officialUrl,evidence,fromDirectory:true});
   keys.set(key,people.length-1);ids.add(id);
  }
 }
 for(const statement of packet.signals||[]){
  const index=keys.get(personKey(statement.name,statement.institution));
  if(index==null)continue;
  const plan=statement.kind==='plan2027';
  people[index]={...people[index],statement:{url:statement.url,checked,
    zh:plan?'主页计划 2027 年招 1 名博士、2 名硕士':'校方主页标注接收博士生',
    en:plan?'2027 plan for one doctoral and two master’s students':'University profile indicates interest in PhD students'}};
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
 const names=[p.institution,p.institutionEn,p.institutionZh].filter(Boolean).map(institutionKey);
 return [job.institution,job.institutionEn].some(n=>n&&names.includes(institutionKey(n)));
}

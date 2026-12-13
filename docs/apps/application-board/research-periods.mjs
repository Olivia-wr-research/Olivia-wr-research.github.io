// Counts refer to dated entries from a single public list, never to the curated readings.
const https=s=>{try{return new URL(s).protocol==='https:';}catch{return false;}};
const validTags=a=>Array.isArray(a)&&a.every(t=>typeof t==='string'&&t.trim());
export function attachPeriods(people,file){
 if(file?.start!==2022||file.end!==2026||!Array.isArray(file.records)||!/^2026-\d\d-\d\d$/.test(file.checked))throw Error('invalid_periods');
 const records=new Map();
 for(const r of file.records){
  if(!r?.id||!https(r.source)||!Array.isArray(r.annual)||r.annual.length!==5||
    !r.annual.every(n=>Number.isSafeInteger(n)&&n>=0)||!r.annual.some(Boolean)||
    !validTags(r.recent)||!validTags(r.earlier)||Boolean(r.recent.length)!==r.annual.slice(2).some(Boolean)||
    (r.earlier.length&&!r.annual.slice(0,2).some(Boolean))||
    (r.background&&(!validTags(r.background)||!https(r.background[2]))))throw Error('invalid_period_record');
  if(records.has(r.id))throw Error('duplicate_period_record');
  records.set(r.id,r);
 }
 return people.map(p=>{
  const r=records.get(p.id);
  return r&&p.name===r.name?{...p,period:{...r,checked:file.checked}}:p;
 });
}
export function periodRows(r){
 const tags=[...new Set([...(r?.recent||[]).slice(0,2),...r?.earlier||[],...r?.recent||[]])];
 return [3,5].map(size=>({
  size,start:2027-size,end:2026,
  count:r?.annual.slice(-size).reduce((a,b)=>a+b,0)||null,
  tags:size===3?r?.recent||[]:r?.five||tags.slice(0,4)
 }));
}
// Only request public bibliographic metadata when a reader asks for it.
// A name alone is insufficient: require a unique full name + institutional match.
const normalized=s=>String(s||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
export function identify(p,authors){
 const schools=[p.institutionEn,p.institution,p.qsWorldSchool].filter(Boolean)
  .flatMap(s=>[normalized(s),normalized(s.replace(/\s*\([^)]*\)\s*$/,''))]).filter(s=>s.length>=5);
 const matches=authors.filter(a=>/^https:\/\/openalex.org\/A\d+$/.test(a.id)&&(
  p.externalIds?.orcid?a.orcid==='https://orcid.org/'+p.externalIds.orcid:
  normalized(a.display_name)===normalized(p.name)&&
  [...a.last_known_institutions||[],...(a.affiliations||[]).map(v=>v.institution)]
  .some(i=>schools.includes(normalized(i?.display_name)))));
 if(matches.length!==1)throw Error('identity');
 return matches[0].id;
}
export function summarizeWorks(works,source){
 const seen=new Set(),annual=[0,0,0,0,0],topics=[new Map(),new Map()];
 for(const w of works){
  const year=w.publication_year;
  if(!Number.isInteger(year)||year<2022||year>2026||!w.id)throw Error('incomplete');
  const key=(w.doi||w.id).toLowerCase();
  if(seen.has(key))continue;
  seen.add(key);annual[year-2022]++;
  const label=w.primary_topic?.display_name;
  if(!label)continue;
  for(const m of year>=2024?topics:[topics[1]])m.set(label,(m.get(label)||0)+1);
 }
 if(!seen.size)throw Error('empty');
 const top=m=>Array.from(m).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,3).map(x=>x[0]);
 return {annual,recent:top(topics[0]),five:top(topics[1]),source,scope:'openalex',checked:new Date().toISOString().slice(0,10)};
}
export async function lookupPeriods(p,request=fetch){
 async function get(path,args){
  const res=await request('https://api.openalex.org/'+path+'?'+new URLSearchParams(args),
    {referrerPolicy:'no-referrer',credentials:'omit',signal:AbortSignal.timeout(12000)});
  if(!res.ok)throw Error(res.status===429?'limit':'unavailable');
  const data=await res.json();
  if(!Array.isArray(data.results)||!Number.isSafeInteger(data.meta?.count))throw Error('incomplete');
  return data;
 }
 // Both public profiles report the same ORCID as of 2026-12-13:
 // https://research.cuhk.edu.hk/en/persons/mei-po-kwan/
 // https://openalex.org/authors/A5009185228
 const known=p.id==='person-cuhk-mei-po-kwan'&&p.name==='Mei-Po Kwan'&&p.externalIds?.orcid==='0000-0001-8602-9258';
 const authors=known?null:await get('authors',{...(p.externalIds?.orcid?{filter:'orcid:'+p.externalIds.orcid}:{search:p.name}),
  select:'id,display_name,orcid,last_known_institutions,affiliations',per_page:100});
 if(authors&&authors.meta.count!==authors.results.length)throw Error('identity');
 const source=known?'https://openalex.org/A5009185228':identify(p,authors.results),all=[];
 let total;
 for(let i=0;i<10;i++){
  const page=await get('works',{filter:'author.id:'+source.split('/').pop()+',publication_year:2022-2026,type:article|review,primary_location.source.type:journal,is_retracted:false',
    select:'id,doi,publication_year,primary_topic',per_page:100,page:i+1,sort:'publication_date:desc'});
  total??=page.meta.count;
  if(total!==page.meta.count)throw Error('incomplete');
  all.push(...page.results);
  if(all.length===total&&new Set(all.map(w=>w.id)).size===total)return summarizeWorks(all,source);
  if(!page.results.length||all.length>total)break;
 }
 throw Error('incomplete');
}

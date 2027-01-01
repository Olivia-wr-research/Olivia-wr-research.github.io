import {countryTerm,gisTerm,searchAliases} from './matching.mjs?v=20261213qa';
import {levelOf,regionOf} from './geography-filters.mjs?v=20261229cn';
import {fundingKinds,sourceName} from './opportunity.mjs?v=20261229cn';
import {fieldForLanguage} from './i18n.mjs?v=product-ready-20261106';

const fold=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
const indices=new WeakMap();
export function searchText(j){
 if(indices.has(j))return indices.get(j);
 const parts=['title','institution','summary','country','city','field','researchTasks','department','supervisor']
  .flatMap(k=>[j[k],j[k+'En'],fieldForLanguage(j,k,'zh'),fieldForLanguage(j,k,'en')]);
 if(j.mainlandNotice)parts.push(j.requirements,j.requirementsEn,j.contractNature,j.contractNatureEn,({assistant:'科研助理 研究助理 Research assistant',postdoc:'博士后 Postdoc',industry:'企业岗位 Industry',internship:'企业实习 Internship'})[j.type]||'');
 const s=fold([...parts,j.short,j.type,sourceName(j),...j.topics||[],...j.methods||[],...j.analysisKeywords||[]].join(' '));
 indices.set(j,s);return s;
}

// Use the filters' definitions. A mention of a doctorate in a job description
// does not turn a postdoc or a teaching role into doctoral study.
const facets=new Map();
function add(words,test){for(const word of words)facets.set(word,test);}
add(['欧洲','europe','european'],j=>regionOf(j)==='europe');
add(['东亚','east asia'],j=>regionOf(j)==='easia');
add(['美洲','americas'],j=>regionOf(j)==='americas');
add(['东南亚','southeast asia'],j=>regionOf(j)==='seasia');
add(['大洋洲','oceania'],j=>regionOf(j)==='oceania');
add(['博士','博士生','博士项目','博士研究岗位','博士岗位','phd','ph.d.','ph.d','dphil','doctorate','doctoral'],j=>levelOf(j)==='phd');
add(['博士后','博后','postdoc','postdoctoral','post-doc','post-doctoral'],j=>levelOf(j)==='postdoc');
add(['硕士','硕士项目','msc','master','masters',"master's",'master’s'],j=>levelOf(j)==='masters');
add(['教职','faculty'],j=>levelOf(j)==='faculty');
add(['科研岗位','研究岗位'],j=>levelOf(j)==='research');
add(['雇佣制','受薪','带薪','岗位制','salaried'],j=>fundingKinds(j).includes('employment'));
add(['奖学金','scholarship','scholarships'],j=>fundingKinds(j).includes('scholarship'));
add(['津贴','stipend','stipends'],j=>fundingKinds(j).includes('stipend'));

const compact=[...facets.keys()].filter(term=>/^[\u3400-\u9fff]+$/.test(term)).sort((a,b)=>b.length-a.length);
function splitCompact(word){
 // Leave ordinary text intact. Split adjacent Chinese facets at word edges,
 // longest first, so 博士后 is never consumed as 博士.
 const fields=[];
 while(word&&!facets.has(word)&&!countryTerm(word)){
  const affix=compact.find(k=>word.endsWith(k)||word.startsWith(k));
  if(!affix)break;
  fields.push(affix);
  word=word.endsWith(affix)?word.slice(0,-affix.length):word.slice(affix.length);
 }
 if(fields.length&&word){
  for(const length of [4,3,2]){
   const prefix=word.slice(0,length);
   if(word.length>length&&/^[\u3400-\u9fff]+$/.test(prefix)&&countryTerm(prefix)){
    fields.push(prefix);word=word.slice(length);break;
   }
  }
 }
 if(word)fields.push(word);
 return fields;
}
function queryParts(q){
 const terms=[];
 for(const segment of q.split(/[,，、;；]+/)){
  const words=segment.trim().split(/\s+/).filter(Boolean);
  for(let i=0;i<words.length;){
   // Preserve bilingual phrases such as "human geography" inside a longer query.
   let n=Math.min(5,words.length-i);
   for(;n>1;n--){
    const phrase=words.slice(i,i+n).join(' ');
    if(facets.has(phrase)||searchAliases(phrase).length)break;
   }
   const term=words.slice(i,i+n).join(' ');
   terms.push(...(n===1?splitCompact(term):[term]));i+=n;
  }
 }
 return terms;
}

function literal(word){
 if(word==='gis')return s=>gisTerm.test(s);
 if(word==='city')return s=>/\bcity\b/.test(s);
 if(/^[a-z]{1,2}$/.test(word)){
  const re=new RegExp('\\b'+word+'\\b');
  return s=>re.test(s);
 }
 return s=>s.includes(word);
}
function condition(term){
 if(facets.has(term))return facets.get(term);
 const country=countryTerm(term);
 if(country)return j=>countryTerm(j.country)===country||countryTerm(j.countryEn)===country;
 const tests=[...new Set([term,...searchAliases(term)].map(fold))].map(literal);
 return j=>{
  const s=searchText(j);
  return tests.some(test=>test(s));
 };
}
export function queryFor(input){
 const q=fold(input);
 if(!q)return ()=>true;
 const checks=[...new Set(queryParts(q))].map(condition);
 // A pasted title can name another country as a study site, e.g. a Dutch
 // postdoc studying Portugal. The complete title still identifies that record.
 return job=>checks.length>0&&(checks.every(check=>check(job))||
  (checks.length>1&&(fold(job.title)===q||fold(job.titleEn)===q)));
}

import {opportunityState} from './opportunity.mjs?v=public-copy-20261107';
// Subscription preference preview. Email registration is served by the private backend.
const root=document.querySelector('#subscription-preferences');
if(root){
 const $=selector=>root.querySelector(selector);
 const fields=['institution','country','direction'];
 const status=$('[role=status]');
 const rules=[];
 const say=(zh,en)=>{status.textContent=document.documentElement.lang==='en'?en:zh;};
 const normalize=value=>value.trim().replace(/\s+/g,' ').toLowerCase();
 const list=$('ol');
 function render(){
  list.replaceChildren();
  rules.forEach((rule,index)=>{
   const line=document.createElement('li');
   line.textContent=Object.values(rule).map(options=>options.join(' / ')).join(' · ')+' ';
   const remove=document.createElement('button');
   remove.type='button';remove.textContent='移除';
   remove.addEventListener('click',()=>{rules.splice(index,1);render();});
   line.append(remove);list.append(line);
  });
 }
 $('[data-add]').addEventListener('click',()=>{
  const rule=Object.fromEntries(fields.map(key=>[key,normalize($('[name='+key+']').value)])
   .filter(([,value])=>value).map(([key,value])=>[key,[value]]));
  if(!Object.keys(rule).length){say('请填写至少一项筛选条件。','Enter at least one filter.');return;}
  if(Object.values(rule).some(([value])=>Array.from(value).length>150)){say('每项条件最多 150 字符。','Each filter can contain up to 150 characters.');return;}
  if(rules.length>=20){say('最多 20 条规则。','You can add up to 20 rules.');return;}
  if(!rules.some(previous=>JSON.stringify(previous)===JSON.stringify(rule)))rules.push(rule);
  for(const key of fields)$('[name='+key+']').value='';
  say('同一条内需同时满足条件，多条规则满足任意一条即可。','All filters in one rule must match. An opportunity can match any saved rule.');
  render();
 });
 $('[data-preview]').addEventListener('click',async()=>{
  if(!rules.length){say('请先添加订阅规则。','Add a subscription rule first.');return;}
  try{
   const response=await fetch('./public-dataset.json');
   if(!response.ok)throw Error('dataset');
   const data=await response.json();
   if(data.format!=='terrafar-public-dataset-v1')throw Error('format');
   const keys={institution:['institution','institutionEn'],country:['country','countryEn'],direction:['field','fieldEn','topics']};
   const matched=new Set();
   for(const record of data.records){
    if(record.releaseStatus!=='verified_open'||!opportunityState(record).eligibleForOpenRecommendation)continue;
    if(rules.some(rule=>Object.entries(rule).every(([key,options])=>
     keys[key].flatMap(field=>record[field]||[]).some(candidate=>
      typeof candidate==='string'&&options.includes(normalize(candidate))))))matched.add(record.id);
   }
   say('当前有 '+matched.size+' 条符合规则的公开机会。每日邮件服务尚未启用。',
       matched.size+' public opportunities match your rules. Daily email delivery is not enabled.');
  }catch{say('暂时无法读取公开数据，请稍后再试。','The public catalog is unavailable. Try again later.');}
 });
}

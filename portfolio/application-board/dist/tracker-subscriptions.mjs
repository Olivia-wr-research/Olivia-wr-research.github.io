// Subscription preference preview. Email registration is served by the private backend.
const root=document.querySelector('#subscription-preferences');
if(root){
 const $=selector=>root.querySelector(selector);
 const fields=['institution','country','direction'];
 const status=$('[role=status]');
 const rules=[];
 const normalize=value=>value.trim().replace(/\s+/g,' ').toLowerCase();
 const list=$('ol');
 function render(){
  list.replaceChildren();
  rules.forEach((rule,index)=>{
   const line=document.createElement('li');
   line.textContent=Object.values(rule).join(' · ')+' ';
   const remove=document.createElement('button');
   remove.type='button';remove.textContent='移除';
   remove.addEventListener('click',()=>{rules.splice(index,1);render();});
   line.append(remove);list.append(line);
  });
 }
 $('[data-add]').addEventListener('click',()=>{
  const rule=Object.fromEntries(fields.map(key=>[key,normalize($('[name='+key+']').value)])
   .filter(([,value])=>value));
  if(!Object.keys(rule).length){status.textContent='请填写至少一项筛选条件。';return;}
  if(rules.length>=20){status.textContent='最多 20 条规则。';return;}
  if(!rules.some(previous=>JSON.stringify(previous)===JSON.stringify(rule)))rules.push(rule);
  for(const key of fields)$('[name='+key+']').value='';
  status.textContent='同一条内需同时满足条件，多条规则满足任意一条即可。';
  render();
 });
 $('[data-preview]').addEventListener('click',async()=>{
  if(!rules.length){status.textContent='请先添加订阅规则。';return;}
  try{
   const response=await fetch('./public-dataset.json');
   if(!response.ok)throw Error('dataset');
   const data=await response.json();
   if(data.format!=='terrafar-public-dataset-v1')throw Error('format');
   const keys={institution:['institution','institutionEn'],country:['country','countryEn'],direction:['field','fieldEn','topics']};
   const matched=new Set();
   for(const record of data.records){
    if(record.releaseStatus!=='verified_open'||record.currentOpenStatus!=='open')continue;
    if(rules.some(rule=>Object.entries(rule).every(([key,value])=>
     keys[key].flatMap(field=>record[field]||[]).some(candidate=>
      typeof candidate==='string'&&normalize(candidate)===value))))matched.add(record.id);
   }
   status.textContent='当前公开数据版本中有 '+matched.size+' 条符合规则的记录。每日邮件服务尚未启用。';
  }catch{status.textContent='暂时无法读取公开数据，请稍后再试。';}
 });
}

import {opportunityState} from './opportunity.mjs?v=public-copy-20261107';
// Subscription preference preview. Email registration is served by the private backend.
const root=document.querySelector('#subscription-preferences');
if(root){
 const $=selector=>root.querySelector(selector);
 const fields=['institution','country','direction'];
 const type=$('[name=type]');
 const status=$('[role=status]');
 const rules=[];
 let message=['',''];
 const say=(zh,en)=>{
  message=[zh,en];
  status.textContent=document.documentElement.lang==='en'?en:zh;
 };
 const normalize=value=>value.normalize('NFC').trim().replace(/\s+/g,' ').toLowerCase();
 const list=$('ol');
 const form=$('[data-subscribe]');
 let endpoint;
 if(root.dataset.subscriptionEndpoint){
  try{
   const candidate=new URL(root.dataset.subscriptionEndpoint);
   if(candidate.protocol==='https:'&&!candidate.username&&!candidate.password
    &&candidate.pathname==='/subscription'&&!candidate.search&&!candidate.hash)endpoint=candidate.href;
  }catch{}
 }
 if(endpoint&&form){
  const email=form.elements.namedItem('email');
  const submit=form.querySelector('[type=submit]');
  form.hidden=false;
  email.disabled=false;
  submit.disabled=false;
  form.addEventListener('submit',async event=>{
   event.preventDefault();
   if(submit.disabled)return;
   if(!rules.length){say('请先添加订阅规则。','Add a subscription rule first.');return;}
   submit.disabled=true;
   try{
    const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
     body:JSON.stringify({email:email.value.trim(),rules}),credentials:'omit',redirect:'error'});
    if(response.status!==202||(await response.json()).status!=='confirmation_requested')throw Error('registration');
    email.value='';
    say('请到邮箱确认。新规则确认后会追加到该邮箱已有订阅。',
        'Check your inbox. Confirmed new rules will be added to this email’s existing subscriptions.');
   }catch{
    say('暂时无法登记，请稍后再试。','Registration is unavailable. Try again later.');
   }finally{submit.disabled=false;}
  });
 }

 function render(){
  list.replaceChildren();
  rules.forEach((rule,index)=>{
   const line=document.createElement('li');
   line.textContent=Object.entries(rule).map(([key,options])=>key==='type'
    ?[...type.options].find(option=>option.value===options.join('|'))?.textContent||options.join(' / ')
    :options.join(' / ')).join(' · ')+' ';
   const remove=document.createElement('button');
   remove.type='button';remove.textContent=document.documentElement.lang==='en'?'Remove':'移除';
   remove.addEventListener('click',()=>{rules.splice(index,1);say('','');render();});
   line.append(remove);list.append(line);
  });
 }
 document.addEventListener('tracker-language',()=>{render();say(...message);});
 $('[data-add]').addEventListener('click',()=>{
  const rule=Object.fromEntries(fields.map(key=>[key,normalize($('[name='+key+']').value)])
   .filter(([,value])=>value).map(([key,value])=>[key,[value]]));
  if(type.value)rule.type=type.value.split('|');
  if(!Object.keys(rule).length){say('请填写至少一项筛选条件。','Enter at least one filter.');return;}
  if(Object.values(rule).some(([value])=>Array.from(value).length>150)){say('每项条件最多 150 字符。','Each filter can contain up to 150 characters.');return;}
  if(rules.length>=20){say('最多 20 条规则。','You can add up to 20 rules.');return;}
  if(rules.some(previous=>JSON.stringify(previous)===JSON.stringify(rule))){
   say('已有相同规则。','That rule already exists.');return;
  }
  rules.push(rule);
  for(const key of fields)$('[name='+key+']').value='';
  type.value='';
  say('同一条内需同时满足条件，多条规则满足任意一条即可。','All filters in one rule must match. An opportunity can match any saved rule.');
  render();
 });
 $('[data-preview]').addEventListener('click',async()=>{
  if(!rules.length){say('请先添加订阅规则。','Add a subscription rule first.');return;}
  const snapshot=JSON.stringify(rules);
  say('正在读取公开数据…','Loading the public catalog…');
  $('[data-preview]').disabled=true;
  try{
   const response=await fetch('./public-dataset.json');
   if(!response.ok)throw Error('dataset');
   const data=await response.json();
   if(snapshot!==JSON.stringify(rules))return;
   if(data.format!=='terrafar-public-dataset-v1')throw Error('format');
   const keys={institution:['institution','institutionEn'],country:['country','countryEn'],direction:['field','fieldEn','topics','analysisKeywords'],type:['type']};
   const matched=new Set();
   for(const record of data.records){
    if(record.releaseStatus!=='verified_open'||!opportunityState(record).eligibleForOpenRecommendation)continue;
    if(rules.some(rule=>Object.entries(rule).every(([key,options])=>
     keys[key].flatMap(field=>record[field]||[]).some(candidate=>
      typeof candidate==='string'&&options.includes(normalize(candidate))))))matched.add(record.id);
   }
   say('当前有 '+matched.size+' 条符合规则的公开机会。'+(endpoint?'':'每日邮件服务尚未启用。'),
       matched.size+' public opportunities match your rules.'+(endpoint?'':' Daily email delivery is not enabled.'));
  }catch{if(snapshot===JSON.stringify(rules))say('暂时无法读取公开数据，请稍后再试。','The public catalog is unavailable. Try again later.');}
  finally{$('[data-preview]').disabled=false;}
 });
}

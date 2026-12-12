const patterns = {
  research:/研究任务|研究方向|摘要|research|urban|climate|geography/i,
  methods:/方法|分析|访谈|技能|Python|GIS|coding|interview|skills|methods|programming/i,
  degree:/硕士|博士学位|学位|学历|master|\bmsc\b|doctoral degree|\bphd degree\b|degree/i,
  materials:/材料|提交|推荐信|研究计划|简历|shortlist|transcript|proposal|references|curriculum vitae|\bcv\b/i,
  logistics:/语言|国籍|到岗|工作许可|英语|德语|法语|荷兰语|西班牙语|雅思|托福|IELTS|TOEFL|\b(?:English|French|German|Dutch|Spanish)\b|visa|citizenship|right to work|relocation/i
};
export const axes = Object.keys(patterns);
const hard = /必须|必需|须具备|最低要求|required|essential|must have|minimum/i;
// A keyword in an explicit denial cannot count as positive evidence. For
// mixed sentences we keep the excerpt visible and leave the judgment open.
const absence = /没有|不具备|不(?:会|懂|熟悉|掌握|擅长|符合)|从未|不曾|尚未|还未|未(?:曾|有|做过|获得|取得|达到|完成|使用|用过|接触|掌握|学过|学习|参加|考过|毕业)|缺乏|缺少|欠缺|(?:^|[\s，,：:])无(?:任何|相关|实际|独立)?(?:经验|经历|基础|学位|技能|[A-Za-z])|无经验|\b(?:no|not|never|without|lack(?:s|ed|ing)?|cannot|unable)\b|n['’]t\b/i;
const futureOnly = /(?:计划|希望|打算|准备|想要)(?:去|开始)?(?:学习|学会|掌握|申请|攻读|考取)|\b(?:plan|planning|hope|hoping|want|aim|intend|would like) to (?:learn|study|pursue|earn|obtain|take)\b/i;
const unconfirmed = line => absence.test(line) || futureOnly.test(line);
// The directory supplies these editorial prompts when a field has no
// confirmed detail. Do not treat them as conditions or requested documents.
const hints = [
  /^(?:未单独核验(?:，请查看申请要求)?|未核实(?:，请查看官方要求)?|本次项目页未核实语言分数|项目介绍未说明，请查看当期招生要求|官方页面未说明|(?:当前项目)?概览未列统一语言门槛|具体招聘公告另列语言条件|核对官方语言条件及豁免|具体语言(?:标准及豁免请查当期要求|门槛及豁免须查校方当期要求)|按官方语言要求及豁免规则核对|详见官方要求|需按学院入学要求页确认|须按官方招生页核对学历及导师要求|完整材料清单尚待核实|按(?:项目|所选学位的)官方申请清单准备)$/,
  /^(?:Check the entry requirements and official notice|Not separately verified|Language scores not verified from this programme page|Not stated on the official (?:programme page checked|page)|Check (?:current (?:university )?language thresholds and exemptions|official language (?:requirements\/exemptions|and exemption rules)|official academic and supervision requirements)|Not verified(?:; consult official requirements)?|See official requirements|No universal language threshold (?:specified|stated) in the (?:programme )?overview|Confirm against the School['’]s admission requirements|Language conditions must be checked in the specific vacancy|Complete document checklist not yet verified|Follow the (?:official programme document|selected degree['’]s official) checklist)$/i
];
export function isCatalogueHint(line) {
  const value=line.trim().replace(/^(?:语言(?:要求)?|材料|申请资格|Language|Documents|Requirements)\s*[:：]\s*/i,'').replace(/[。.]+$/,'');
  return hints.some(pattern=>pattern.test(value));
}
function meaningful(job){
  return Object.fromEntries(Object.entries(job).filter(([,line])=>!isCatalogueHint(line)));
}
const stageWords = /初筛后|入围后|仅限入围者|申请时|提交时|if shortlisted|after shortlisting|at the time of application|by application deadline/i;
const statuses = new Set(['supported','partial','missing','conflict','unknown']);

export function evidence(text, prefix) {
  if(prefix==='J')text=text.split(/\n+/).filter(line=>!isCatalogueHint(line)).join('\n');
  return Object.fromEntries(text.split(/\n+|(?<=[。！？；;])\s*|(?<=[.!?])\s+(?=[A-Z])/)
    .map(line=>line.trim()).filter(Boolean).slice(0,150).map((line,index)=>[prefix+(index+1),line]));
}

export function baseline(job, cv) {
  const items = [];
  const materials = [];
  for (const [job_id, line] of Object.entries(meaningful(job))) {
    const categories = axes.filter(axis => patterns[axis].test(line));
    // A single sentence can require both a degree and a technical skill.
    const selected=categories.filter(axis=>axis!=='research');
    if(!selected.length&&categories.length)selected.push('research');
    if(!selected.length&&hard.test(line))selected.push('logistics');
    for (const axis of selected) {
      const content=line.replace(/^(?:语言(?:要求)?|材料|申请资格|摘要|Language|Documents|Requirements|Summary)\s*[:：]\s*/i,'');
      const atom=patterns[axis].exec(content)?.[0];
      const matches=atom?Object.keys(cv).filter(id=>cv[id].toLowerCase().includes(atom.toLowerCase())):[];
      const cv_id=matches.find(id=>!unconfirmed(cv[id]))||matches[0];
      const status=cv_id?(unconfirmed(cv[cv_id])?'unknown':'partial'):hard.test(line)?'missing':'unknown';
      items.push({axis,job_id,cv_id,status});
    }
    if(patterns.materials.test(line)) materials.push({job_id,name:line,stage:stageWords.exec(line)?.[0]});
  }
  return {items,materials,angles:[]};
}

export function forModel(job, cv) {
  function shorten(entries, limit){
    const kept=[];
    let remaining=limit;
    for(const [id,line] of entries){
      if(remaining<80)break;
      const part=line.slice(0,Math.min(145,remaining-12));
      kept.push([id,part]);
      remaining-=part.length+12;
    }
    return Object.fromEntries(kept);
  }
  const jobRows=Object.entries(meaningful(job));
  const relevant=jobRows.filter(([,line])=>hard.test(line)||axes.some(key=>patterns[key].test(line)));
  relevant.sort(([,a],[,b])=>Number(hard.test(b))-Number(hard.test(a)));
  return {job:shorten(relevant.length?relevant:jobRows,1350),cv:shorten(Object.entries(cv),1100)};
}

function records(value) {return Array.isArray(value)?value.filter(item=>item && typeof item==='object'):[];}
export function validate(result, job, cv) {
  job=meaningful(job);
  const requirements=[], materials=[], angles=[];
  const covered=new Set(), seen=new Set();
  for (const row of records(result?.items).slice(0,35)) {
    const {job_id,cv_id,axis}=row;
    if (!Object.hasOwn(job,job_id)||!axes.includes(axis)||seen.has(axis+job_id)) continue;
    const c=Object.hasOwn(cv,cv_id)?cv[cv_id]:'';
    let state=statuses.has(row.status)?row.status:'unknown';
    if (!c&&['supported','partial','conflict'].includes(state)) state='unknown';
    if(c&&unconfirmed(c)&&['supported','partial'].includes(state)) state='unknown';
    if(c&&state==='conflict'&&!absence.test(c)) state='unknown';
    if(!hard.test(job[job_id])&&state==='missing') state='unknown';
    seen.add(axis+job_id);covered.add(job_id);
    requirements.push({axis,status:state,job:job[job_id],cv:c});
  }
  for(const row of records(result?.materials).slice(0,25)){
    if(!Object.hasOwn(job,row.job_id)||!patterns.materials.test(job[row.job_id]))continue;
    const source=job[row.job_id], stage=stageWords.exec(source)?.[0];
    materials.push({source,stage});
  }
  for(const [id,line] of Object.entries(job)){
    if(patterns.materials.test(line)&&!materials.some(item=>item.source===line))materials.push({source:line,stage:stageWords.exec(line)?.[0]});
  }
  for(const item of records(result?.angles).slice(0,8)){
    if(!['contact','proposal'].includes(item.kind)||!Object.hasOwn(job,item.job_id)||!Object.hasOwn(cv,item.cv_id)||unconfirmed(cv[item.cv_id]))continue;
    if(typeof item.idea==='string'&&item.idea.trim()&&!angles.some(row=>row.kind===item.kind)){
      angles.push({kind:item.kind,idea:item.idea.trim().slice(0,400),job:job[item.job_id],cv:cv[item.cv_id]});
    }
  }
  return {requirements,materials,angles,uncovered:Object.entries(job).filter(([id,line])=>hard.test(line)&&!covered.has(id)).map(([,line])=>line)};
}

export function coverage(result) {
  return axes.map(axis=>{
    const rows=result.requirements.filter(r=>r.axis===axis);
    return rows.length?100*rows.reduce((sum,row)=>sum+({supported:1,partial:.5}[row.status]||0),0)/rows.length:null;
  });
}

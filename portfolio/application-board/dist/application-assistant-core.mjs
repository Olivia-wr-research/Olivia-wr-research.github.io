const patterns = {
  research:/研究任务|研究方向|摘要|research|urban|climate|geography/i,
  methods:/方法|分析|访谈|技能|Python|GIS|coding|interview|skills|methods|programming/i,
  degree:/硕士|博士学位|学位|学历|master|\bmsc\b|doctoral degree|\bphd degree\b|degree/i,
  materials:/材料|提交|推荐信|研究计划|简历|shortlist|transcript|proposal|references|curriculum vitae|\bcv\b/i,
  logistics:/语言|国籍|到岗|工作许可|英语|IELTS|TOEFL|visa|citizenship|right to work|relocation/i
};
export const axes = Object.keys(patterns);
const hard = /必须|必需|须具备|最低要求|required|essential|must have|minimum/i;
const absence = /没有|不具备|未做过|从未|不曾|未获得|no experience|never|do not have|not completed/i;
const stageWords = /初筛后|入围后|仅限入围者|申请时|提交时|if shortlisted|after shortlisting|at the time of application|by application deadline/i;
const statuses = new Set(['supported','partial','missing','conflict','unknown']);

export function evidence(text, prefix) {
  return Object.fromEntries(text.split(/\n+|(?<=[。！？；;])\s*|(?<=[.!?])\s+(?=[A-Z])/)
    .map(line=>line.trim()).filter(Boolean).slice(0,150).map((line,index)=>[prefix+(index+1),line]));
}

export function baseline(job, cv) {
  const items = [];
  const materials = [];
  for (const [job_id, line] of Object.entries(job)) {
    const categories = axes.filter(axis => patterns[axis].test(line));
    const primary = categories.find(axis=>axis!=='research') || categories[0];
    if (primary || hard.test(line)) {
      const axis = primary || 'logistics';
      const atom = patterns[axis].exec(line)?.[0];
      const cv_id = atom && Object.keys(cv).find(id=>cv[id].toLowerCase().includes(atom.toLowerCase()));
      items.push({axis,job_id,cv_id,status:cv_id?'partial':hard.test(line)?'missing':'unknown'});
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
  const jobRows=Object.entries(job);
  const relevant=jobRows.filter(([,line])=>hard.test(line)||axes.some(key=>patterns[key].test(line)));
  relevant.sort(([,a],[,b])=>Number(hard.test(b))-Number(hard.test(a)));
  return {job:shorten(relevant.length?relevant:jobRows,1350),cv:shorten(Object.entries(cv),1100)};
}

function records(value) {return Array.isArray(value)?value.filter(item=>item && typeof item==='object'):[];}
export function validate(result, job, cv) {
  const requirements=[], materials=[], angles=[];
  const covered=new Set(), seen=new Set();
  for (const row of records(result?.items).slice(0,35)) {
    const {job_id,cv_id,axis}=row;
    if (!Object.hasOwn(job,job_id)||!axes.includes(axis)||seen.has(axis+job_id)) continue;
    const c=Object.hasOwn(cv,cv_id)?cv[cv_id]:'';
    let state=statuses.has(row.status)?row.status:'unknown';
    if (!c&&['supported','partial','conflict'].includes(state)) state='unknown';
    if(c&&absence.test(c)&&state==='supported') state='unknown';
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
    if(!['contact','proposal'].includes(item.kind)||!Object.hasOwn(job,item.job_id)||!Object.hasOwn(cv,item.cv_id))continue;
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

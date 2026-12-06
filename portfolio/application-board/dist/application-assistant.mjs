import {axes,evidence,baseline,forModel,validate,coverage} from './application-assistant-core.mjs';

const $ = id=>document.getElementById(id);
const english = new URLSearchParams(location.search).get('lang')==='en';
const tr=(zh,en)=>english?en:zh;
const labels = [tr('研究方向','Research'),tr('方法技能','Methods'),tr('学历证据','Degree'),tr('材料准备','Materials'),tr('语言及到岗','Logistics')];
const statuses = {supported:tr('找到直接证据','Direct evidence'),partial:tr('请核对证据是否充分','Check related evidence'),
  missing:tr('需补充证据','Evidence needed'),conflict:tr('需核对冲突','Check conflicting evidence'),unknown:tr('待确认','Needs review')};

for(const [id,zh,en] of [
  ['back','返回远境','Back to TERRAFAR'],['title','申请准备助手','Application assistant'],
  ['privacy','简历和分析在当前浏览器中处理。AI 模式首次使用需要下载模型，并依赖设备的 WebGPU 支持。','Your CV and analysis stay in this browser. AI mode downloads its model on first use and requires WebGPU.'],
  ['source','查看官方来源','Official source'],['snapshot-note','以下是目录摘录。可以粘贴官方公告全文补充最新条件。','This is a directory excerpt. Paste the official announcement to check the latest conditions.'],
  ['job-label','岗位公告','Announcement'],['cv-label','简历文字或研究方向','CV text or research interests'],
  ['file-label','或读取本机 PDF / TXT','Or read a local PDF or TXT'],
  ['rules','整理条件','Organize requirements'],['ai','运行浏览器 AI','Run browser AI'],
  ['demo','载入测试样例','Load test example'],['clear','清空简历和结果','Clear CV and results']
]) $(id).textContent=tr(zh,en);
document.documentElement.lang=english?'en':'zh-CN';
document.title=$( 'title').textContent+' · TERRAFAR';

try {
  const context=JSON.parse(sessionStorage.getItem('terrafar-application-context')||'null');
  sessionStorage.removeItem('terrafar-application-context');
  if(context && typeof context.snapshot==='string') {
    $('job').value=context.snapshot.slice(0,22000);
    $('snapshot-note').hidden=false;
    if(new URLSearchParams(context.back).get('view')==='opportunity') $('back').href='./'+context.back;
    if(typeof context.source==='string'&&/^https:\/\//i.test(context.source)){
      $('source').href=context.source;
      $('source').hidden=false;
    }
  }
} catch { /* The form is still usable without a stored listing. */ }

function element(tag,text){
  const node=document.createElement(tag);
  if(text!==undefined)node.textContent=text;
  return node;
}
function card(title){
  const article=element('article');
  article.append(element('h2',title));
  $('result').append(article);
  return article;
}
function list(parent,items,add){
  const ul=element('ul');
  for(const item of items){
    const li=element('li');
    add(li,item);
    ul.append(li);
  }
  parent.append(ul);
}
function radar(scores, canvas){
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  function point(value,index){
    const angle=index*2*Math.PI/5-Math.PI/2;
    return [120+83*value*Math.cos(angle),110+83*value*Math.sin(angle)];
  }
  function ring(values){
    ctx.beginPath();
    values.forEach((value,i)=>i?ctx.lineTo(...point(value,i)):ctx.moveTo(...point(value,i)));
    ctx.closePath();
  }
  ctx.strokeStyle='#a5beb6';
  for(const ratio of [.25,.5,.75,1]){ring(Array(5).fill(ratio));ctx.stroke();}
  ctx.font='13px system-ui';
  ctx.fillStyle='#172e30';
  scores.forEach((score,i)=>{
    const [x,y]=point(1.18,i);
    ctx.fillText(String(i+1),x-3,y+4);
    if(score===null)return;
    const [sx,sy]=point(score/100,i);
    ctx.beginPath();
    ctx.arc(sx,sy,4,0,2*Math.PI);
    ctx.fill();
  });
}
function render(result, ai){
  $('result').replaceChildren();
  const scoreCard=card(tr('证据覆盖雷达','Evidence coverage radar'));
  scoreCard.append(element('p',(ai?tr('浏览器 AI 分析。','Browser AI analysis. '):tr('规则整理。','Rule-based overview. '))+
    tr('分数只表示本次提交资料的证据覆盖。','Scores reflect evidence in the text you supplied.')));
  const wrap=element('div');wrap.className='radar';
  const canvas=element('canvas');canvas.width=240;canvas.height=220;canvas.setAttribute('aria-hidden','true');wrap.append(canvas);
  const scores=coverage(result);
  const summary=element('ol');
  scores.forEach((n,i)=>summary.append(element('li',labels[i]+' · '+(n===null?tr('无可核对条目','No items'):Math.round(n)+'%'))));
  wrap.append(summary);scoreCard.append(wrap);radar(scores,canvas);
  const warning=card(tr('缺失条件与证据','Requirements and evidence gaps'));
  if(result.requirements.length) list(warning,result.requirements,(li,row)=>{
    li.append(element('strong',labels[axes.indexOf(row.axis)]+' · '+statuses[row.status]),element('blockquote',row.job));
    if(row.cv)li.append(element('blockquote',row.cv));
  });
  else warning.append(element('p',tr('请补充包含具体条件的公告。','Add the official requirements for a fuller analysis.')));
  if(result.uncovered.length) list(warning,result.uncovered,(li,line)=>li.textContent=tr('请人工核对：','Review manually: ')+line);
  const materials=card(tr('申请材料','Application materials'));
  if(result.materials.length) list(materials,result.materials,(li,row)=>li.textContent=(row.stage?row.stage+' · ':'')+row.source);
  else materials.append(element('p',tr('请回到官方公告核对材料。','Check the materials in the official announcement.')));
  const angles=card(tr('套磁与研究计划切入点','Contact and research-plan angles'));
  if(result.angles.length) list(angles,result.angles,(li,row)=>li.append(
    element('strong',row.kind==='contact'?tr('导师沟通','Contact'):tr('研究计划','Research plan')),
    element('p',row.idea),element('blockquote',row.job),element('blockquote',row.cv)
  ));
  else angles.append(element('p',tr('先从岗位原文选一个研究问题，再对应一项可举证的经历，写出想向导师确认的问题或可检验的研究设想。',
    'Select a question from the posting and connect it to experience you can document. Frame a question for the supervisor or a testable research idea.')));
}

let activeRun, generation=0;
function clearAnalysis(){
  activeRun?.abort();
  activeRun=undefined;
}
function busy(on){$('rules').disabled=on;$('ai').disabled=on;}
function sample(){
  return english?[
    'Research: urban heat exposure and spatial inequality. Required: a relevant master degree and GIS skills. Please submit a CV and a research proposal. If shortlisted, provide two references.',
    'Fictional applicant. MSc in geography. I use GIS and QGIS to compare satellite heat maps with census geography. No interview experience.'
  ]:[
    '研究方向：城市热暴露和空间不平等。必须具备地理学硕士学位和 GIS 技能。请提交简历和研究计划。初筛后还需提交两名推荐人的信息。',
    '虚构候选人。拥有地理学硕士学位。使用 GIS 和 QGIS 将卫星热图与人口普查单元对应，没有访谈经验。'
  ];
}
$('demo').onclick=()=>{
  generation++;clearAnalysis();busy(false);
  const [job, cv]=sample();$('job').value=job;$('cv').value=cv;$('result').replaceChildren();
  $('message').textContent=tr('已载入虚构样例。','Fictional example loaded.');
};
$('clear').onclick=()=>{
  generation++;clearAnalysis();busy(false);
  $('cv').value='';$('file').value='';$('result').replaceChildren();
  $('message').textContent=tr('已清空。','Cleared.');
};
$('file').onchange=async()=>{
  const file=$('file').files[0];
  if(!file)return;
  generation++;clearAnalysis();busy(false);$('result').replaceChildren();
  const run=generation;
  try {
    if(file.size>5*1024*1024)throw Error();
    const text=file.name.toLowerCase().endsWith('.pdf')?
      await (await import('./pdf-text.mjs')).pdfText(await file.arrayBuffer()):await file.text();
    if(run!==generation)return;
    if(text.length>16000)throw Error();
    $('cv').value=text.trim();
    $('message').textContent=tr('已读取，提交前可以编辑文字。','Text loaded. Edit it before running the analysis.');
  } catch {
    if(run===generation)$('message').textContent=tr('无法读取文件。请选用 5 MB 内的文字版 PDF 或 TXT，也可粘贴文字。','Use a text PDF or TXT up to 5 MB, or paste text.');
  }
};
$('form').onsubmit=async event=>{
  event.preventDefault();
  const job=evidence($('job').value,'J'),cv=evidence($('cv').value,'C');
  generation++; const run=generation;
  const fallback=()=>render(validate(baseline(job,cv),job,cv),false);
  if(event.submitter?.id!=='ai'){fallback();$('message').textContent='';return;}
  let timeout, inferenceStarted=false;
  function finish(message){
    clearTimeout(timeout);busy(false);$('message').textContent=message;
  }
  function fail(){
    if(run!==generation)return;
    clearAnalysis();
    fallback();
    finish(tr('本设备未能运行浏览器 AI，已显示规则整理结果。','Browser AI was unavailable. A rule-based overview is shown.'));
  }
  busy(true);$('result').replaceChildren();
  $('message').textContent=tr('正在加载浏览器模型…','Loading browser model…');
  if(!navigator.gpu){fail();return;}
  const controller=new AbortController();
  activeRun=controller;
  timeout=setTimeout(fail,240000);
  try {
    const {analyzeOnDevice}=await import('./application-assistant-model.mjs');
    const result=await analyzeOnDevice({...forModel(job,cv),language:english?'English':'中文'},progress=>{
      if(run!==generation||controller.signal.aborted)return;
      if(progress>=1&&!inferenceStarted){
        inferenceStarted=true;
        clearTimeout(timeout);
        timeout=setTimeout(fail,180000);
      }
      $('message').textContent=inferenceStarted?tr('正在分析证据…','Analyzing evidence…'):
        tr('正在加载模型 ','Loading model ')+Math.round(progress*100)+'%';
    },controller.signal);
    if(run!==generation||controller.signal.aborted)return;
    const validated=validate(result,job,cv);
    if(!validated.requirements.length){fail();return;}
    render(validated,true);
    finish(tr('已完成浏览器 AI 分析。','Browser AI analysis complete.'));
  } catch {
    if(!controller.signal.aborted)fail();
  } finally {
    clearTimeout(timeout);
    if(activeRun===controller)activeRun=undefined;
  }
};

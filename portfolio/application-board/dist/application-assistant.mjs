import {axes,evidence,baseline,forModel,validate,coverage} from './application-assistant-core.mjs?v=20261213qa';

const $ = id=>document.getElementById(id);
const english = new URLSearchParams(location.search).get('lang')==='en';
const tr=(zh,en)=>english?en:zh;
const labels = [tr('研究方向','Research'),tr('方法技能','Methods'),tr('学历证据','Degree'),tr('材料准备','Materials'),tr('语言及到岗','Logistics')];
const statuses = {supported:tr('找到直接证据','Direct evidence'),partial:tr('请核对证据是否充分','Check related evidence'),
  missing:tr('需补充证据','Evidence needed'),conflict:tr('需核对冲突','Check conflicting evidence'),unknown:tr('待确认','Needs review')};

for(const [id,zh,en] of [
  ['back','返回远境','Back to TERRAFAR'],['title','申请准备助手','Application assistant'],
  ['purpose','对照公告与个人经历，找出需要补充的证据，整理申请材料。','Compare your experience with the posting and review documents and evidence gaps.'],
  ['privacy','简历和分析留在当前浏览器。整理条件使用本地规则，首次运行 AI 需联网下载模型。','Your CV and analysis stay in this browser. Rules run locally. AI requires a model download on first use.'],
  ['source','查看官方来源 ↗','Official source ↗'],['snapshot-note','以下是目录摘录。可以粘贴官方公告全文补充最新条件。','This is a directory excerpt. Paste the official announcement to check the latest conditions.'],
  ['job-label','岗位公告','Announcement'],['cv-label','简历文字或研究方向','CV text or research interests'],
  ['file-label','读取 PDF / TXT','Read PDF / TXT'],
  ['file-hint','限 5 MB，文字版 PDF 最多 20 页','Up to 5 MB. Text-based PDFs up to 20 pages.'],
  ['job-hint','至少 30 个字符','At least 30 characters'],['cv-hint','至少 15 个字符','At least 15 characters'],
  ['stop','停止分析','Stop analysis'],
  ['rules','整理条件','Organize requirements'],['ai','运行浏览器 AI','Run browser AI'],
  ['demo','载入虚构样例','Load fictional example'],['clear','清空简历和结果','Clear CV and results']
]) $(id).textContent=tr(zh,en);
document.documentElement.lang=english?'en':'zh-CN';
document.title=$('title').textContent+' · TERRAFAR';
$('result').setAttribute('aria-label',tr('分析结果','Analysis results'));
$('job').placeholder=tr('粘贴官方公告，保留研究方向、必要条件和材料说明。','Paste the official posting, including its research focus, requirements and requested documents.');
$('cv').placeholder=tr('写下你的学历、项目经历和研究方法。请先移除姓名、联系方式和其他敏感信息。','Include degrees, projects and methods. Omit your name, contact details and sensitive information.');

try {
  const context=JSON.parse(sessionStorage.getItem('terrafar-application-context')||'null');
  sessionStorage.removeItem('terrafar-application-context');
  if(context && typeof context.snapshot==='string') {
    $('job').value=context.snapshot.slice(0,22000);
    $('snapshot-note').hidden=false;
    if(typeof context.back==='string' && context.back.startsWith('?') && new URLSearchParams(context.back).get('view')==='opportunity'){
      $('back').href='./'+context.back;
      $('back').textContent=tr('返回机会详情','Back to opportunity');
    }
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
function card(title,kind){
  const article=element('article');
  article.className=kind;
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
function excerpt(text,cv=false){
  const quote=element('blockquote');
  quote.append(element('b',cv?tr('个人经历','Your evidence'):tr('公告原文','Posting')),document.createTextNode(text));
  return quote;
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
  ctx.scale(2,2);
  ctx.strokeStyle='#ccdaee';
  ctx.beginPath();
  scores.forEach((_,i)=>{ctx.moveTo(120,110);ctx.lineTo(...point(1,i));});
  ctx.stroke();
  for(const ratio of [.25,.5,.75,1]){ring(Array(5).fill(ratio));ctx.stroke();}
  ctx.font='13px system-ui';
  if(scores.every(n=>n!==null)){
    ring(scores.map(n=>n/100));
    ctx.fillStyle='#185be81c';ctx.fill();
    ctx.strokeStyle='#185be8';ctx.stroke();
  }
  scores.forEach((score,i)=>{
    const [x,y]=point(1.18,i);
    ctx.fillStyle='#112844';ctx.fillText(String(i+1),x-3,y+4);
    if(score===null)return;
    const [sx,sy]=point(score/100,i);
    ctx.beginPath();
    ctx.fillStyle='#185be8';ctx.arc(sx,sy,4,0,2*Math.PI);
    ctx.fill();
  });
}
function render(result, ai){
  $('result').replaceChildren();
  const scoreCard=card(tr('证据覆盖雷达','Evidence coverage radar'),'overview');
  scoreCard.append(element('p',(ai?tr('浏览器 AI 分析。','Browser AI analysis. '):tr('规则整理。','Rule-based overview. '))+
    tr('各项按直接证据 1 分、部分相关 0.5 分、其余 0 分求平均。只核对提取到的条目，无法据此判断录取概率。','Each category averages 1 for direct evidence, 0.5 for partial and 0 otherwise. Coverage describes extracted items only and cannot predict admission.')));
  const wrap=element('div');wrap.className='radar';
  const canvas=element('canvas');canvas.width=480;canvas.height=440;canvas.setAttribute('aria-hidden','true');wrap.append(canvas);
  const scores=coverage(result);
  const summary=element('ol');
  scores.forEach((n,i)=>{
    const item=element('li'),line=element('span');
    line.append(element('span',labels[i]),element('b',n===null?tr('无可核对条目','No items'):Math.round(n)+'%'));
    item.append(line);summary.append(item);
  });
  wrap.append(summary);scoreCard.append(wrap);radar(scores,canvas);
  scoreCard.append(element('p',tr('公告和个人经历各取前 150 个分句，AI 仅分析其中节选。请逐条核对官方要求。','Each text is limited to its first 150 segments. AI reviews a subset. Check all requirements against the official posting.')));
  const warning=card(tr('申请条件与证据','Requirements and evidence'),'requirements');
  if(result.requirements.length) list(warning,result.requirements,(li,row)=>{
    li.dataset.status=row.status;
    li.append(element('strong',labels[axes.indexOf(row.axis)]+' · '+statuses[row.status]),excerpt(row.job));
    if(row.cv)li.append(excerpt(row.cv,true));
  });
  else warning.append(element('p',tr('请补充包含具体条件的公告。','Add the official requirements for a fuller analysis.')));
  if(result.uncovered.length) list(warning,result.uncovered,(li,line)=>li.textContent=tr('请人工核对以下条件。','Review this requirement manually. ')+line);
  const materials=card(tr('申请材料','Application materials'),'materials');
  if(result.materials.length){
    list(materials,result.materials,(li,row)=>{
      const label=element('label'), check=element('input');check.type='checkbox';
      const copy=element('span');
      if(row.stage)copy.append(element('b',row.stage));
      copy.append(document.createTextNode(row.source));
      label.append(check,copy);li.append(label);
    });
    materials.append(element('small',tr('勾选仅用于本次核对，重新分析会重置。','Checks reset with each analysis.')));
  }
  else materials.append(element('p',tr('请回到官方公告核对材料。','Check the materials in the official announcement.')));
  const angles=card(tr('套磁与研究计划切入点','Contact and research-plan angles'),'angles');
  if(result.angles.length) list(angles,result.angles,(li,row)=>li.append(
    element('strong',row.kind==='contact'?tr('导师沟通','Contact'):tr('研究计划','Research plan')),
    element('p',row.idea),excerpt(row.job),excerpt(row.cv,true)
  ));
  else angles.append(element('p',tr('先从岗位原文选一个研究问题，再对应一项可举证的经历，写出想向导师确认的问题或可检验的研究设想。',
    'Select a question from the posting and connect it to experience you can document. Frame a question for the supervisor or a testable research idea.')));
}

let activeRun, generation=0, previous=null;
function notify(message='',level='info'){
  $('message').textContent=message;
  $('message').dataset.level=level;
}
function counts(){
  for(const id of ['job','cv'])$(id+'-count').textContent=$(id).value.length.toLocaleString('en-US')+' / '+$(id).maxLength.toLocaleString('en-US');
}
function invalidate(){
  generation++;clearAnalysis();busy(false);$('result').replaceChildren();notify();
}
function bindInput(){
  for(const id of ['job','cv'])$(id).oninput=()=>{
    if(id==='cv')$('file').value='';
    if(id==='job')$('snapshot-note').hidden=true;
    invalidate();counts();
  };
}
function resetSample(){
  previous=null;
  $('demo').textContent=tr('载入虚构样例','Load fictional example');
}
function clearAnalysis(){
  activeRun?.abort();
  activeRun=undefined;
}
function busy(on,stoppable=false){
  $('rules').disabled=on;$('ai').disabled=on;$('stop').hidden=!stoppable;
  $('result').setAttribute('aria-busy',String(on));
}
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
  invalidate();$('file').value='';
  if(previous){
    $('job').value=previous.job;$('cv').value=previous.cv;
    $('source').hidden=previous.noSource;$('snapshot-note').hidden=previous.noSnapshot;
    resetSample();notify(tr('已恢复原内容。','Original text restored.'));
  } else {
    previous={job:$('job').value,cv:$('cv').value,noSource:$('source').hidden,noSnapshot:$('snapshot-note').hidden};
    const [job,cv]=sample();$('job').value=job;$('cv').value=cv;
    $('source').hidden=true;$('snapshot-note').hidden=true;
    $('demo').textContent=tr('恢复原内容','Restore original text');
    notify(tr('已载入虚构样例。可点击「整理条件」查看示例结果。','Fictional example loaded. Select “Organize requirements” to try it.'));
  }
  counts();
};
$('clear').onclick=()=>{
  invalidate();
  if(previous){
    if($('job').value===sample()[0]){
      $('job').value=previous.job;
      $('source').hidden=previous.noSource;$('snapshot-note').hidden=previous.noSnapshot;
    }
    resetSample();
  }
  $('cv').value='';$('file').value='';counts();
  notify(tr('已清空简历和结果。','CV and results cleared.'));
  $('cv').focus();
};
$('stop').onclick=()=>{
  invalidate();notify(tr('已停止本次分析。模型下载可能仍在后台继续。','Analysis stopped. Model download may continue.'));
  $('rules').focus();
};
$('file').onchange=async()=>{
  const file=$('file').files[0];
  if(!file)return;
  invalidate();busy(true);
  const run=generation;
  notify(tr('正在本机读取文件…','Reading the file locally…'));
  try {
    if(file.size>5*1024*1024||!/[.](pdf|txt)$/i.test(file.name))throw Error();
    const text=file.name.toLowerCase().endsWith('.pdf')?
      await (await import('./pdf-text.mjs')).pdfText(await file.arrayBuffer()):await file.text();
    if(run!==generation)return;
    if(text.trim().length>16000)throw Error('too-long');
    if(text.trim().length<15)throw Error();
    $('cv').value=text.trim();counts();
    notify(tr('已读取，分析前可以编辑文字。','Text loaded. Edit it before running the analysis.'));
  } catch(error) {
    if(run===generation){
      $('file').value='';
      notify(error?.message==='too-long'?
        tr('文件文字超过 16,000 个字符，请节选后粘贴。','Text exceeds 16,000 characters. Paste relevant sections instead.'):
        tr('无法读取。请选择 5 MB 以内的文字版 PDF（最多 20 页）或 TXT，或直接粘贴至少 15 个字符。','Use a text PDF (up to 20 pages) or TXT up to 5 MB, or paste at least 15 characters.'),'warn');
    }
  } finally {
    if(run===generation)busy(false);
  }
};
$('form').onsubmit=async event=>{
  event.preventDefault();
  if($('rules').disabled)return;
  for(const id of ['job','cv']){
    if($(id).value.trim().length<$(id).minLength){
      notify($(id+'-label').textContent+' · '+$(id+'-hint').textContent,'warn');
      $(id).focus();return;
    }
  }
  const job=evidence($('job').value,'J'),cv=evidence($('cv').value,'C');
  generation++; const run=generation;
  const fallback=()=>render(validate(baseline(job,cv),job,cv),false);
  if(event.submitter?.id!=='ai'){
    fallback();
    notify(tr('已按规则整理。请对照原文复核下面的证据。','Rule-based overview ready. Check the evidence against the original text.'));
    $('message').focus();return;
  }
  let timeout, inferenceStarted=false;
  function finish(message,level){
    clearTimeout(timeout);busy(false);notify(message,level);
    if(document.activeElement===document.body)$('message').focus();
  }
  function fail(){
    if(run!==generation)return;
    clearAnalysis();
    fallback();
    finish(tr('本设备未能运行浏览器 AI，已显示规则整理结果。','Browser AI was unavailable. A rule-based overview is shown.'),'warn');
  }
  busy(true,true);$('result').replaceChildren();
  notify(tr('正在加载浏览器模型…','Loading browser model…'));
  if(!globalThis.WebAssembly){fail();return;}
  const controller=new AbortController();
  activeRun=controller;
  timeout=setTimeout(fail,240000);
  controller.signal.addEventListener('abort',()=>clearTimeout(timeout),{once:true});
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

bindInput();counts();notify();
$('input-fields').disabled=false;$('demo').disabled=false;

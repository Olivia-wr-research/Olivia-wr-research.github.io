import {STAGES,MATERIAL_STATES,KEY,parseBackup,backup,mergeRecords,daysLeft,filtered,csv,updateStage,demoRecords,validateRecord} from './core.mjs?v=product-ready-20261106';
import {calendarDate} from './calendar-date.mjs?v=product-ready-20261106';
import {t} from './tracker-language.mjs?v=20261213';

const $ = s => document.querySelector(s);
const el = (tag, text, cls) => {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = text;
  if (cls) n.className = cls;
  return n;
};
const button = (text, fn, cls) => {
  const b = el('button',text,cls);
  b.type = 'button';
  b.onclick = fn;
  return b;
};
const option = (value, label) => {
  const o = el('option',label);
  o.value = value;
  return o;
};
const labels = new Map(Object.entries({
  saved:['已收藏','Saved'], preparing:['准备中','Preparing'], submitted:['已提交','Submitted'],
  interview:['面试中','Interview'], offer:['已录取','Offer'], closed:['已结束','Closed'],
  missing:['待准备','Missing'], draft:['草稿','Draft'], ready:['已完成','Ready'],
  postdoc:['博士后','Postdoc'], faculty:['教职','Faculty'], research:['科研岗位','Research role'],
  'research-fellow':['研究员','Research fellow'], phd:['博士','PhD'], 'phd-project':['博士','PhD'],
  'phd-intake':['博士','PhD'], 'phd-programme':['博士','PhD'], 'masters-programme':['硕士','Master’s'],
  'masters-intake':['硕士','Master’s'], ra:['科研助理','Research assistant'], predoc:['预博士岗位','Pre-doctoral role']
}));
function label(value) {
  if (labels.has(value)) return t(...labels.get(value));
  return [...$('#form').elements.type.options].find(o => o.value === value)?.textContent ?? value;
}
let storageVersion = null, records = [], view = 'all', preview = false;
let storageProblem = false, timer, focusRecord;
function tell(message) {
  const local = $('dialog[open] .dialog-error');
  const status = local || $('#status');
  status.textContent = message;
  status.hidden = false;
  if (local) { local.scrollIntoView({block:'nearest'}); return; }
  clearTimeout(timer);
  timer = setTimeout(() => { status.hidden = true; }, 6000);
}
function errorText(e) {
  const errors = {
    'Use an http(s) source URL without credentials':'请使用不含账号和密码的 http 或 https 链接。',
    'Invalid URL':'链接格式无效，请检查。',
    'Invalid text field':'请补全必填项并检查文字长度。',
    'Invalid status, identifier or deadline':'进度、编号或日期无效。',
    'Backup exceeds 1.5 MB':'备份大小超过 1.5 MB。',
    'Workspace exceeds the 1.5 MB backup limit':'清单大小超过 1.5 MB 上限。',
    'Import contains existing IDs; nothing was changed':'备份包含已有记录，未更改清单。',
    'Unsupported backup or too many records':'备份格式不受支持或记录过多。',
    'Maximum 500 opportunities':'申请记录最多 500 条。',
    'Invalid history':'操作记录无效或已超出 500 条上限。'
  };
  if (e instanceof SyntaxError) return t('请检查 JSON 备份格式。','Check that this is a JSON backup.');
  if (Object.hasOwn(errors,e.message)) return t(errors[e.message],e.message);
  return t('请检查文件、输入内容和浏览器存储空间。','Check the file, input and available browser storage.');
}
function readStorage() {
  try {
    storageVersion = localStorage.getItem(KEY);
    records = storageVersion === null ? [] : parseBackup(storageVersion);
    storageProblem = false;
  } catch { storageProblem = true; }
}
function save(next) {
  if (storageProblem) return false;
  try {
    const text = backup(next);
    if (!preview) {
      if (localStorage.getItem(KEY) !== storageVersion) {
        tell(t('其他页面已修改清单。请先保存手头的文字，再刷新此页。此次修改未保存。','Another tab changed this list. Keep a copy of your edits and reload. Changes were not saved.'));
        return false;
      }
      localStorage.setItem(KEY,text);
      storageVersion = text;
    }
  } catch (e) {
    tell(t('未保存。','Not saved. ') + errorText(e));
    return false;
  }
  records = next;
  render();
  return true;
}
const isActive = r => !['closed','offer'].includes(r.stage);
const pending = r => r.materials.filter(m => m.status !== 'ready').length;
const interviews = r => r.stage === 'interview' || r.stage === 'offer';
const metricButtons = [...document.querySelectorAll('[data-view]')];
const country = $('#country'), stage = $('#stage'), query = $('#query'), order = $('#order');
function clearFilters() {
  view = 'all';
  query.value = '';
  stage.value = country.value = 'all';
}
function stageOptions() {
  const current = stage.value;
  stage.replaceChildren(option('all',t('全部进度','All stages')), ...STAGES.map(s => option(s,label(s))));
  stage.value = current || 'all';
  $('#form').elements.stage.replaceChildren(...STAGES.map(s => option(s,label(s))));
}
function render() {
  const today = calendarDate();
  const days = new Map(records.map(r => [r,daysLeft(r.deadline,today)]));
  const near = r => isActive(r) && days.get(r) !== null && days.get(r) >= 0 && days.get(r) <= 14;
  const views = {all:() => true, active:isActive, due:near, materials:r => isActive(r) && pending(r) > 0, interviews};
  const group = records.filter(views[view]);
  $('#active-count').textContent = records.filter(isActive).length;
  $('#due-count').textContent = records.filter(near).length;
  $('#material-count').textContent = records.filter(isActive).reduce((n,r) => n + pending(r),0);
  $('#interview-count').textContent = records.filter(interviews).length;
  $('#list-title').textContent = t('全部申请','All applications');
  for (const b of metricButtons) {
    const selected = b.dataset.view === view;
    b.setAttribute('aria-pressed',String(selected));
    b.disabled = !records.length;
    if (selected) $('#list-title').textContent = view === 'materials'
      ? t('材料未齐的申请','Applications with pending materials')
      : b.querySelector('span').textContent;
  }
  const prior = country.value;
  const places = [...new Set(records.map(r => r.country).filter(Boolean))].sort();
  country.replaceChildren(option('all',t('全部国家','All countries')), ...places.map(c => option(c,c)));
  country.value = places.includes(prior) ? prior : 'all';
  const rows = filtered(group,{query:query.value,stage:stage.value,country:country.value});
  // Keep undated and past records accessible without burying upcoming dates.
  const rank = r => days.get(r) === null ? 2 : (days.get(r) < 0 ? 1 : 0);
  const latest = r => Date.parse(r.history.at(-1)?.at) || 0;
  rows.sort((a,b) => {
    if (order.value === 'latest') return latest(b) - latest(a);
    if (order.value === 'pending') return pending(b) - pending(a);
    if (order.value === 'past') return (a.deadline || '9999-99').localeCompare(b.deadline || '9999-99');
    return rank(a) - rank(b) || (rank(a) === 1 ? days.get(b) - days.get(a) : days.get(a) - days.get(b));
  });
  $('#result-count').textContent = storageProblem ? '' : t('显示 '+rows.length+' / '+records.length+' 项',rows.length+' of '+records.length);
  $('#all-view').hidden = view === 'all' && !query.value && stage.value === 'all' && country.value === 'all';
  $('.filters').hidden = !records.length;
  $('#demo-panel').hidden = !preview;
  $('#warning').hidden = !storageProblem;
  $('#warning').textContent = storageProblem
    ? t('未能读取本机申请记录。为保护现有数据，已暂停写入。请检查浏览器权限，切勿清除站点数据。','Cannot read local records. Editing is disabled to protect them. Check browser permissions and keep site data intact.') : '';
  $('#add').disabled = storageProblem;
  for (const id of ['#import','#export','#csv']) $(id).disabled = storageProblem || preview;
  const board = $('#board');
  const content = document.createDocumentFragment();
  if (!rows.length && !storageProblem) content.append(emptyState());
  for (const r of rows) content.append(card(r,days.get(r)));
  board.replaceChildren(content);
}
function emptyState() {
  const box = el('div',undefined,'empty');
  if (records.length) {
    box.append(el('h3',t('没有符合条件的申请','No matching applications')),
      button(t('查看全部申请','Show all applications'),() => { clearFilters(); render(); query.focus(); }));
  } else {
    const browse = el('a',t('发现岗位 →','Discover roles →'),'primary');
    browse.href = './';
    const demo = button(t('查看虚构示例','Try fictional examples'),() => {
      if (records.length || storageProblem) return;
      preview = true;
      records = demoRecords();
      clearFilters();
      render();
      $('#exit-demo').focus();
    });
    demo.id = 'demo';
    const actions = el('div',undefined,'tools');
    actions.append(browse,demo);
    box.append(el('h3',t('从第一份申请开始','Start with your first application')),
      el('p',t('在发现页收藏岗位，或手动添加申请。你可以在这里跟进截止日期、材料和面试进度。','Save a role in Discover or add one manually. Track deadlines, materials and interviews here.')),actions);
  }
  return box;
}
function card(r,d) {
  const item = el('article',undefined,'card');
  const heading = el('div',undefined,'card-heading');
  const badge = el('span',label(r.stage),'badge');
  badge.dataset.stage = r.stage;
  const date = d === null ? t('未设截止日期','No deadline') : r.deadline + ' · ' + (d < 0
    ? t('日期已过','Past date') : d === 0 ? t('今天截止','Due today') : t('还剩 '+d+' 天',d === 1 ? '1 day left' : d+' days left'));
  heading.append(badge,el('span',date,'deadline '+(d < 0 ? 'expired' : d !== null && d <= 14 ? 'urgent' : '')));
  const title = button(r.title,() => showDetails(r.id),'title');
  title.dataset.id = r.id;
  const h = el('h3');
  h.append(title);
  const done = r.materials.length - pending(r);
  const material = el('div',undefined,'material-summary');
  material.append(el('span',r.materials.length
    ? t('材料已完成 '+done+' / '+r.materials.length,done+' / '+r.materials.length+' materials ready')
    : t('未添加材料','No materials yet')));
  if (r.materials.length) {
    const progress = el('progress');
    progress.value = done;
    progress.max = r.materials.length;
    progress.setAttribute('aria-hidden','true');
    material.append(progress);
  }
  const source = el('div',undefined,'source');
  source.append(el('span',r.verified ? t('已自行核对来源','Source checked by you') : t('来源待核对','Source not marked checked')));
  if (r.url) {
    const link = el('a',t('查看原帖 ↗','Open source ↗'));
    link.href = r.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    source.append(link);
  }
  const actions = el('div',undefined,'actions');
  actions.append(button(t('材料与笔记','Checklist & notes'),() => showDetails(r.id)),button(t('编辑','Edit'),() => edit(r)));
  item.append(heading,h,el('p',r.institution,'institution'),
    el('p',[r.country,label(r.type)].filter(Boolean).join(' · '),'meta'),material,source,actions);
  return item;
}

const editor = $('#editor'), details = $('#details'), form = $('#form');
// Source verification belongs to the URL the user actually reviewed.
form.elements.url.addEventListener('input',() => { form.elements.verified.checked = false; });
function edit(record) {
  focusRecord = record?.id;
  form.reset();
  const f = form.elements;
  f.id.value = record?.id || '';
  for (const extra of f.type.querySelectorAll('[data-extra]')) extra.remove();
  if (record && ![...f.type.options].some(o => o.value === record.type)) {
    const extra = option(record.type,label(record.type));
    extra.dataset.extra = '';
    f.type.append(extra);
  }
  if (record) for (const key of ['title','institution','country','type','deadline','stage','url','notes']) f[key].value = record[key];
  else f.stage.value = 'saved';
  f.verified.checked = !!record?.verified;
  f.materialLabels.value = record ? record.materials.map(m => m.label).join('\n') : t('简历\n动机信\n成绩单','CV\nMotivation letter\nTranscript');
  $('#editor-title').textContent = record ? t('编辑申请','Edit application') : t('添加申请','Add application');
  $('#editor .dialog-error').hidden = true;
  editor.showModal();
  editor.scrollTop = 0;
}
form.addEventListener('submit',event => {
  event.preventDefault();
  const f = form.elements;
  const prior = records.find(r => r.id === f.id.value);
  const names = f.materialLabels.value.split('\n').map(s => s.trim()).filter(Boolean);
  if (!f.title.value.trim() || !f.institution.value.trim()) return tell(t('请填写岗位名称和机构。','Enter a title and an institution.'));
  if (names.length > 30 || names.some(s => s.length > 100)) return tell(t('最多 30 项材料，每项不超过 100 个字符。','Up to 30 items, 100 characters each.'));
  if (new Set(names).size !== names.length) return tell(t('材料名称不能重复。','Use a distinct label for each material.'));
  try {
    const at = new Date().toISOString();
    const entry = {
      id:prior?.id || crypto.randomUUID(),
      verified:f.verified.checked,
      history:[...(prior?.history || []),{at,action:prior ? 'Opportunity edited manually' : 'Opportunity created manually'}],
      materials:names.map(name => ({label:name,status:prior?.materials.find(m => m.label === name)?.status || 'missing'}))
    };
    for (const key of ['title','institution','country','type','deadline','stage','url','notes']) entry[key] = f[key].value;
    const row = validateRecord(entry);
    if (save(prior ? records.map(r => r.id === row.id ? row : r) : [...records,row])) {
      if (!prior && !preview) window.terrafarAnalytics?.track('terrafar_tracker_record_added');
      focusRecord = row.id;
      if (!recordTitle(row.id)) { clearFilters(); render(); }
      editor.close();
      tell(preview ? t('仅在示例中更新。','Updated the preview only.') : t('已保存到当前浏览器。','Saved in this browser.'));
    }
  } catch (e) { tell(errorText(e)); }
});
function recordTitle(id) {
  return [...document.querySelectorAll('.title[data-id]')].find(b => b.dataset.id === id);
}
for (const dialog of [editor,details]) dialog.addEventListener('close',() => {
  if (focusRecord && !editor.open && !details.open) (recordTitle(focusRecord) || $('#applications')).focus({preventScroll:true});
});
function showDetails(id) {
  focusRecord = id;
  const r = records.find(row => row.id === id);
  $('#detail-title').textContent = r.title;
  $('#details .dialog-error').hidden = true;
  const box = $('#detail-content');
  box.replaceChildren(el('p',r.institution));
  const stageLabel = el('label',t('申请进度','Application stage'),'material');
  const field = el('select');
  field.append(...STAGES.map(s => option(s,label(s))));
  field.value = r.stage;
  field.onchange = () => {
    const before = records.find(x => x.id === id);
    try {
      if (!save(records.map(x => x.id === id ? updateStage(x,field.value) : x))) { field.value = before.stage; return; }
      refresh();
    } catch (e) { field.value = before.stage; tell(errorText(e)); }
  };
  stageLabel.append(field);
  const heading = el('h3');
  const log = el('div');
  const history = el('details',undefined,'log');
  history.append(el('summary',t('操作记录','Local history')),log,
    el('p',t('仅显示最近 20 条本地操作，不能证明已向机构提交。','Latest 20 local changes. These do not prove a submission.'),'fine'));
  function refresh() {
    $('#details .dialog-error').hidden = true;
    const current = records.find(x => x.id === id);
    heading.textContent = t('材料清单','Materials') + ' · ' + (current.materials.length - pending(current)) + ' / ' + current.materials.length;
    log.replaceChildren(...[...current.history].reverse().slice(0,20).map(h =>
      el('p',new Date(h.at).toLocaleString(document.documentElement.lang) + ' · ' + h.action,'history')));
  }
  box.append(stageLabel,heading);
  if (!r.materials.length) box.append(el('p',t('编辑申请即可添加材料。','Edit this application to add materials.'),'fine'));
  r.materials.forEach((m,i) => {
    const line = el('label',undefined,'material'), select = el('select');
    select.setAttribute('aria-label',m.label + t(' 准备状态',' preparation status'));
    select.append(...MATERIAL_STATES.map(s => option(s,label(s))));
    select.value = m.status;
    select.onchange = () => {
      const before = records.find(x => x.id === id).materials[i].status;
      const next = records.map(x => x.id !== id ? x : {
        ...x,materials:x.materials.map((v,j) => i === j ? {...v,status:select.value} : v),
        history:[...x.history,{at:new Date().toISOString(),action:'Checklist changed: '+m.label+' → '+select.value}]
      });
      if (save(next)) refresh();
      else select.value = before;
    };
    line.append(el('span',m.label),select);
    box.append(line);
  });
  box.append(el('h3',t('我的笔记','My notes')),el('p',r.notes || t('暂无笔记。','No notes yet.'),'detail-notes'),history);
  const actions = el('div',undefined,'dialog-actions');
  actions.append(el('span',preview ? t('临时示例','Preview only') : t('进度与材料状态自动保存到本机。','Stage and material updates save locally.')),
    button(t('编辑申请','Edit application'),() => { details.close(); edit(records.find(x => x.id === id)); },'primary'));
  box.append(actions);
  refresh();
  details.showModal();
  details.scrollTop = 0;
}

function download(text,name,type) {
  const url = URL.createObjectURL(new Blob([text],{type})), a = el('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url),1000);
}
$('#add').onclick = () => edit();
$('#cancel').onclick = () => editor.close();
$('#close-details').onclick = () => details.close();
for (const field of [query,stage,country,order]) field.addEventListener('input',render);
$('#all-view').onclick = () => { clearFilters(); render(); query.focus(); };
for (const b of metricButtons) b.onclick = () => {
  const next = view === b.dataset.view ? 'all' : b.dataset.view;
  clearFilters();
  view = next;
  render();
};
$('#exit-demo').onclick = () => {
  preview = false;
  readStorage();
  clearFilters();
  render();
  $('#add').focus();
};
$('#export').onclick = () => {
  if (confirm(t('备份包含笔记且未加密。确认导出并妥善保管？','The backup contains unencrypted notes. Export a private copy?')))
    download(backup(records),'application-board-backup.json','application/json');
};
$('#csv').onclick = () => {
  if (confirm(t('CSV 包含未加密的笔记和来源链接。确认导出？','CSV includes unencrypted notes and source URLs. Export a private copy?')))
    download('\ufeff'+csv(records),'application-board.csv','text/csv;charset=utf-8');
};
$('#import').onclick = () => $('#file').click();
$('#file').onchange = async event => {
  const file = event.target.files[0];
  if (!file || preview || storageProblem) return;
  try {
    if (file.size > 1500000) throw Error('Backup exceeds 1.5 MB');
    const incoming = parseBackup(await file.text());
    if (preview || storageProblem) return;
    const merged = mergeRecords(records,incoming);
    if (confirm(t('将合并 '+incoming.length+' 条记录，不覆盖已有申请。继续导入？','Merge '+incoming.length+' records without replacing existing applications?'))) {
      if (save(merged)) {
        clearFilters();
        render();
        tell(t('导入成功，原有记录已保留。','Imported without replacing existing records.'));
      }
    }
  } catch (e) { tell(t('导入失败。','Import rejected. ') + errorText(e)); }
  finally { event.target.value = ''; }
};
$('#privacy').onclick = () => alert(t(
  '申请清单保存在本机浏览器中，未加密，也不会跨设备同步。同一浏览器配置的其他使用者可以查看。清除站点数据前请导出备份。Umami 仅统计匿名访问与预设操作，不上传笔记、简历、搜索词或申请详情。此页不会代为提交申请或发送邮件，请自行核对官网的时间、资格与资助。',
  'Records stay unencrypted in this browser profile. Anyone using this profile may access them. Export a private backup before clearing site data. Umami counts anonymous visits and predefined actions without notes, CVs, searches or application details. This page does not sync, submit applications or send email. Verify deadlines, eligibility and funding at the source.'
));
document.addEventListener('tracker-language',() => { stageOptions(); render(); });
function refreshWorkspace() {
  if (preview || editor.open || details.open) return;
  readStorage();
  render();
}
window.addEventListener('storage',e => { if (e.key === KEY || e.key === null) refreshWorkspace(); });
window.addEventListener('pageshow',e => { if (e.persisted) refreshWorkspace(); });
document.addEventListener('visibilitychange',() => { if (!document.hidden) refreshWorkspace(); });
readStorage();
stageOptions();
render();
document.documentElement.dataset.trackerBoot = 'ready';

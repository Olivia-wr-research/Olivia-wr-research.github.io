import {isCatalogueHint} from './application-assistant-core.mjs?v=20261213qa';

const fields = {
  title:['岗位','Opportunity'], institution:['机构','Institution'], summary:['摘要','Summary'],
  researchTasks:['研究任务','Research'], requirements:['申请资格','Requirements'],
  experienceYearsText:['经验','Experience'], language:['语言','Language'], materials:['材料','Documents'],
  applicationProcess:['申请方式','Application process'], deadline:['截止时间','Deadline'],
  deadlineNote:['截止说明','Deadline notes'], fundingDeadline:['资助截止','Funding deadline'],
  referenceDeadline:['推荐信截止','Reference deadline']
};

export function applicationExcerpt(record, language) {
  const en=language==='en';
  const conflict=record.deadlineConflict===true||record.deadlineStatus==='conflict';
  return Object.entries(fields).flatMap(([key, labels]) => {
    if(key==='deadline'&&conflict)return [en?'Conflicting deadlines. Check the original notices.':'截止日期有冲突，请核对原公告。'];
    const raw=(en&&record[key+'En'])||record[key];
    const values=(Array.isArray(raw)?raw:[raw]).filter(value=>typeof value==='string'&&value.trim()&&!isCatalogueHint(value));
    return values.map(value=>labels[en?1:0]+'：'+value);
  }).join('\n');
}

export function fitEntry(record, language) {
  const anchor = document.createElement('a');
  anchor.className = 'action-link';
  anchor.href = './application-assistant.html' + (language === 'en' ? '?lang=en' : '');
  anchor.textContent = language === 'en' ? 'Application assistant' : '申请准备助手';
  anchor.addEventListener('click', () => {
    const snapshot = applicationExcerpt(record, language);
    const back = location.search;
    try {
      sessionStorage.setItem('terrafar-application-context', JSON.stringify({snapshot, source:record.url, back}));
    } catch { /* The destination always supports pasting an announcement. */ }
  });
  return anchor;
}

const fields = {
  title:['岗位','Opportunity'], institution:['机构','Institution'], summary:['摘要','Summary'],
  researchTasks:['研究任务','Research'], requirements:['申请资格','Requirements'],
  experienceYearsText:['经验','Experience'], language:['语言','Language'], materials:['材料','Documents'],
  applicationProcess:['申请方式','Application process'], deadline:['截止时间','Deadline']
};

export function fitEntry(record, language) {
  const anchor = document.createElement('a');
  anchor.className = 'action-link';
  anchor.href = './application-assistant.html' + (language === 'en' ? '?lang=en' : '');
  anchor.textContent = language === 'en' ? 'Application assistant' : '申请准备助手';
  anchor.addEventListener('click', () => {
    const snapshot = Object.entries(fields).flatMap(([key, labels]) => {
      const values = (Array.isArray(record[key]) ? record[key] : [record[key]])
        .filter(value => typeof value === 'string' && value.trim());
      return values.map(value => labels[language === 'en' ? 1 : 0] + '：' + value);
    }).join('\n');
    const back = location.search;
    try {
      sessionStorage.setItem('terrafar-application-context', JSON.stringify({snapshot, source:record.url, back}));
    } catch { /* The destination always supports pasting an announcement. */ }
  });
  return anchor;
}

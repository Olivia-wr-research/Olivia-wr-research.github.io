const schools = new Map([
  ['Durham University', '杜伦大学'],
  ['London School of Economics and Political Science', '伦敦政治经济学院'],
  ['National University of Singapore', '新加坡国立大学'],
  ['The Chinese University of Hong Kong', '香港中文大学'],
  ['The University of Manchester', '曼彻斯特大学'],
  ['University College London', '伦敦大学学院'],
  ['University of Amsterdam', '阿姆斯特丹大学'],
  ['University of British Columbia', '不列颠哥伦比亚大学'],
  ['University of California, Berkeley', '加州大学伯克利分校'],
  ['University of California, Los Angeles', '加州大学洛杉矶分校'],
  ['University of Cambridge', '剑桥大学'],
  ['University of Oxford', '牛津大学'],
  ['University of Washington', '华盛顿大学']
]);

const terms = new Map([
  ['Department of Geography', '地理系'],
  ['Department of Geography and Resource Management', '地理与资源管理学系'],
  ['Human Geography, Planning and International Development', '人文地理、规划与国际发展'],
  ['Urban Geographies', '城市地理'],
  ['Urban Planning', '城市规划'],
  ['Professor of Earth System Science', '地球系统科学教授'],
  ['Professor of Political Economy', '政治经济学教授'],
  ['Professor and Chair', '教授兼系主任']
]);

export function cleanDisplay(value) {
  return typeof value === 'string'
    ? value.normalize('NFC').replace(/[\u00AD\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/g, '').trim()
    : '';
}

export function chineseText(value) {
  const text = cleanDisplay(value);
  if (!text || text.includes('\uFFFD')) return '';
  return terms.get(text) || (/[\u3400-\u9FFF]/u.test(text) ? text : '');
}

export function chineseSchool(value) {
  const name = cleanDisplay(value);
  return schools.get(name) || chineseText(name);
}

export function chineseRole(value) {
  const named = chineseText(value);
  if (named) return named;
  const role = cleanDisplay(value);
  const ranks = [
    [/^(?:emeritus professor|professor emerit[au]s)\b/i, '荣休教授'],
    [/^(?:tenured )?assistant professor\b/i, '助理教授'],
    [/^associate professor\b/i, '副教授'],
    [/^professor\b/i, '教授'],
    [/^senior lecturer\b/i, '高级讲师'],
    [/^lecturer\b/i, '讲师'],
    [/^senior research fellow\b/i, '高级研究员'],
    [/^research fellow\b/i, '研究员'],
    [/^postdoctoral (?:researcher|fellow)\b/i, '博士后研究人员'],
    [/^(?:ph\.?d\.?|doctoral) (?:student|candidate|researcher)\b/i, '博士研究生']
  ];
  return ranks.find(([pattern]) => pattern.test(role))?.[1] || '';
}

export function isArchivedStatus(record) {
  return ['closed', 'expired'].includes(record.status) || ['closed', 'expired'].includes(record.releaseStatus);
}

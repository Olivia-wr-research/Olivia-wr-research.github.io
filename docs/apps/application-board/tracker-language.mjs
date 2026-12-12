// Only translate explicitly tagged interface strings. Application titles, notes,
// checklist labels and persisted option values must never be translated.
const key = 'nextposition-language';
let english = false;
try { english = localStorage.getItem(key) === 'en'; } catch {}
export const t = (zh, en) => english ? en : zh;

function draw() {
  document.documentElement.lang = t('zh-CN', 'en');
  document.title = t('远境 TERRAFAR · 申请清单', 'TERRAFAR · Applications');
  for (const node of document.querySelectorAll('[data-en]')) {
    node.dataset.zh ??= node.textContent;
    node.textContent = t(node.dataset.zh, node.dataset.en);
  }
  for (const [attr, field] of [['placeholder','placeholder'],['aria-label','aria']]) {
    for (const node of document.querySelectorAll('[data-' + field + '-en]')) {
      node.dataset[field+'Zh'] ??= node.getAttribute(attr);
      node.setAttribute(attr, t(node.dataset[field+'Zh'], node.dataset[field+'En']));
    }
  }
  const switcher = document.querySelector('#language');
  switcher.textContent = t('English','中文');
  switcher.lang = t('en','zh-CN');
}
document.querySelector('#language').onclick = () => {
  english = !english;
  try { localStorage.setItem(key, t('zh','en')); } catch {}
  draw();
  document.dispatchEvent(new Event('tracker-language'));
};
draw();

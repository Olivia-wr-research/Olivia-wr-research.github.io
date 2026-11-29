const reference = new URLSearchParams(location.search).get('object')?.split('|', 1)[0] || '';
if (/^(opportunity|mentor|group|department|work|report):[A-Za-z0-9._:-]{1,160}$/.test(reference)) {
  const context = document.getElementById('feedback-context');
  const input = document.getElementById('feedback-reference');
  const status = document.getElementById('copy-status');
  input.value = reference;
  context.hidden = false;
  document.getElementById('copy-reference').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(reference);
      status.textContent = '已复制编号。请在反馈表中粘贴，并说明需要修正的内容。';
    } catch {
      input.focus();
      input.select();
      status.textContent = '请复制选中的编号，并在反馈表中粘贴。';
    }
  });
}

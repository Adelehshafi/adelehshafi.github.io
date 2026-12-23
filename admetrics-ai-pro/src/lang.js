/* ---------- language: the page is written in English, fa.json has the Persian text ---------- */
const isFa = document.documentElement.lang === 'fa';
const T = (en, fa) => (isFa ? fa : en);
if (isFa) {
  document.title = 'AdMetrics AI Pro | اتوماسیون تبلیغات تلگرام';
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, node => (node.parentElement.closest('script, style') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT));
  while (walk.nextNode()) {
    const text = walk.currentNode.data, key = text.trim();
    if (Object.hasOwn(FA, key)) walk.currentNode.data = text.replace(key, FA[key]);
  }
  for (const name of ['aria-label', 'placeholder', 'title']) {
    document.querySelectorAll(`[${name}]`).forEach(el => { const key = el.getAttribute(name); if (Object.hasOwn(FA, key)) el.setAttribute(name, FA[key]); });
  }
}
document.querySelectorAll('[data-unit]').forEach(el => { el.textContent = T('', 'تومان'); });
{
  const button = document.getElementById('langBtn');
  button.textContent = T('فارسی', 'English');
  button.lang = T('fa', 'en');
  button.addEventListener('click', () => {
    const next = T('fa', 'en'), url = new URL(location.href);
    try { localStorage.setItem('admetrics-lang', next); } catch { /* the address below still carries the choice */ }
    url.searchParams.set('lang', next);
    location.replace(url);
  });
}

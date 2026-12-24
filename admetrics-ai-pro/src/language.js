/* Runs before anything is drawn: English and dark by default, Persian with ?lang=fa or the button. */
(() => {
  const root = document.documentElement;
  const kept = key => { try { return localStorage.getItem(key); } catch { return null; } };
  let lang = new URLSearchParams(location.search).get('lang');
  if (lang !== 'fa' && lang !== 'en') lang = kept('admetrics-lang');
  if (lang === 'fa') Object.assign(root, { lang: 'fa', dir: 'rtl' });
  root.dataset.theme = kept('admetrics-theme') === 'light' ? 'light' : 'dark';
})();

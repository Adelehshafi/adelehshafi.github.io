/* Runs before anything is drawn: English by default, Persian with ?lang=fa or the button. */
(() => {
  let lang = new URLSearchParams(location.search).get('lang');
  if (lang !== 'fa' && lang !== 'en') try { lang = localStorage.getItem('admetrics-lang'); } catch { /* storage is blocked */ }
  if (lang === 'fa') Object.assign(document.documentElement, { lang: 'fa', dir: 'rtl' });
})();

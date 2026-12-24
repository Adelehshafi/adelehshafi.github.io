/* ───────────── APP: painting, routes, events, failure drills ───────────── */
const ORDER = ['hero', 'trust', 'estimate', 'financing', 'insurance', 'anatomy', 'compare', 'gallery', 'inspect', 'my-inspections', 'faq'];
const say = t => { const l = $('#live'); l.textContent = ''; requestAnimationFrame(() => { l.textContent = t; }); };
let tt = 0; function toast(t) { const e = $('#toast'); e.textContent = t; if (e.showPopover) { if (e.matches(':popover-open')) e.hidePopover(); e.showPopover(); } e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => { e.classList.remove('on'); if (e.showPopover && e.matches(':popover-open')) e.hidePopover(); }, 4200); say(t); }
function paintAll() {
  const d = document.documentElement; d.lang = S.lang; d.dir = S.lang === 'fa' ? 'rtl' : 'ltr'; d.dataset.theme = S.theme; $('meta[name=theme-color]').content = S.theme === 'dark' ? '#0D1117' : '#F7F5F0';
  document.title = L('RidgeLine Roofing demo: instant roof estimate and free inspection', 'دموی سقف‌سازی RidgeLine: برآورد فوری و بازدید رایگان'); $('meta[name=description]').content = L('Interactive demo of a US roofing site: live roof cost calculator, itemized quote, insurance helper, and inspection booking for Austin and Denver.', 'نسخهٔ نمایشی سایت سقف‌سازی آمریکایی: محاسبهٔ زندهٔ هزینه، پیش‌فاکتور ریز، راهنمای بیمه و رزرو بازدید برای آستین و دنور.');
  $('#skip').textContent = L('Skip to content', 'رفتن به محتوا'); html('#bar', VIEW.bar()); html('#top', VIEW.top()); ORDER.forEach(k => html('#' + k, VIEW[k]())); html('#foot', VIEW.foot()); html('#mbar', VIEW.mbar()); $('#mbar').setAttribute('aria-label', L('Quick actions', 'دسترسی سریع')); $('#trig').setAttribute('aria-label', L('System and security inspector', 'بازرس سیستم و امنیت'));
  ORDER.forEach(k => { const s = $('#' + k), n = $('h2,h1', s); if (n) s.setAttribute('aria-label', n.textContent); }); $('#trust').setAttribute('aria-label', L('What you get', 'امکانات'));
  paintEst(); paintScope(); paintGal(); paintWiz(); paintMine(); paintZip(); paintAlerts(); paintDlg(); if (UI.tour >= 0) { const n = UI.tour; tour(n); } $$('img').forEach(checkImg);
}
function paintZip() {
  const z = UI.zipMsg; html('#zipmsg', z && (z.ok ? h`<p class="good">${ic('check')}${L(`${z.zip} is in ${T(MARKETS[z.ok].name)}. Prices are set for it.`, `${toFa(z.zip)} در ${T(MARKETS[z.ok].name)} است. قیمت‌ها تنظیم شد.`)}</p>` : z.bad ? h`<p class="er">${ic('warn')}${L('Enter 5 digits, like 78704.', '۵ رقم وارد کنید، مثل ۷۸۷۰۴.')}</p>` : h`<div class="alert">${ic('pin')}<p><b>${L(`We do not cover ${z.zip} yet (422).`, `${toFa(z.zip)} هنوز تحت پوشش نیست (۴۲۲).`)}</b> ${L('This demo has prices for two cities. Try one:', 'این نسخه برای دو شهر قیمت دارد. یکی را ببینید:')}</p><span class="row">${Object.keys(MARKETS).map(k => h`<button type="button" class="btn sm" id="zp-${k}" data-a="zipgo" data-k="${k}">${T(MARKETS[k].short)}</button>`)}</span></div>`)); $('#hzip').toggleAttribute('aria-invalid', !!z && !z.ok);
}
function paintAlerts() {
  const now = Date.now(), a = []; if (UI.cool > now) a.push(h`<p class="warn">${ic('clock')}<span><b>${L('Too many requests (429).', 'درخواست بیش از حد (۴۲۹).')}</b> <span data-t="cool">${coolTxt()}</span>${L('. Your answers are safe.', '. اطلاعات شما محفوظ است.')}</span></p>`);
  if (S.queue.length) a.push(h`<p class="warn">${ic('hail')}<span><b>${L('Storm surge (503).', 'فشار بعد از طوفان (۵۰۳).')}</b> ${L(`${S.queue.length} ${S.queue.length > 1 ? 'requests' : 'request'} saved on this device.`, `${toFa(S.queue.length)} درخواست روی این دستگاه ذخیره شد.`)} <span data-t="retry">${retryTxt()}</span></span></p>`); html('#alerts', a);
}
const retryTxt = () => { const n = Math.max(0, Math.ceil((UI.outage - Date.now()) / 1000)); return L(`Sending again in ${n} s.`, `ارسال دوباره تا ${toFa(n)} ثانیه.`); };
let tick = 0;
function watch() {
  clearInterval(tick); tick = setInterval(() => {
    const now = Date.now(); if (UI.cool && UI.cool <= now) { UI.cool = 0; paintAlerts(); paintWiz(); if (UI.dlg === 'share') paintDlg(); toast(L('You can submit again.', 'حالا می‌توانید دوباره ارسال کنید.')); }
    if (S.queue.length && UI.outage <= now) flush(); $$('[data-t=cool]').forEach(e => { e.textContent = coolTxt(); }); $$('[data-t=retry]').forEach(e => { e.textContent = retryTxt(); }); if (!UI.cool && !S.queue.length) clearInterval(tick);
  }, 500);
}
function flush() { const n = S.queue.length; S.queue.forEach(q => { const b = byRef(q.ref); if (q.kind === 'book' && b && b.status === 'pending') b.status = 'confirmed'; api('POST', q.kind === 'book' ? '/api/v1/inspections/book' : '/api/v1/estimates/share', { reference: q.ref, retry: 1 }, q.kind === 'book' ? 201 : 202, { reference: q.ref, status: 'accepted' }, uuid()); }); S.queue = []; UI.outage = 0; save(); paintAlerts(); paintMine(); if (B.step === 5) paintWiz(); if (UI.dlg === 'share' && UI.shared === 'pending') { UI.shared = 'sent'; paintDlg(); } toast(L(`Back online. ${n} saved ${n > 1 ? 'requests' : 'request'} sent.`, `دوباره وصل شد. ${toFa(n)} درخواست ذخیره‌شده ارسال شد.`)); }

/* Routes: every section has its own address. */
function route(first) {
  let k = location.hash.slice(1); if (k === 'mine') { k = 'my-inspections'; history.replaceState(null, '', '#' + k); } paintMine(); const e = k && document.getElementById(k); if (!e) return;
  if (k === 'top') scrollTo(0, 0); else { e.scrollIntoView({ block: 'start' }); const t = $('h2', e); if (t && !first) t.focus({ preventScroll: true }); }
}
function go(k) { close(); if (location.hash === '#' + k) route(); else location.hash = k; }
const setMkt = k => { S.mkt = k; save(); paintEst(false); if (B.step === 3 && !zipMarket(B.zip)) paintWiz(); logCalc(); };
let ct = 0; const logCalc = () => { save(); clearTimeout(ct); ct = setTimeout(() => { const q = quote(), e = S.est; api('POST', '/api/v1/estimates/calculate', { market: S.mkt, footprint_sqft: e.area, shape: e.shape, pitch: `${q.p}/12`, stories: e.stories, tear_off_layers: e.layers, decking_sheets: e.deck, material: e.mat, add_ons: e.add }, 200, { reference: quoteRef(), squares: q.bill / 100, total_cents: q.total, low_cents: q.low, high_cents: q.high }, uuid()); say(L(`Estimate ${usd(q.total)}`, `برآورد ${usd(q.total)}`)); }, 600); };

function drill(k) {
  close(); if (UI.tour >= 0) tour(-1);
  if (k === '409') { const mk = bookMkt(), p = B.date && B.win ? { d: B.date, w: B.win } : nextOpen(mk, today(mk)); if (B.step === 5) B = blank(); B.date = p.d; conflict(p.d, p.w); show('wiz'); }
  if (k === '422a') { UI.estErr = 1; api('POST', '/api/v1/estimates/calculate', { footprint_sqft: 9800, pitch: '26/12' }, 422, { error: 'validation_failed', fields: { footprint_sqft: '800 to 5500', pitch: '2/12 to 12/12' } }, uuid()); paintEst(false); show('ctl'); }
  if (k === '422b') { UI.zipMsg = { zip: '99999' }; $('#hzip').value = '99999'; api('GET', '/api/v1/markets/99999', null, 422, { error: 'out_of_service_area', available: ['austin', 'denver'] }); paintZip(); scrollTo(0, 0); $('#hzip').focus({ preventScroll: true }); }
  if (k === '429') { UI.cool = Date.now() + 15000; api('POST', '/api/v1/estimates/share', { burst: 12 }, 429, { error: 'rate_limited', retry_after: 15 }, uuid()); if (B.step === 5) B = blank(); goStep(4, false); paintAlerts(); show('wiz'); watch(); }
  if (k === '403') { if (B.step === 5) B = blank(); B.hp = 'https://spam.example'; refuse(); show('wizf'); }
  if (k === '503') { UI.outage = Date.now() + 8000; if (!S.queue.some(q => q.kind === 'share')) S.queue.push({ kind: 'share', ref: quoteRef() }); save(); api('POST', '/api/v1/estimates/share', { reference: quoteRef() }, 503, { error: 'storm_surge', retry_after: 8 }, uuid()); paintAlerts(); toast(L('The server is busy. Your request is saved here.', 'سرور شلوغ است. درخواست شما همین‌جا ذخیره شد.')); watch(); }
}
const show = id => $('#' + id).scrollIntoView({ block: 'start' });
async function copy(t) { try { await navigator.clipboard.writeText(t); } catch { const a = document.createElement('textarea'); a.value = t; ($('#dlg').open ? $('#dlg') : document.body).append(a); a.select(); document.execCommand('copy'); a.remove(); } toast(L('Copied', 'کپی شد')); }

const ACT = {
  lang() { const m = [...$$('main>section')].find(s => !s.hidden && s.getBoundingClientRect().bottom > 80), y = m && m.getBoundingClientRect().top; S.lang = S.lang === 'en' ? 'fa' : 'en'; if (UI.photoErr) UI.photoErr = ''; if (UI.shareErr) UI.shareErr = shareCheck(); const keep = Object.keys(UI.err).length; save(); const u = new URL(location); u.searchParams.delete('lang'); history.replaceState(null, '', u); if (keep) UI.err = check(B.step); paintAll(); if (m && scrollY > 10) scrollBy(0, m.getBoundingClientRect().top - y); },
  theme() { S.theme = S.theme === 'dark' ? 'light' : 'dark'; save(); document.documentElement.dataset.theme = S.theme; $('meta[name=theme-color]').content = S.theme === 'dark' ? '#0D1117' : '#F7F5F0'; const b = $('#b-theme'); b.setAttribute('aria-pressed', S.theme === 'dark'); b.innerHTML = val(ic(S.theme === 'dark' ? 'sun' : 'moon')); if (UI.dlg === 'menu') paintDlg(); },
  palette: () => open('palette'), menu: () => open('menu'), inspector: () => open('inspector'), share: () => open('share'), spec: () => open('spec'), wipe: () => open('wipe'), close, tour: () => { close(); tour(0); },
  tourgo: e => { const n = +e.dataset.n; tour(n > 3 ? -1 : n); }, tourinsp: () => { UI.tab = 'drill'; open('inspector'); },
  run: e => { const c = found()[+e.dataset.n]; if (!c) return; close(); c[2](); },
  preset: e => { S.est.area = +e.dataset.n; UI.estErr = null; paintEst(); logCalc(); }, esterr: () => { UI.estErr = null; paintEst(false); $('#area').focus({ preventScroll: true }); },
  mat: e => { S.est.mat = e.dataset.k; paintEst(); logCalc(); }, usemat: e => { S.mkt = e.dataset.m; S.est.mat = e.dataset.k; if (!fits(S.est.mat, S.est)) S.est.shape = 'gable'; paintEst(); logCalc(); go('estimate'); },
  print: () => doPrint(), csv: () => { download(`${quoteRef()}.csv`, 'text/csv;charset=utf-8', quoteCsv()); toast(L('CSV downloaded', 'فایل اکسل دانلود شد')); },
  layer: e => { UI.layer = +e.dataset.n; paintAna(); }, scope: e => { UI.risk = e.dataset.n === '1'; paintScope(); }, cat: e => { UI.cat = e.dataset.k; paintGal(); }, proj: e => { UI.proj = e.dataset.k; UI.ba = 50; paintGal(); },
  faq: e => { const n = +e.dataset.n; UI.faq = UI.faq === n ? -1 : n; FAQ.forEach((_, i) => { $('#q-' + i).setAttribute('aria-expanded', i === UI.faq); $('#a-' + i).hidden = i !== UI.faq; }); },
  zipgo: e => { UI.zipMsg = null; $('#hzip').value = ''; paintZip(); setMkt(e.dataset.k); go('estimate'); },
  back: () => goStep(B.step - 1), again: () => { B = blank(); UI.last = null; goStep(1); }, nophoto: () => { dropPhoto(); paintWiz(); },
  bday: e => { B.date = e.dataset.k; if (B.win && busySlot(bookMkt(), B.date, B.win)) B.win = ''; UI.err = {}; UI.slotMsg = null; paintWiz(); }, bwin: e => { B.win = e.dataset.k; UI.err = {}; UI.slotMsg = null; paintWiz(); }, alt: () => { const a = UI.slotMsg.alt; B.date = a.d; B.win = a.w; UI.slotMsg = null; paintWiz(); $('#b-next').focus(); toast(L('New time selected', 'زمان جدید انتخاب شد')); },
  resched: e => { const b = byRef(e.dataset.k); open('resched', { ref: b.ref, date: '', win: '' }); }, rday: e => { UI.arg.date = e.dataset.k; UI.arg.win = ''; paintDlg(); }, rwin: e => { UI.arg.win = e.dataset.k; paintDlg(); },
  rsave: () => { const { ref, date, win } = UI.arg, b = byRef(ref); if (busySlot(b.mkt, date, win, ref)) { UI.arg.win = ''; paintDlg(); return toast(L('That slot was just taken.', 'این نوبت همین الان گرفته شد.')); } b.date = date; b.win = win; b.seq++; api('PATCH', `/api/v1/inspections/${ref}`, { date, window: win }, 200, { reference: ref, sequence: b.seq }, uuid()); done(L('Inspection moved', 'زمان بازدید تغییر کرد')); },
  note: e => { const b = byRef(e.dataset.k); open('note', { ref: b.ref, text: b.notes }); }, cancel: e => open('cancel', { ref: e.dataset.k }),
  cancelyes: () => { const b = byRef(UI.arg.ref); b.status = 'cancelled'; b.seq++; S.queue = S.queue.filter(q => q.ref !== b.ref); api('DELETE', `/api/v1/inspections/${b.ref}`, null, 200, { reference: b.ref, status: 'cancelled' }, uuid()); paintAlerts(); done(L('Inspection cancelled. The slot is open again.', 'بازدید لغو شد و نوبت دوباره آزاد است.')); },
  remove: e => { S.list = S.list.filter(b => b.ref !== e.dataset.k); save(); paintMine(); if (B.step === 5) paintWiz(); toast(L('Removed', 'حذف شد')); $('#my-inspections h2')?.focus({ preventScroll: true }); },
  ics: e => { const b = byRef(e.dataset.k); download(`${b.ref}.ics`, 'text/calendar;charset=utf-8', icsFile(b)); toast(L('Calendar file downloaded', 'فایل تقویم دانلود شد')); }, brief: e => doPrint(e.dataset.k),
  tab: e => { UI.tab = e.dataset.k; paintDlg(); $('#dbody').scrollTop = 0; $('#t-' + UI.tab).focus(); }, diff: e => { UI.diff = +e.dataset.n; paintDlg(); }, reaudit: () => { paintDlg(); toast(L('Checked again', 'دوباره بررسی شد')); }, drill: e => drill(e.dataset.k),
  logclear: () => { UI.log = []; paintDlg(); }, logjson: () => download('ridgeline-trace.json', 'application/json', JSON.stringify(UI.log, null, 2)), curl: e => copy(curl(UI.log[+e.dataset.n])),
  wipeyes: () => { try { localStorage.removeItem(KEY); } catch { /* nothing stored */ } const lang = S.lang; Object.assign(S, restore(), { lang }); B = blank(); UI.last = null; UI.outage = UI.cool = 0; UI.taken.clear(); close(); paintAll(); toast(L('Everything was cleared', 'همه چیز پاک شد')); },
};
function done(msg) { save(); close(); paintMine(); if (B.step === 5) paintWiz(); toast(msg); }
const shareCheck = () => EMAIL.test(UI.share.trim()) ? '' : L('Enter an email like name@example.com.', 'ایمیل را مثل name@example.com وارد کنید.');
const SUBMIT = {
  none() { /* results are already live */ }, wiz: submitWiz,
  zip() { const z = toEn($('#hzip').value).trim(); if (!/^\d{5}$/.test(z)) { UI.zipMsg = { bad: 1 }; return paintZip(); } const m = zipMarket(z); UI.zipMsg = { zip: z, ok: m }; api('GET', `/api/v1/markets/${z}`, null, m ? 200 : 422, m ? { market: m, timezone: MARKETS[m].tz } : { error: 'out_of_service_area', available: ['austin', 'denver'] }); if (m) { if (!B.zip) B.zip = z; setMkt(m); if (B.step === 2) paintWiz(); go('estimate'); } paintZip(); },
  share() { UI.shareErr = shareCheck(); if (UI.shareErr) { paintDlg(); return $('#sh-mail').focus(); } if (UI.cool > Date.now()) return; const q = quote(), down = UI.outage > Date.now(), ref = quoteRef(); api('POST', '/api/v1/estimates/share', { reference: ref, ...mask({ email: UI.share.trim() }), total_cents: q.total, locale: S.lang }, down ? 503 : 202, down ? { error: 'storm_surge', queued: 'on this device' } : { status: 'accepted', simulated: true }, uuid()); if (down) { S.queue.push({ kind: 'share', ref }); paintAlerts(); } save(); UI.shared = down ? 'pending' : 'sent'; paintDlg(); $('#sh-ok').focus(); },
  note() { const b = byRef(UI.arg.ref); b.notes = $('#n-text').value.trim().slice(0, 400); b.seq++; api('PATCH', `/api/v1/inspections/${b.ref}`, mask({ notes: b.notes }), 200, { reference: b.ref }, uuid()); done(L('Note saved', 'توضیح ذخیره شد')); },
};
const INPUT = {
  area: v => { S.est.area = +v; UI.estErr = null; paintEst(); logCalc(); }, label: v => { S.est.label = v.slice(0, 60); save(); }, code: v => { S.est.code = toEn(v).slice(0, 20); paintEst(false); logCalc(); },
  down: (v, e) => { const n = clamp(+toEn(v).replace(/\D/g, '') || 0, 0, S.fin.mode === 'pct' ? 50 : Math.floor(quote().total / 100)); if (e && toEn(v).replace(/\D/g, '') !== String(n)) e.value = dg(n); S.fin.down = n; save(); paintEst(false); },
  ded: v => { S.ins.ded = +v; save(); paintIns(); }, home: v => { S.ins.home = +v; save(); paintIns(); }, age: v => { S.ins.age = +v; save(); paintIns(); },
  pq: v => { UI.q = v; UI.sel = 0; const e = $('#pq'), at = e.selectionStart; paintDlg(); $('#pq').setSelectionRange(at, at); }, 'sh-mail': v => { UI.share = v; }, 'n-text': v => { UI.arg.text = v; },
};
const CHANGE = {
  mkt: v => setMkt(v), hm: v => setMkt(v), mm: v => setMkt(v), shape: v => est('shape', v), pitch: v => est('pitch', +v), stories: v => est('stories', +v), layers: v => est('layers', +v), deck: v => est('deck', +v), add: (v, e) => est('add', e.checked ? [...S.est.add, v] : S.est.add.filter(k => k !== v)),
  term: v => { S.fin.term = v; save(); paintEst(false); }, tier: v => { S.fin.tier = v; save(); paintEst(false); }, dmode: v => { const t = quote().total, f = S.fin; if (v !== f.mode) { f.down = v === 'usd' ? Math.round(t * f.down / 10000) : clamp(Math.round(f.down * 10000 / t), 0, 50); f.mode = v; } $('#down').value = dg(f.down); save(); paintEst(false); },
  imode: v => { S.ins.mode = v; save(); paintIns(); }, chk: (v, e) => { S.chk[+v] = e.checked; save(); paintIns(); },
};
const est = (k, v) => { S.est[k] = v; UI.estErr = null; paintEst(['shape', 'pitch', 'stories'].includes(k)); logCalc(); };

function events() {
  addEventListener('error', e => { if (e.target instanceof HTMLImageElement && e.target.dataset.fb) fallback(e.target); }, true);
  document.addEventListener('click', e => { const t = e.target.closest('[data-a]'); if (t && !t.disabled) { if (t.tagName !== 'A') e.preventDefault(); ACT[t.dataset.a]?.(t); } else { const a = e.target.closest('a[href^="#"]'); if (a) { if ($('#dlg').open) close(); if (a.hash === '#inspect' && B.step === 5) { B = blank(); UI.last = null; paintWiz(); } if (a.hash === location.hash) route(); } } if (e.target === $('#dlg')) close(); });
  document.addEventListener('submit', e => { e.preventDefault(); SUBMIT[e.target.dataset.s]?.(); });
  document.addEventListener('input', e => { const t = e.target; if (t.dataset.i) INPUT[t.dataset.i]?.(t.value, t); const k = t.dataset.b; if (!k || t.type === 'radio' || t.type === 'checkbox') return; if (k === 'phone') { const end = t.selectionStart === t.value.length; B.phone = phoneMask(t.value); if (t.value !== B.phone) { t.value = B.phone; if (end) t.setSelectionRange(B.phone.length, B.phone.length); } } else B[k] = k === 'zip' ? toEn(t.value).replace(/\D/g, '') : t.value; if (k === 'zip' && (B.zip.length === 5 || $('.tz b'))) { const at = t.selectionStart; if (B.zip.length === 5) UI.err = zipMarket(B.zip) ? {} : { zip: check(2).zip }; paintWiz(); $('#b-zip').setSelectionRange(at, at); } });
  document.addEventListener('change', e => { const t = e.target; if (t.dataset.c) CHANGE[t.dataset.c]?.(t.value, t); if (t.id === 'b-file') takePhoto(t.files[0]); const k = t.dataset.b; if (k && t.type === 'radio') { B[k] = t.value; if (UI.err[k]) { delete UI.err[k]; paintWiz(); } } if (k && t.type === 'checkbox') { B[k] = t.checked; if (UI.err[k]) { delete UI.err[k]; paintWiz(); } } });
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); return UI.dlg === 'palette' ? close() : open('palette'); }
    const t = e.target; if (t.id === 'pq') { const n = found().length; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); UI.sel = (UI.sel + (e.key === 'ArrowDown' ? 1 : -1) + n) % n || 0; paintDlg(); $('#p-' + UI.sel)?.scrollIntoView({ block: 'nearest' }); } if (e.key === 'Enter') { e.preventDefault(); ACT.run({ dataset: { n: UI.sel } }); } }
    if (t.id === 'hnd') { const v = { ArrowLeft: UI.ba - 5, ArrowDown: UI.ba - 5, ArrowRight: UI.ba + 5, ArrowUp: UI.ba + 5, Home: 0, End: 100 }[e.key]; if (v !== undefined) { e.preventDefault(); setBa(v); } }
    if (t.matches?.('g[role=button]') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); ACT.layer(t); }
    const fw = S.lang === 'fa' ? 'ArrowLeft' : 'ArrowRight', bk = S.lang === 'fa' ? 'ArrowRight' : 'ArrowLeft'; if (t.matches?.('[role=tab]') && (e.key === fw || e.key === bk)) { const i = TABS.findIndex(x => x[0] === UI.tab); ACT.tab({ dataset: { k: TABS[(i + (e.key === fw ? 1 : 3)) % 4][0] } }); }
    if (t.matches?.('.mat') && /^Arrow/.test(e.key)) { e.preventDefault(); const l = $$('.mat:not(:disabled)'), i = l.indexOf(t), n = l[(i + (e.key === fw || e.key === 'ArrowDown' ? 1 : l.length - 1)) % l.length].id; ACT.mat($('#' + n)); $('#' + n).focus(); }
    if (e.key === 'Escape' && UI.tour >= 0 && !$('#dlg').open) { tour(-1); $('#b-tour').focus({ preventScroll: true }); }
  });
  let drag = false; const at = e => { const r = $('#ba').getBoundingClientRect(); setBa((e.clientX - r.left) / r.width * 100); };
  document.addEventListener('pointerdown', e => { const b = e.target.closest?.('#ba'); if (!b || e.button) return; drag = true; at(e); b.classList.add('drag'); if (e.pointerType === 'mouse') { e.preventDefault(); $('#hnd').focus({ preventScroll: true }); } });
  addEventListener('pointermove', e => { if (drag) at(e); }); const end = () => { drag = false; $('#ba')?.classList.remove('drag'); }; addEventListener('pointerup', end); addEventListener('pointercancel', end);
  document.addEventListener('dragover', e => { const d = e.target.closest?.('#drop'); if (d) { e.preventDefault(); d.classList.add('over'); } }); document.addEventListener('dragleave', e => e.target.closest?.('#drop')?.classList.remove('over')); document.addEventListener('drop', e => { if (e.target.closest?.('#drop')) { e.preventDefault(); takePhoto(e.dataTransfer.files[0]); } });
  $('#dlg').addEventListener('close', () => { UI.dlg = null; const f = opener && document.getElementById(opener); if (f && visible(f)) f.focus({ preventScroll: true }); opener = null; });
  addEventListener('hashchange', () => route()); addEventListener('beforeprint', () => { if (!brief) html('#print', printHtml()); }); addEventListener('afterprint', () => { brief = null; });
  const io = new IntersectionObserver(l => l.forEach(x => { const a = $(`#top nav a[href="#${x.target.id}"]`); if (a) x.isIntersecting ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); }), { rootMargin: '-45% 0px -50%' }); ORDER.forEach(k => io.observe($('#' + k)));
  /* On phones the inspector button slides to the screen edge while a control is under it. */
  let st = 0; const dodge = () => { const t = $('#trig'); if (innerWidth >= 768) return t.classList.remove('tuck'); const top = innerHeight - 124 - 8, end = top + 60, rtl = S.lang === 'fa', a = rtl ? 8 : innerWidth - 60, z = a + 52; t.classList.toggle('tuck', $$('main .btn,main button,main input,main textarea,main .hnd,main .lb,main label,main summary').some(e => { if (!visible(e)) return false; const r = e.getBoundingClientRect(); return r.bottom > top && r.top < end && r.right > a && r.left < z; })); };
  addEventListener('scroll', () => { clearTimeout(st); st = setTimeout(dodge, 120); }, { passive: true }); addEventListener('resize', () => { clearTimeout(st); st = setTimeout(dodge, 120); }); setTimeout(dodge, 400);
}
events(); paintAll(); route(true); logCalc(); if (S.queue.length) { UI.outage = Date.now() + 5000; paintAlerts(); watch(); }

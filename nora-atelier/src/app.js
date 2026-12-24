/* ───────────── Frame, routes and events ───────────── */
const route = () => { const x = decodeURIComponent(location.hash.slice(1)); return x === 'orders' ? { v: 'orders' } : x === 'admin' ? { v: 'admin' } : x.startsWith('v=') ? { v: 'verify', d: x.slice(2) } : x.startsWith('p-') ? { v: 'shop', p: x.slice(2) } : { v: 'shop' }; };
const NAV = [['shop', 'فروشگاه', ''], ['orders', 'سفارش‌های من', 'سفارش‌ها'], ['admin', 'پنل مدیریت', 'مدیریت']];
const nav = cls => h('nav.nav.' + cls, { 'aria-label': 'بخش‌های سایت' }, NAV.map(([v, t, s]) => h('a', { href: v === 'shop' ? '#shop' : '#' + v, 'data-n': v, 'data-a': 'nav', 'aria-current': route().v === v ? 'page' : null }, cls === 'mob' && s ? s : t, v === 'orders' && DB.orders.some(o => o.mine) && h('span.dot', null, h('span.sr', null, 'تعداد '), num(DB.orders.filter(o => o.mine).length)))), cls === 'mob' && sizer());
const sizer = () => h('div.size', { role: 'group', 'aria-label': 'اندازهٔ متن' }, [['متن کوچک‌تر', 'آ−'], ['اندازهٔ معمولی', 'آ'], ['متن بزرگ‌تر', 'آ+']].map(([t, s], i) => h('button', { type: 'button', 'data-a': 'size', 'data-v': i, 'aria-label': t, title: t, 'aria-pressed': String(pref.size === i) }, s)));
function paintBars() {
  const n = cart.reduce((s, l) => s + l.qty, 0), t = totals(lines(), coupon, '');
  swap($('#top'), h('div.in', null, h('a.logo', { href: '#', 'data-a': 'nav', 'data-n': 'shop', 'aria-label': DB.settings.name + '، صفحهٔ اصلی' }, mark(), h('b', null, DB.settings.name)), nav('desk'), h('div.tl', null, sizer(), iconBtn(pref.theme === 'dark' ? 'حالت روشن' : 'حالت تاریک', 'theme', pref.theme === 'dark' ? 'sun' : 'moon', { id: 'themebtn' }), h('button.cartb', { type: 'button', id: 'cartbtn', 'data-a': 'cart', 'aria-label': `سبد خرید، ${plural(n)}` }, ic('bag'), h('span.w', null, 'سبد خرید'), h('span.c' + (n ? '' : '.z'), null, num(n))))));
  swap($('#subnav'), nav('mob')); $('#ann').textContent = DB.settings.announce; $('#annbar').hidden = !DB.settings.announce;
  const b = $('#mbar'), show = n > 0 && ['shop', 'orders'].includes(route().v); b.hidden = !show; if (show) swap(b, h('div', null, h('small', null, plural(n)), h('b', null, toman(t.total))), btn('دریافت رسید', 'cart', { class: 'pri', 'data-k': 'mb' }, 'receipt'));
  document.title = { shop: '', orders: 'سفارش‌های من | ', admin: 'پنل مدیریت | ', verify: 'بررسی رسید | ' }[route().v] + `${DB.settings.name} | ${DB.settings.tag}`;
}
let shown = '';
function paintAll(flash) {
  const r = route(); paintBars(); const root = $('#view-root');
  if (r.v === 'shop') { if (shown !== 'shop' || !$('#grid')) root.replaceChildren(...shopView()); else { const s = $('.slip'), n = slip(); if (s && n) s.replaceWith(n); } paintGrid(flash); }
  else if (r.v === 'orders') swap(root, ordersView()); else if (r.v === 'admin') paintAdmin(); else if (shown !== location.hash) swap(root, verifyView(r.d));
  shown = r.v === 'verify' ? location.hash : r.v; root.dataset.v = r.v; paintCart(); if (V) paintView(); if (R) paintReceipt();
}
function go() {
  const r = route(), was = shown; if (was !== r.v) { $$('dialog[open]').forEach(d => d.close()); }
  paintAll(); if (was && was !== r.v) { scrollTo(0, 0); $('#main').focus({ preventScroll: true }); if (r.v === 'orders') api('GET', '/api/v1/orders?mine=1', { quick: true }); if (r.v === 'admin') api('GET', '/api/v1/admin/products', { quick: true }); }
  if (r.p) openView(r.p);
}
const toShop = () => { $$('dialog[open]').forEach(d => d.close()); if (route().v !== 'shop') location.hash = ''; setTimeout(() => $('#shop')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }), 40); };
function applyPref() { const r = document.documentElement; r.dataset.theme = pref.theme; r.dataset.size = pref.size; $('meta[name=theme-color]').content = pref.theme === 'dark' ? '#12110F' : '#FAF8F4'; store.set(PREF, pref); }

const ACT = {
  close: e => e.closest('dialog').close(), nav(e, ev) { if (e.dataset.n === 'shop') { ev.preventDefault(); if (route().v !== 'shop') location.hash = ''; else if (e.closest('.nav')) toShop(); else scrollTo({ top: 0 }); } }, 'goto-shop'(e, ev) { ev.preventDefault(); toShop(); }, 'to-shop': toShop,
  size(e) { pref.size = +e.dataset.v; applyPref(); paintBars(); $$('.size button').filter(b => b.checkVisibility())[pref.size]?.focus(); }, theme() { pref.theme = pref.theme === 'dark' ? 'light' : 'dark'; applyPref(); paintBars(); },
  tour: () => tour(0), 'tour-go': e => tour(+e.dataset.v), insp: () => openInspector(), itab(e) { I.tab = e.dataset.t; paintInsp(); },
  cat(e) { F.cat = e.dataset.c; paintGrid(); logQuery(); }, clear() { Object.assign(F, { q: '', cat: 'all', stock: false }); $('#q').value = ''; $('#only').checked = false; paintGrid(); $('#q').focus(); },
  view: e => openView(e.dataset.id),
  add(e) { const p = byId(e.dataset.id); if (!p) return; if (p.colors.length > 1 || p.opts.length > 1) return openView(p.id, true); if (addLine(p.id, p.colors[0] || '', p.opts[0] || '', 1)) toast(`«${p.name}» به سبد اضافه شد.`); },
  'v-qty'(e) { V.qty += +e.dataset.d; paintView(); }, 'v-add'() { const p = byId(V.id); if ((p.colors.length && !V.color) || (p.opts.length && !V.opt)) { V.need = true; paintView(); const m = $('#view .miss'); m?.scrollIntoView({ block: 'center' }); $('input', m)?.focus(); return; } if (addLine(V.id, V.color, V.opt, V.qty)) openCart(1); else paintView(); },
  async 'v-link'() { toast(await copy(productUrl(byId(V.id))) ? 'لینک محصول کپی شد.' : 'کپی نشد. لینک را از نوار نشانی بردارید.'); },
  cart: () => openCart(1), qty(e) { const l = cart.find(x => lineKey(x) === e.dataset.key); if (!l) return; l.qty = Math.max(1, l.qty + +e.dataset.d); C.msg = ''; C.key = ''; saveCart(); paintBars(); paintCart(); },
  rm(e) { const i = cart.findIndex(x => lineKey(x) === e.dataset.key), [l] = cart.splice(i, 1), done = () => { C.key = ''; C.msg = ''; saveCart(); paintBars(); paintCart(); }; done(); toast('کالا از سبد حذف شد.', { undo: () => { cart.splice(i, 0, l); done(); } }); },
  'coupon-off'() { coupon = ''; C.key = ''; paintCart(); paintBars(); }, 'to-form'() { cart.forEach(l => { l.seen = byId(l.id)?.price || l.seen; }); saveCart(); C.step = 2; C.msg = ''; paintCart(); $('#c-name')?.focus(); }, 'to-cart'() { C.step = 1; C.msg = ''; paintCart(); },
  rcpt: e => openReceipt(e.dataset.id), 'tg-sent'(e) { const o = DB.orders.find(x => x.id === (e.dataset.id || R)); if (!o) return; api('POST', `/api/v1/orders/${o.id}/telegram`, { quick: true }); if (o.status === 'new') { o.status = 'wait'; save(); setTimeout(() => { if (route().v === 'orders') paintAll(); }, 300); } }, 'tg-app'(e) { ACT['tg-sent'](e); },
  async 'r-copy'() { toast(await copy(receiptText(DB.orders.find(o => o.id === R))) ? 'متن رسید کپی شد. در تلگرام بچسبانید.' : 'کپی نشد. متن پیش‌نمایش را با دست انتخاب کنید.'); }, async 'o-copy'(e) { toast(await copy(receiptText(DB.orders.find(o => o.id === e.dataset.id))) ? 'متن رسید کپی شد.' : 'کپی نشد. رسید را باز کنید و متن را انتخاب کنید.'); },
  async 'r-png'(e) { const o = DB.orders.find(x => x.id === R); e.disabled = true; try { download(`resid-${o.id}.png`, await receiptPng(o)); toast('عکس رسید ذخیره شد.'); } catch { toast('ساخت عکس انجام نشد. از چاپ یا کپی متن استفاده کنید.', { bad: true }); } e.disabled = false; },
  async 'r-share'() { const o = DB.orders.find(x => x.id === R); try { await navigator.share({ files: [new File([await receiptPng(o)], `resid-${o.id}.png`, { type: 'image/png' })], title: 'رسید ' + o.id }); } catch (x) { if (x.name !== 'AbortError') toast('اشتراک‌گذاری انجام نشد. عکس را دانلود کنید.', { bad: true }); } },
  'r-print': () => print(), again(e) { const o = DB.orders.find(x => x.id === e.dataset.id); let miss = 0; o.items.forEach(i => { const p = byId(i.id), n = p ? Math.min(i.qty, room(i.id)) : 0; if (n < i.qty) miss++; if (n > 0) { const l = cart.find(x => lineKey(x) === lineKey(i)); if (l) l.qty += n; else cart.push({ id: i.id, color: i.color, opt: i.opt, qty: n, seen: p.price }); } }); saveCart(); paintBars(); openCart(1); if (miss) toast('بعضی کالاها به اندازهٔ قبل موجود نبود.', { bad: true }); },
  'toast-undo'() { const f = toast.undo; $$('.toast').forEach(t => t.remove()); f?.(); toast('به حالت قبل برگشت.'); }, 'ask-yes'() { const f = ask.fn; $('#ask').close(); f?.(); },
  atab(e) { A.tab = e.dataset.t; A.pct = null; paintAdmin(); }, lock() { openNow = false; try { sessionStorage.removeItem(UNLOCK); } catch { /* storage is off */ } paintAdmin(); },
  preset(e) { $('#n-opts').value = e.dataset.v; N.opts = e.dataset.v.split('، '); syncForm(); }, 'n-clear'() { const was = N.id; N = blank(); nInfo = ''; if (was) A.tab = 'price'; paintAdmin(); },
  pct(e) { A.pct = +e.dataset.v || null; paintAdmin(); },
  async 'bulk-go'() { const d = A.pct, old = DB.products.map(p => ({ id: p.id, price: p.price, was: p.was, at: p.at })), keep = d < 0 && A.was; const r = await api('PATCH', '/api/v1/admin/products/prices', { key: 'bulk-' + rid(8), body: { percent: d, round: 10000, count: old.length }, run() { DB.products.forEach(p => { const n = bulk(p, d); if (n === p.price) return; if (keep) p.was = Math.max(p.was, p.price); p.price = n; if (p.was <= n) p.was = 0; p.at = Date.now(); }); save(); return { status: 200, data: { updated: old.length } }; } }); if (r.ok) { A.pct = null; A.undo = old; paintAll(); toast(`قیمت ${plural(old.length)} به‌روز شد.`, { undo: ACT['bulk-undo'] }); } },
  'bulk-undo'() { if (!A.undo) return; A.undo.forEach(o => { const p = byId(o.id); if (p) Object.assign(p, o); }); A.undo = null; save(); api('POST', '/api/v1/admin/products/prices/undo', { quick: true }); paintAll(); },
  async 'list-copy'() { toast(await copy(listText()) ? 'لیست قیمت امروز کپی شد. در کانال تلگرام بچسبانید.' : 'کپی نشد.'); }, async 'post-copy'(e) { toast(await copy(postText(byId(e.dataset.id))) ? 'متن پست با قیمت و لینک کپی شد.' : 'کپی نشد.'); },
  'p-edit'(e) { N = clone(byId(e.dataset.id)); nInfo = ''; A.tab = 'up'; paintAdmin(); $('#n-name').focus(); scrollTo(0, 0); }, 'p-del'(e) { const i = DB.products.findIndex(p => p.id === e.dataset.id), p = DB.products[i]; ask('حذف محصول', `«${p.name}» از فروشگاه برداشته شود؟ رسیدهای قبلی تغییری نمی‌کنند.`, 'حذف شود', () => { DB.products.splice(DB.products.indexOf(byId(p.id)), 1); save(); api('DELETE', '/api/v1/admin/products/' + p.id, { quick: true }); paintAll(); toast('محصول حذف شد.', { undo: () => { DB.products.splice(i, 0, p); save(); paintAll(); } }); }); },
  ost(e) { A.st = e.dataset.v; paintAdmin(); }, csv() { download('sefareshha.csv', csvOrders(), 'text/csv;charset=utf-8'); api('GET', '/api/v1/admin/orders.csv', { quick: true }); toast('فایل اکسل سفارش‌ها ذخیره شد.'); },
  json() { download('nora-poshtiban.json', JSON.stringify({ app: 'nora', ...DB, savedAt: Date.now() }), 'application/json'); toast('فایل پشتیبان ذخیره شد.'); }, reset() { ask('بازنشانی داده‌های نمونه', 'محصولات، قیمت‌ها، سفارش‌ها و تنظیمات به حالت اول برمی‌گردد.', 'بازنشانی شود', () => { const old = DB, oc = cart; DB = seedDb(); cart = []; saveCart(); save(); N = blank(); A.undo = null; paintAll(); toast('داده‌های نمونه برگشت.', { undo: () => { DB = old; cart = oc; save(); saveCart(); paintAll(); } }); }); },
  drill(e) { e.disabled = true; drill(e.dataset.v); }, arm(e) { armed = e.dataset.v; paintInsp(); }, audit() { I.audit = selfAudit(); paintInsp(); },
};
document.addEventListener('click', ev => { const e = ev.target.closest('[data-a]'); if (e && !e.disabled) ACT[e.dataset.a]?.(e, ev); });

const FORM = {
  coupon() { const v = $('#cp').value.trim(), k = Object.keys(COUPONS).find(x => norm(x) === norm(v)); if (!k) return fieldError('cp', v ? 'این کد درست نیست یا تمام شده است.' : 'کد را بنویسید.'); coupon = k; C.key = ''; paintCart(); paintBars(); toast(`${fa(COUPONS[k])}٪ تخفیف اعمال شد.`); }, order: submitOrder,
  tgset() { const v = tgId($('#r-tg').value); if (!v) return fieldError('r-tg', 'آیدی حداقل ۵ حرف لاتین دارد، مثل نمونهٔ داخل کادر.'); DB.settings.tg = v; save(); paintReceipt(); toast('ثبت شد. رسیدها به همین آیدی می‌روند.'); },
  pin() { if (latin($('#pin').value).trim() !== PIN) { fieldError('pin', 'رمز درست نیست. رمز نمایشی ۱۲۳۴ است.'); $('#pin').select(); return; } openNow = true; try { sessionStorage.setItem(UNLOCK, '1'); } catch { /* storage is off */ } api('POST', '/api/v1/admin/session', { quick: true, run: () => ({ status: 200 }) }); paintAdmin(); $('#at-' + A.tab)?.focus(); }, product: publish,
  async settings() { const raw = $('#s-tg').value.trim(), tg = tgId(raw), name = str($('#s-name').value, 40), fee = id => latin($(id).value).trim() ? digits($(id).value) : null; fieldError('s-name', name ? '' : 'نام فروشگاه را بنویسید.'); fieldError('s-tg', raw && !tg ? 'آیدی حداقل ۵ حرف لاتین دارد و با عدد شروع نمی‌شود.' : ''); if (!name || (raw && !tg)) return; const s = cleanSettings({ name, tg, phone: latin($('#s-phone').value), post: fee('#s-post'), courier: fee('#s-courier'), announce: $('#s-ann').value }); await api('PUT', '/api/v1/admin/settings', { body: s, run() { DB.settings = s; save(); return { status: 200 }; } }); paintAll(); toast('تنظیمات ذخیره شد.'); },
};
document.addEventListener('submit', ev => { ev.preventDefault(); FORM[ev.target.dataset.f]?.(); });

let logT; const logQuery = () => { clearTimeout(logT); logT = setTimeout(() => api('GET', '/api/v1/products?' + new URLSearchParams({ q: F.q, category: F.cat, sort: F.sort, in_stock: F.stock }), { quick: true, run: () => ({ status: 200, data: { count: found().length } }) }), 350); };
/* Group digits while typing, and keep the caret next to the same digit. */
function money(e) { const at = latin(e.value.slice(0, e.selectionStart)).replace(/\D/g, '').length, v = digits(e.value); e.value = v ? num(v) : latin(e.value).replace(/\D/g, '') ? '۰' : ''; let i = 0, n = 0; while (i < e.value.length && n < at) if (/[۰-۹]/.test(e.value[i++])) n++; e.setSelectionRange(i, i); return v; }
document.addEventListener('input', ev => {
  const e = ev.target, d = e.dataset; if ('money' in d) money(e);
  if (e.id === 'q') { F.q = e.value; paintGrid(); logQuery(); } else if (e.id === 'aq') { A.q = e.value; paintAdmin(); } else if (e.id === 'oq') { A.oq = e.value; paintAdmin(); }
  else if (d.c) { C[d.c] = e.value; C.key = ''; if (e.getAttribute('aria-invalid')) fieldError(e.id, ''); if (d.c === 'mobile') { const s = e.selectionStart; e.value = fa(e.value); C.mobile = e.value; e.setSelectionRange(s, s); } }
  else if (d.n) { N[d.n] = d.n === 'price' || d.n === 'was' ? digits(e.value) : d.n === 'stock' ? Math.min(9999, digits(e.value)) : d.n === 'opts' ? e.value.split(/[،,]/).map(x => str(x, 20)).filter(Boolean).slice(0, 12) : e.value; if (d.n === 'stock') e.value = fa(latin(e.value).replace(/\D/g, '').slice(0, 4)); if (e.getAttribute('aria-invalid')) fieldError(e.id, ''); syncForm(); }
  else if (d.i === 'v-color') { V.color = e.value; paintView(); } else if (d.i === 'v-opt') { V.opt = e.value; paintView(); } else if (d.i === 'n-color') { N.colors = $$('[data-i=n-color]:checked').map(x => x.value); syncForm(); }
  else if (d.stock) e.value = fa(latin(e.value).replace(/\D/g, '').slice(0, 4));
});
document.addEventListener('change', ev => {
  const e = ev.target, d = e.dataset;
  if (e.id === 'sort') { F.sort = e.value; paintGrid(); logQuery(); } else if (e.id === 'only') { F.stock = e.checked; paintGrid(); logQuery(); } else if (e.name === 'ship') { C.ship = e.value; C.key = ''; paintCart(); }
  else if (e.id === 'file') { usePhotos(e.files); } else if (e.id === 'jf') { if (e.files[0]) restore(e.files[0]); e.value = ''; } else if (e.id === 'keepwas') A.was = e.checked;
  else if (e.id === 'pctx') { const v = parseInt(latin(e.value).replace('−', '-').replace(/[^\d-]/g, ''), 10); A.pct = v ? Math.max(-50, Math.min(100, v)) : null; paintAdmin(); }
  else if (d.price) patch(d.price, { price: digits(e.value) }, 'price'); else if (d.stock) { const n = Math.min(9999, digits(e.value)); patch(d.stock, { stock: n, on: n > 0 }, 'stock'); } else if (d.on) { const p = byId(d.on); patch(d.on, { on: e.checked, stock: e.checked && !p.stock ? 1 : p.stock }, 'stock'); }
  else if (d.ost) { const o = DB.orders.find(x => x.id === d.ost); o.status = e.value; save(); api('PATCH', `/api/v1/admin/orders/${o.id}`, { quick: true, body: { status: e.value } }); paintAdmin(); toast(`وضعیت سفارش: ${STATUS[o.status]}`); }
});
document.addEventListener('keydown', ev => {
  const t = ev.target; if (t.matches?.('[role=tab]') && /^Arrow(Left|Right)$|^Home$|^End$/.test(ev.key)) { const l = $$('[role=tab]', t.parentElement), i = l.indexOf(t), n = ev.key === 'Home' ? 0 : ev.key === 'End' ? l.length - 1 : (i + (ev.key === 'ArrowLeft' ? 1 : -1) + l.length) % l.length; ev.preventDefault(); const id = l[n].id; l[n].click(); $('#' + id)?.focus(); }
  if (ev.key === 'Enter' && (t.dataset?.price || t.dataset?.stock)) { ev.preventDefault(); t.blur(); }
});
/* Photos can be dropped or pasted anywhere on the upload tab. */
const uploading = () => route().v === 'admin' && openNow && A.tab === 'up';
document.addEventListener('dragover', e => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); if (uploading()) $('#dz')?.classList.add('over'); } });
document.addEventListener('dragleave', e => { if (!e.relatedTarget) $('#dz')?.classList.remove('over'); });
document.addEventListener('drop', e => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); $('#dz')?.classList.remove('over'); if (uploading()) usePhotos(e.dataTransfer.files); } });
document.addEventListener('paste', e => { const f = [...(e.clipboardData?.files || [])]; if (f.length && uploading()) { e.preventDefault(); usePhotos(f); } });
/* Printing copies the open receipt to the top of the page, so Ctrl+P gives the same clean sheet as the button. */
addEventListener('beforeprint', () => { const o = DB.orders.find(x => x.id === R); $('#print').replaceChildren(...(o ? [paper(o)] : [])); document.documentElement.classList.toggle('pr', !!o); });
addEventListener('afterprint', () => { $('#print').replaceChildren(); document.documentElement.classList.remove('pr'); });
/* A price changed in one tab reaches the shop open in another tab at once. */
addEventListener('storage', e => { if (e.key === KEY) { const old = new Map(DB.products.map(p => [p.id, p.price])); DB = readDb(store.get(KEY)) || seedDb(); paintAll(DB.products.filter(p => old.get(p.id) !== p.price).map(p => p.id)); } else if (e.key === CART) { cart = store.get(CART) || []; paintBars(); paintCart(); } });
addEventListener('nora:log', () => { if ($('#insp') && I.tab === 'log') paintInsp(); });
addEventListener('nora:photos', e => { Object.assign(PHOTO, e.detail); $$('img[data-pic]').forEach(i => { const p = byId(i.dataset.pic); if (p) i.src = srcOf(p); }); const m = $('#heroimg'); if (m && PHOTO[m.dataset.key]) m.src = PHOTO[m.dataset.key]; });
addEventListener('hashchange', go); addEventListener('resize', placeTour);
applyPref(); go(); api('GET', '/api/v1/products', { quick: true, run: () => ({ status: 200, data: { count: DB.products.length } }) });
/* The page ends above the bottom bar, whatever its height, so nothing can sit under it. */
new ResizeObserver(() => document.documentElement.style.setProperty('--dock', $('#dock').offsetHeight + 'px')).observe($('#dock'));

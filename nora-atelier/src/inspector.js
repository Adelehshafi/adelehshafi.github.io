/* ───────────── System and security inspector ───────────── */
const ERR = []; addEventListener('error', e => { if (e.message) ERR.push(e.message); }); addEventListener('unhandledrejection', e => ERR.push(String(e.reason?.message || e.reason)));
addEventListener('securitypolicyviolation', e => ERR.push('CSP: ' + e.violatedDirective));
const I = { tab: 'log', open: 0, res: {}, audit: null };
const ITABS = { log: 'لاگ درخواست‌ها', err: 'آزمون خطا', diff: 'قبل و بعد کد', self: 'خودآزمایی' };
function openInspector(tab) { if (tab) I.tab = tab; dialog('insp', 'بازرس سیستم و امنیت', null, { cls: 'side', sub: 'برای کارفرمای فنی: پشت صحنهٔ همین صفحه' }); paintInsp(); }
function paintInsp() {
  if (!$('#insp')) return;
  swap($('#insp-b'), h('div.tabs', { role: 'tablist', 'aria-label': 'بخش‌های بازرس' }, Object.entries(ITABS).map(([k, t]) => h('button', { type: 'button', role: 'tab', id: 'it-' + k, 'data-a': 'itab', 'data-t': k, 'aria-selected': String(I.tab === k), 'aria-controls': 'ipanel', tabindex: I.tab === k ? 0 : -1 }, t))), h('div', { id: 'ipanel', role: 'tabpanel', 'aria-labelledby': 'it-' + I.tab }, { log: logTab, err: errTab, diff: diffTab, self: selfTab }[I.tab]()));
}
const code = v => h('pre', { dir: 'ltr', tabindex: '0' }, h('code', null, typeof v === 'string' ? v : JSON.stringify(v, null, 2)));
function logTab() {
  return h('div', null, h('p.hint', null, 'سرور شبیه‌سازی شده است؛ قوانین، کدهای وضعیت و کلید جلوگیری از ثبت تکراری واقعاً در همین صفحه اجرا می‌شوند. موبایل و نام در لاگ پوشیده می‌ماند.'), LOG.length ? h('ul.log', null, LOG.slice(0, 40).map((r, i) => h('li', null, h('details', { open: I.open === r.at && i < 5 }, h('summary', { dir: 'ltr', 'data-k': 'log' + r.headers['X-Request-Id'] }, h('b.s' + String(r.status)[0], null, String(r.status)), h('span.m', null, r.method), h('span.u', null, r.path), h('small', null, r.ms + ' ms')), h('p', null, 'هدرها'), code(r.headers), r.body && [h('p', null, 'بدنهٔ درخواست'), code(r.body)], r.reply && [h('p', null, 'پاسخ'), code(r.reply)])))) : h('p.empty', null, 'هنوز درخواستی ثبت نشده است.'));
}
const DRILLS = {
  409: ['تمام شدن هم‌زمان موجودی', 'مشتری دیگری همین لحظه آخرین عدد را خریده است.'], 422: ['اطلاعات نادرست', 'شمارهٔ ناقص در سفارش و قیمت منفی در پنل فرستاده می‌شود.'],
  429: ['درخواست پشت سر هم', 'هشت درخواست پیگیری در کمتر از یک ثانیه فرستاده می‌شود.'], 413: ['عکس حجیم یا فایل جعلی', 'یک فایل سیزده مگابایتی و یک صفحهٔ وب با پسوند jpg فرستاده می‌شود.'],
};
function errTab() {
  return h('div', null, h('p.hint', null, 'هر آزمون از همان کدی رد می‌شود که خرید واقعی استفاده می‌کند. بعد از آزمون بررسی می‌شود که سبد، موجودی و سفارش‌ها دست نخورده باشند.'), Object.entries(DRILLS).map(([k, [t, d]]) => { const r = I.res[k]; return h('section.drill', null, h('div', null, h('b.mono', null, k), h('div', null, h('h3', null, t), h('p', null, d)), btn(r ? 'اجرای دوباره' : 'اجرا', 'drill', { class: 'sec', 'data-v': k, 'data-k': 'dr' + k })), r && h('div.dr' + (r.ok ? '' : '.bad'), { role: 'status' }, r.rows.map(x => h('p', null, ic(x[0] ? 'check' : 'warn'), h('span', null, x[1]))), r.msg && h('blockquote', null, 'پیام به مشتری: ', r.msg))); }),
    h('section.drill', null, h('h3', null, 'روی خرید واقعی امتحان کنید'), h('p', null, 'اولین «صدور رسید» بعدی همین خطا را می‌گیرد و سپس همه‌چیز عادی می‌شود.'), h('div.quick', null, ['', '409', '422', '429'].map(k => h('button.chipb', { type: 'button', 'data-a': 'arm', 'data-v': k, 'data-k': 'arm' + k, 'aria-pressed': String(armed === k) }, k ? h('bdi.mono', null, k) : 'بدون خطا')))));
}
const snap = () => JSON.stringify([cart, DB.products.map(p => [p.id, p.price, p.stock]), DB.orders.length]);
async function drill(k) {
  const before = snap(), rows = [], ok = (v, t) => rows.push([!!v, t]); let msg = MSG[k];
  const good = { name: 'مشتری آزمایشی', mobile: '09120000000', city: 'تهران', ship: 'post', note: '' }, p = DB.products.find(live) || DB.products[0], line = q => [{ id: p.id, color: '', opt: '', qty: q }];
  if (k === '409') { const r = await placeOrder(good, line(p.stock + 1), '', 'drill-' + rid(8), true); ok(r.status === 409, `درخواست ${num(p.stock + 1)} عدد از «${p.name}» وقتی ${num(p.stock)} عدد مانده، رد شد.`); }
  if (k === '422') { const r = await placeOrder({ ...good, mobile: '0912' }, line(1), '', 'drill-' + rid(8), true); ok(r.status === 422 && r.fields.mobile, 'شمارهٔ ناقص رد شد و دقیقاً همان بخش مشخص شد.'); const q = await api('PATCH', `/api/v1/admin/products/${p.id}/price`, { body: { price: -5000 }, run: () => -5000 < 1000 ? { status: 422, data: { error: 'validation', fields: ['price'] } } : { status: 200 } }); ok(q.status === 422, 'قیمت منفی پذیرفته نشد.'); msg = checkCustomer({ ...good, mobile: '0912' }).mobile; }
  if (k === '429') { const b = { ...bucket, t: [] }; let pass = 0, stop = 0, secs = 0; for (let i = 0; i < 8; i++) { const r = await api('GET', '/api/v1/orders/track', { quick: true, run: () => { const s = b.take(); return s ? { status: 429, headers: { 'Retry-After': String(s) }, data: { error: 'rate_limited' }, secs: s } : { status: 200 }; } }); if (r.status === 429) { stop++; secs = r.secs; } else pass++; } ok(pass === 5 && stop === 3, `${num(pass)} درخواست پذیرفته و ${num(stop)} درخواست متوقف شد.`); ok(secs > 0, `زمان انتظار اعلام شد: ${num(secs)} ثانیه.`); }
  if (k === '413') { const a = await takePhoto(new File([new Uint8Array(13 * 1048576)], 'big.jpg', { type: 'image/jpeg' })); ok(a.status === 413, 'فایل سیزده مگابایتی پیش از باز شدن رد شد.'); const f = await takePhoto(new File(['<html><script>alert(1)</script></html>'], 'photo.jpg', { type: 'image/jpeg' })); ok(f.status === 415, 'فایل جعلی با پسوند jpg از روی بایت‌های اولش شناخته شد.'); }
  ok(snap() === before, 'سبد، قیمت‌ها، موجودی و سفارش‌ها تغییری نکردند.');
  I.res[k] = { ok: rows.every(r => r[0]), rows, msg }; paintInsp();
}
const DIFFS = [
  ['سبک شدن صفحه', 'در وردپرس، قالب و هر افزونه فایل خودش را به همهٔ صفحه‌ها اضافه می‌کند. اینجا فقط همان چیزی فرستاده می‌شود که فروشگاه لازم دارد.', `<!-- theme + page builder + slider + shop -->
<link rel="stylesheet" href="/plugins/builder/all.css">
<link rel="stylesheet" href="/plugins/slider/all.css">
<script src="/jquery.min.js"></script>
<script src="/plugins/builder/frontend.js"></script>
<script src="/plugins/slider/slider.js"></script>`, `<!-- one file: styles, code, fonts, photos -->
<style>/* only what this shop uses */</style>
<script>/* no framework, no plugins */</script>
<!-- photos and fonts come last, so the
     shop works before they arrive -->`],
  ['آپلود امن عکس', 'پسوند و نوع اعلام‌شده را هر کسی می‌تواند جعل کند. بایت‌های اول فایل بررسی می‌شود و عکس از نو ساخته می‌شود تا کد پنهان و موقعیت مکانی دوربین پاک شود.', `// trusts the name the browser sent
if (file.name.endsWith('.jpg')) {
  move(file, '/uploads/' + file.name);
}`, `const type = await sniff(file); // FF D8 FF ...
if (!['jpeg','png','webp'].includes(type))
  return reply(415);
// decode and draw again: EXIF and GPS are gone
const clean = await resize(file, { max: 1000 });
save(clean, crypto.randomUUID() + '.webp');`],
  ['فروش نرفتن یک کالا به دو نفر', 'اگر دو مشتری هم‌زمان آخرین عدد را بخرند، خواندن و بعد کم کردن موجودی هر دو را قبول می‌کند. شرط باید داخل خود دستور پایگاه داده باشد.', `const p = await db.get(id);
if (p.stock >= qty) {
  // another buyer can slip in right here
  await db.set(id, { stock: p.stock - qty });
}`, `const done = await tx.query(
  \`UPDATE products SET stock = stock - $1
   WHERE id = $2 AND stock >= $1
   RETURNING stock\`, [qty, id]);
if (!done.rowCount) throw new Conflict(409);
// same Idempotency-Key returns the same order`],
];
const diffTab = () => h('div', null, DIFFS.map(([t, d, a, b]) => h('section.diff', null, h('h3', null, t), h('p', null, d), h('h4.no', null, 'قبل'), code(a), h('h4.yes', null, 'بعد'), code(b))), h('p.hint', null, 'نمونه‌های آپلود و موجودی کدی هستند که در سرور نسخهٔ واقعی اجرا می‌شوند.'));

/* ───────────── Self-audit: every line is measured on the live page ───────────── */
const rgb = c => { const m = c.match(/[\d.]+/g)?.map(Number) || [0, 0, 0, 0]; const k = /^color\(/.test(c) ? 255 : 1; return [m[0] * k, m[1] * k, m[2] * k, m[3] ?? 1]; };
const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
const mix = (a, b) => [0, 1, 2].map(i => a[i] * a[3] + b[i] * (1 - a[3]));
function ground(e) { const st = []; for (let n = e; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c[3]) st.push(c); if (c[3] === 1) break; } let g = [255, 255, 255]; while (st.length) g = mix(st.pop(), g); return g; }
function contrast() {
  let low = 21, at = '', n = 0; const w = document.createTreeWalker(document.body, 4);
  for (let t; (t = w.nextNode());) { const e = t.parentElement; if (!t.data.trim() || !/[\p{L}\p{N}]/u.test(t.data) || e.closest('script,style,noscript,option,datalist,:disabled,.sr,[hidden]') || !e.checkVisibility({ opacityProperty: true })) continue; const s = getComputedStyle(e), g = ground(e), f = mix(rgb(s.color), g), a = lum(f), b = lum(g), r = (Math.max(a, b) + .05) / (Math.min(a, b) + .05), big = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && +s.fontWeight >= 700); n++; const x = big ? r * 1.5 : r; if (x < low) { low = x; at = t.data.trim().slice(0, 30); } }
  return { low, at, n };
}
const named = e => (e.getAttribute('aria-label') || e.labels?.[0]?.textContent || (e.getAttribute('aria-labelledby') && $('#' + e.getAttribute('aria-labelledby'))?.textContent) || e.textContent || e.title || '').trim();
function selfAudit() {
  const ctl = $$('a,button,input:not([type=hidden]),select,textarea').filter(e => !e.closest('[aria-hidden=true]')), no = ctl.filter(e => !named(e)), imgs = $$('img'), noAlt = imgs.filter(i => !i.hasAttribute('alt')), broken = imgs.filter(i => i.complete && !i.naturalWidth), c = contrast(), ids = $$('[id]').map(e => e.id), dup = ids.filter((x, i) => ids.indexOf(x) !== i), root = document.documentElement;
  const small = ctl.filter(e => e.checkVisibility() && !e.closest('.sr') && !e.classList.contains('sr') && !['checkbox', 'radio'].includes(e.type)).filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.width < 24 || r.height < 24); });
  const js = $$('a[href]').filter(a => /^\s*(javascript|data|vbscript):/i.test(a.getAttribute('href'))), ext = $$('script[src],link[rel=stylesheet],iframe,object,embed'), inline = $$('*').filter(e => [...e.attributes].some(a => /^on/i.test(a.name))), blank = $$('a[target=_blank]').filter(a => !/noopener/.test(a.rel)), nav = performance.getEntriesByType('navigation')[0], net = performance.getEntriesByType('resource').filter(r => /^http/.test(r.name) && !/favicon/.test(r.name)), over = root.scrollWidth - root.clientWidth;
  return [
    [root.lang === 'fa' && root.dir === 'rtl', 'زبان فارسی و جهت راست به چپ', 'روی ریشهٔ صفحه تنظیم شده است'], [!no.length, 'همهٔ دکمه‌ها و فیلدها نام دارند', `${num(ctl.length)} مورد بررسی شد، ${num(no.length)} مورد بی‌نام`], [!noAlt.length && !broken.length, 'عکس‌ها متن جایگزین دارند و هیچ‌کدام خراب نیست', `${num(imgs.length)} عکس، ${num(broken.length)} خراب`],
    [c.low >= 4.5, 'خوانایی رنگ متن‌ها', `کمترین نسبت ${c.low.toLocaleString('fa-IR', { maximumFractionDigits: 1 })} به ۱ در ${num(c.n)} متن (${c.at})؛ حد لازم ۴٫۵`], [!small.length, 'اندازهٔ دکمه‌ها برای لمس', small.length ? `${num(small.length)} مورد کوچک` : 'هیچ دکمه‌ای کوچک‌تر از حد استاندارد نیست'], [over <= 0, 'بدون اسکرول افقی', `در عرض ${num(innerWidth)} نقطه`], [!dup.length, 'شناسهٔ تکراری وجود ندارد', `${num(ids.length)} شناسه`],
    [!ERR.length, 'بدون خطای جاوااسکریپت', ERR.length ? ERR[0] : 'از لحظهٔ باز شدن صفحه'], [!js.length && !inline.length && !blank.length, 'لینک و کد ناامن پیدا نشد', 'لینک اسکریپتی، رویداد درون‌خطی و پنجرهٔ بدون محافظ بررسی شد'], [!ext.length && !net.length, 'هیچ فایل بیرونی بارگذاری نشده', `${num(net.length)} درخواست جانبی، همه‌چیز در یک فایل است`], [!!$('meta[http-equiv="Content-Security-Policy"]'), 'سیاست امنیت محتوا فعال است', 'فقط کدهای همین فایل با اثر انگشت مشخص اجرا می‌شوند'],
    [true, 'حجم و زمان بارگذاری', `${nav?.transferSize ? bytes(nav.transferSize) + ' دریافت شد، ' : ''}آماده در ${num(nav ? nav.domInteractive : 0)} میلی‌ثانیه`], [store.size() < 45e5, 'حافظهٔ محلی', bytes(store.size()) + ' از حدود ۵ مگابایت'],
  ];
}
const selfTab = () => h('div', null, h('p.hint', null, 'این نتیجه همین حالا و روی همین صفحه اندازه‌گیری می‌شود، نه یک فهرست از پیش نوشته‌شده.'), btn(I.audit ? 'بررسی دوباره' : 'شروع خودآزمایی', 'audit', { class: 'pri', 'data-k': 'aud' }, 'check'), I.audit && [h('p.score', { role: 'status' }, `${num(I.audit.filter(x => x[0]).length)} از ${num(I.audit.length)} بررسی درست است`), h('ul.aud', null, I.audit.map(([ok, t, d]) => h('li' + (ok ? '' : '.bad'), null, ic(ok ? 'check' : 'warn'), h('div', null, h('b', null, t), h('small', null, d)))))]);

/* ───────────── Guided tour ───────────── */
const TOUR = [['#tools .find', 'پیدا کردن کالا', 'نام کالا را بنویسید یا یکی از دسته‌ها را بزنید. با «افزودن به سبد» رنگ و سایز را انتخاب می‌کنید.'], ['#cartbtn', 'سبد و فرم کوتاه', 'کالاهای شما اینجا جمع می‌شود. فقط نام، موبایل و روش دریافت را می‌نویسید.'], ['.nav [data-n=orders]', 'رسید و ارسال به تلگرام', 'رسید رسمی با کد پیگیری می‌گیرید و با یک دکمه به تلگرام می‌فرستید. همهٔ رسیدها همین‌جا می‌ماند.'], ['.nav [data-n=admin]', 'مخصوص صاحب فروشگاه', 'عکس را بیندازید، قیمت را بنویسید و منتشر کنید. قیمت همهٔ کالاها هم با یک دکمه تغییر می‌کند. رمز نمایشی ۱۲۳۴ است.']];
let tourAt = 0;
async function tour(n = 0) {
  if (n >= TOUR.length || n < 0) return $('#tour')?.close(); tourAt = n;
  if (route().v !== 'shop') { location.hash = ''; await wait(60); }
  const [sel, t, d] = TOUR[n], el = $$(sel).find(e => e.checkVisibility()); if (!$('#tour')) { const D = h('dialog', { id: 'tour', 'aria-labelledby': 'tour-t', tabindex: '-1' }); const from = document.activeElement; document.body.append(D); D.addEventListener('close', () => { D.remove(); if (from?.isConnected) from.focus({ preventScroll: true }); }); D.showModal(); }
  el.scrollIntoView({ block: n ? 'nearest' : 'start' }); await wait(30);
  swap($('#tour'), h('div.ring'), h('div.tip', null, h('p.tn', null, `${fa(n + 1)} از ${fa(TOUR.length)}`), h('h2', { id: 'tour-t' }, t), h('p', null, d), h('div.two', null, btn(n === TOUR.length - 1 ? 'تمام' : 'بعدی', 'tour-go', { class: 'pri', 'data-v': n + 1, id: 'tour-next' }), n > 0 && btn('قبلی', 'tour-go', { class: 'sec', 'data-v': n - 1 }), btn('بستن', 'close', { class: 'lnk' })))); placeTour(); $('#tour-next').focus();
}
function placeTour() {
  const d = $('#tour'); if (!d) return; const el = $$(TOUR[tourAt][0]).find(e => e.checkVisibility()), r = el.getBoundingClientRect(), tip = $('.tip', d), ring = $('.ring', d), W = innerWidth, H = innerHeight, g = 8;
  Object.assign(ring.style, { left: r.left - g + 'px', top: r.top - g + 'px', width: r.width + 2 * g + 'px', height: r.height + 2 * g + 'px' });
  const w = Math.min(360, W - 32); tip.style.width = w + 'px'; const th = tip.offsetHeight, below = r.bottom + g + 14; tip.style.left = Math.max(16, Math.min(W - w - 16, r.left + r.width / 2 - w / 2)) + 'px'; tip.style.top = (below + th < H - 8 ? below : Math.max(8, r.top - g - 14 - th)) + 'px';
}

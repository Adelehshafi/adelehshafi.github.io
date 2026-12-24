/* ───────────── Text and numbers ───────────── */
const fa = v => String(v).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
const latin = v => String(v ?? '').replace(/[۰-۹]/g, d => d.charCodeAt(0) - 1776).replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632);
const num = n => Math.round(n).toLocaleString('fa-IR');
const toman = n => num(n) + ' تومان';
const digits = v => { const d = latin(v).replace(/[^\d]/g, ''); return d ? Number(d.slice(0, 12)) : 0; };
const norm = s => latin(s).toLowerCase().replace(/ي|ى/g, 'ی').replace(/ك/g, 'ک').replace(/[أإآ]/g, 'ا').replace(/ة|ۀ/g, 'ه').replace(/ؤ/g, 'و').replace(/[\u064B-\u065F\u0670\u200c\u200f\u200e]/g, '').replace(/\s+/g, ' ').trim();
const mobileOf = v => latin(v).replace(/[\s\-()\u200c-\u200f]/g, '').replace(/^(\+98|0098|98)(?=9\d{9}$)/, '0');
const bytes = n => n < 1024 ? fa(n) + ' بایت' : n < 1048576 ? num(n / 1024) + ' کیلوبایت' : (n / 1048576).toLocaleString('fa-IR', { maximumFractionDigits: 1 }) + ' مگابایت';
const plural = n => num(n) + ' کالا';
const off = p => p.was > p.price ? Math.round((1 - p.price / p.was) * 100) : 0;
const live = p => p.on && p.stock > 0;
const ZONE = 'Asia/Tehran', DTF = o => new Intl.DateTimeFormat('fa-IR-u-ca-persian', { timeZone: ZONE, ...o });
const dLong = DTF({ day: 'numeric', month: 'long', year: 'numeric' }), dTime = DTF({ hour: '2-digit', minute: '2-digit' }), dDay = DTF({ year: 'numeric', month: 'numeric', day: 'numeric' }), dYear = DTF({ year: 'numeric' });
const jYear = t => latin(dYear.format(t)).replace(/\D/g, '');
const when = t => { const a = dDay.format(t); return a === dDay.format(Date.now()) ? 'امروز، ساعت ' + dTime.format(t) : a === dDay.format(Date.now() - 864e5) ? 'دیروز' : dLong.format(t); };
function words(n) {
  if (!n) return 'صفر';
  const one = ['', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نه', 'ده', 'یازده', 'دوازده', 'سیزده', 'چهارده', 'پانزده', 'شانزده', 'هفده', 'هجده', 'نوزده'], ten = ['', '', 'بیست', 'سی', 'چهل', 'پنجاه', 'شصت', 'هفتاد', 'هشتاد', 'نود'], hun = ['', 'صد', 'دویست', 'سیصد', 'چهارصد', 'پانصد', 'ششصد', 'هفتصد', 'هشتصد', 'نهصد'], big = ['', ' هزار', ' میلیون', ' میلیارد'];
  const three = x => [hun[x / 100 | 0], ...(x % 100 < 20 ? [one[x % 100]] : [ten[x % 100 / 10 | 0], one[x % 10]])].filter(Boolean).join(' و ');
  const out = []; for (let i = 0; n; i++, n = Math.floor(n / 1000)) if (n % 1000) out.unshift(three(n % 1000) + big[i]);
  return out.join(' و ');
}
const wait = ms => new Promise(r => setTimeout(r, ms));
const rid = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => (b % 36).toString(36)).join('');

/* ───────────── DOM: nodes are built, never parsed, so typed text can only ever be text ───────────── */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
function h(tag, props, ...kids) {
  const [name, ...cls] = tag.split('.'), e = document.createElement(name || 'div');
  if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(props || {})) {
    if (v === false || v == null) continue;
    if (k === 'style') for (const [a, b] of Object.entries(v)) e.style.setProperty(a, b);
    else if (k === 'value') e.value = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  add(e, kids); return e;
}
function add(e, kids) { for (const k of kids.flat(9)) if (k != null && k !== false && k !== '') e.append(k); return e; }
/* Replace the children and put the keyboard focus back where it was. */
function swap(box, ...kids) {
  const f = document.activeElement, key = box.contains(f) && (f.id ? '#' + CSS.escape(f.id) : f.dataset.k ? `[data-k="${CSS.escape(f.dataset.k)}"]` : '');
  const top = box.scrollTop, caret = key && f.selectionStart != null && f.tagName === 'INPUT' ? [f.selectionStart, f.selectionEnd] : null; box.replaceChildren(); add(box, kids); box.scrollTop = top;
  if (key) { const n = $(key, box); if (n && !n.disabled) { n.focus({ preventScroll: true }); if (caret) try { n.setSelectionRange(...caret); } catch { /* not a text field */ } } else if (box.closest('dialog')) box.closest('dialog').focus(); }
}
const btn = (label, a, props = {}, icon) => h('button' + (props.class ? '.' + props.class.split(' ').join('.') : ''), { type: 'button', 'data-a': a, ...props, class: null }, icon && ic(icon), label && h('span', null, label));
const iconBtn = (label, a, icon, props = {}) => h('button.ib' + (props.class ? '.' + props.class : ''), { type: 'button', 'data-a': a, title: label, ...props, class: null, 'aria-label': label }, ic(icon));

/* ───────────── Storage ───────────── */
const KEY = 'nora:v1:' + SAMPLE, PREF = 'nora:v1:pref', CART = KEY + ':cart';
const mem = {};
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return mem[k] ?? null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { mem[k] = v; return false; } },
  size() { try { return Object.keys(localStorage).filter(k => k.startsWith('nora:')).reduce((s, k) => s + k.length + localStorage.getItem(k).length, 0); } catch { return 0; } },
};
const clone = v => JSON.parse(JSON.stringify(v));
const seedDb = () => clone({ v: 1, settings: SEED.settings, products: SEED.products, orders: SEED.orders });
const OK_IMG = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]+=*$/;
const str = (v, n) => String(v ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, n);
const TIME = 9e15;
const int = (v, max = 99e9) => Number.isFinite(+v) && +v >= 0 ? Math.min(Math.round(+v), max) : 0;
const list = (v, n, len) => Array.isArray(v) ? v.slice(0, n).map(x => str(x, len)).filter(Boolean) : [];
/* Every product, order and setting read from storage or a backup file goes through these. */
const cleanProduct = p => ({ id: str(p.id, 12).replace(/\D/g, '') || String(300 + Math.random() * 600 | 0), name: str(p.name, 80) || 'بدون نام', cat: SEED.cats.includes(p.cat) ? p.cat : SEED.cats[0], price: int(p.price), was: int(p.was), stock: int(p.stock, 9999), on: p.on !== false, colors: list(p.colors, 8, 20).filter(c => COLORS[c]), optLabel: str(p.optLabel, 20), opts: list(p.opts, 12, 20), img: OK_IMG.test(p.img) || /^(svg:)?[a-z-]{2,12}$/.test(p.img) ? p.img : '', tag: TAGS[p.tag] ? p.tag : '', desc: str(p.desc, 400), at: int(p.at, TIME) || Date.now(), made: int(p.made, TIME) || Date.now() });
const cleanOrder = o => { const items = (Array.isArray(o.items) ? o.items : []).slice(0, 60).map(x => ({ id: str(x.id, 12), name: str(x.name, 80), color: str(x.color, 20), opt: str(x.opt, 20), optLabel: str(x.optLabel, 20), qty: int(x.qty, 9999) || 1, price: int(x.price) })); return { id: /^NR-\d{4}-\d{4}$/.test(o.id) ? o.id : 'NR-1405-0000', key: str(o.key, 60), at: int(o.at, TIME) || Date.now(), name: str(o.name, 60), mobile: /^09\d{9}$/.test(o.mobile) ? o.mobile : '', city: str(o.city, 40), ship: SHIP[o.ship] ? o.ship : 'pickup', fee: o.fee == null ? null : int(o.fee), note: str(o.note, 300), items, sub: int(o.sub), off: int(o.off), coupon: str(o.coupon, 20), total: int(o.total), status: STATUS[o.status] ? o.status : 'new', sample: !!o.sample, mine: !!o.mine }; };
const tgId = v => { const s = latin(v).trim().replace(/^(https?:\/\/)?(www\.)?(t\.me|telegram\.me)\//i, '').replace(/^@/, '').split(/[/?#]/)[0]; return /^[A-Za-z][A-Za-z0-9_]{4,31}$/.test(s) ? s : ''; };
const cleanSettings = s => ({ name: str(s.name, 40) || SEED.settings.name, tag: SEED.settings.tag, tg: tgId(s.tg), phone: str(s.phone, 20), post: s.post == null ? null : int(s.post, 99e6), courier: s.courier == null ? null : int(s.courier, 99e6), announce: str(s.announce, 140) });
function readDb(d) {
  if (!d || typeof d !== 'object' || d.v !== 1 || !Array.isArray(d.products) || !Array.isArray(d.orders) || !d.settings) return null;
  const ids = new Set(), products = d.products.slice(0, 500).map(cleanProduct).filter(p => !ids.has(p.id) && ids.add(p.id));
  return { v: 1, settings: cleanSettings(d.settings), products, orders: d.orders.slice(0, 2000).map(cleanOrder) };
}
let DB = readDb(store.get(KEY)) || seedDb();
const save = () => store.set(KEY, DB);
const byId = id => DB.products.find(p => p.id === id);
const pref = { theme: 'light', size: 1, ...store.get(PREF) };

/* ───────────── Cart: lines keep choices only. Prices always come from the live product. ───────────── */
let cart = (Array.isArray(store.get(CART)) ? store.get(CART) : []).map(l => ({ id: str(l.id, 12), color: str(l.color, 20), opt: str(l.opt, 20), qty: int(l.qty, 999) || 1, seen: int(l.seen) })).slice(0, 40);
let coupon = '';
const lineKey = l => [l.id, l.color, l.opt].join('|');
const saveCart = () => store.set(CART, cart);
const inCart = id => cart.filter(l => l.id === id).reduce((s, l) => s + l.qty, 0);
const room = id => { const p = byId(id); return p && live(p) ? p.stock - inCart(id) : 0; };
const lines = () => cart.map(l => { const p = byId(l.id); return { ...l, p, k: lineKey(l), bad: !p || !live(p) ? 'gone' : inCart(l.id) > p.stock ? 'over' : '', sum: p ? p.price * l.qty : 0 }; });
const feeOf = ship => ship === 'post' ? DB.settings.post : ship === 'courier' ? DB.settings.courier : 0;
function totals(ls, code, ship) {
  const sub = ls.reduce((s, l) => s + (l.bad === 'gone' ? 0 : l.sum), 0), pct = COUPONS[code] || 0, cut = Math.floor(sub * pct / 100 / 1000) * 1000, fee = ship ? feeOf(ship) : null;
  return { sub, off: cut, fee, total: sub - cut + (fee || 0) };
}

/* ───────────── Simulated API. Rules are real, the network is not. ───────────── */
const LOG = []; let armed = '';
const hush = b => b && JSON.parse(JSON.stringify(b, (k, v) => k === 'mobile' ? String(v).replace(/^(.{4}).*(.{2})$/, '$1•••••$2') : k === 'name' && b.mobile ? String(v).slice(0, 1) + '•••' : k === 'image' ? '[binary]' : v));
async function api(method, path, { body, key, run, quick } = {}) {
  const t = performance.now(); if (!quick) await wait(60 + Math.random() * 90);
  const r = run ? await run() : { status: 200 };
  const headers = { Accept: 'application/json', 'X-Request-Id': rid(8), ...(body && { 'Content-Type': 'application/json' }), ...(key && { 'Idempotency-Key': key }), ...r.headers };
  LOG.unshift({ at: Date.now(), method, path, status: r.status, ms: Math.max(1, Math.round(performance.now() - t)), headers, body: hush(body), reply: hush(r.data) }); LOG.length = Math.min(LOG.length, 80);
  dispatchEvent(new Event('nora:log')); return { ok: r.status < 400, ...r };
}
const bucket = { t: [], take(max = 5, span = 2e4) { const n = Date.now(); this.t = this.t.filter(x => n - x < span); if (this.t.length >= max) return Math.ceil((span - (n - this.t[0])) / 1000); this.t.push(n); return 0; } };
const MSG = {
  409: 'موجودی این کالا همین الان تغییر کرد. سبد شما سر جایش است؛ تعداد را اصلاح کنید و دوباره بزنید.',
  422: 'بعضی از اطلاعات درست نیست. بخش‌های قرمز را اصلاح کنید.',
  429: 'چند بار پشت سر هم درخواست دادید. چند ثانیه صبر کنید و دوباره بزنید.',
  413: 'حجم عکس بیشتر از ۱۲ مگابایت است. عکس کوچک‌تری انتخاب کنید.',
  507: 'حافظهٔ مرورگر پر شده است. چند عکس قدیمی را حذف کنید و دوباره امتحان کنید.',
};
const checkCustomer = c => { const e = {}; if (norm(c.name).replace(/[^\p{L}]/gu, '').length < 3) e.name = 'نام و نام خانوادگی را کامل بنویسید.'; if (!/^09\d{9}$/.test(c.mobile)) e.mobile = 'شماره موبایل باید ۱۱ رقم باشد و با ۰۹ شروع شود.'; if (!SHIP[c.ship]) e.ship = 'روش دریافت را انتخاب کنید.'; if (['post', 'courier'].includes(c.ship) && norm(c.city).length < 2) e.city = 'نام شهر را بنویسید.'; return e; };
function placeOrder(c, wanted, code, key, dry) {
  return api('POST', '/api/v1/orders/receipt', { key, body: { ...c, coupon: code || undefined, items: wanted.map(l => ({ id: l.id, color: l.color, option: l.opt, qty: l.qty })) }, run() {
    const again = DB.orders.find(o => o.key === key); if (again) return { status: 200, headers: { 'Idempotent-Replayed': 'true' }, data: { id: again.id }, order: again };
    const forced = armed; if (!dry) armed = '';
    const secs = forced === '429' ? 8 : dry ? 0 : bucket.take(); if (secs) return { status: 429, headers: { 'Retry-After': String(secs) }, data: { error: 'rate_limited' }, secs };
    const fields = checkCustomer(c); if (forced === '422') fields.mobile = 'سرور این شماره را نپذیرفت. دوباره بررسی کنید.';
    if (Object.keys(fields).length) return { status: 422, data: { error: 'validation', fields: Object.keys(fields) }, fields };
    const need = {}; wanted.forEach(l => { need[l.id] = (need[l.id] || 0) + l.qty; });
    const short = Object.keys(need).filter(id => { const p = byId(id); return !p || !live(p) || p.stock < need[id]; });
    if (forced === '409' && !short.length) short.push(wanted[0].id);
    if (short.length || !wanted.length) return { status: 409, data: { error: 'stock_conflict', items: short }, short };
    if (dry) return { status: 201, data: { dry: true } };
    const before = clone(DB), ls = wanted.map(l => { const p = byId(l.id); return { ...l, p, sum: p.price * l.qty }; }), t = totals(ls, code, c.ship), at = Date.now();
    let id; do id = `NR-${jYear(at)}-${1000 + crypto.getRandomValues(new Uint32Array(1))[0] % 9000}`; while (DB.orders.some(o => o.id === id));
    const order = cleanOrder({ id, key, at, ...c, fee: t.fee, items: ls.map(l => ({ id: l.id, name: l.p.name, color: l.color, opt: l.opt, optLabel: l.p.optLabel, qty: l.qty, price: l.p.price })), sub: t.sub, off: t.off, coupon: t.off ? code : '', total: t.total, status: 'new', mine: true });
    Object.keys(need).forEach(pid => { byId(pid).stock -= need[pid]; }); DB.orders.unshift(order);
    if (!save()) { DB = before; return { status: 507, data: { error: 'storage_full' } }; }
    return { status: 201, data: { id, total: order.total }, order };
  } });
}

/* ───────────── Photo intake: real type check, resize, re-encode (which also drops EXIF and GPS) ───────────── */
const MAX_FILE = 12 * 1048576;
async function sniff(file) {
  const b = new Uint8Array(await file.slice(0, 16).arrayBuffer()), hex = [...b].map(x => x.toString(16).padStart(2, '0')).join(''), asc = String.fromCharCode(...b);
  return hex.startsWith('ffd8ff') ? 'jpeg' : hex.startsWith('89504e470d0a1a0a') ? 'png' : asc.startsWith('RIFF') && asc.slice(8, 12) === 'WEBP' ? 'webp' : /^GIF8/.test(asc) ? 'gif' : asc.slice(4, 8) === 'ftyp' && /hei|mif/.test(asc.slice(8, 12)) ? 'heic' : '';
}
async function checkPhoto(file) {
  if (file.size > MAX_FILE) return { status: 413, msg: MSG[413] };
  const type = await sniff(file);
  if (type === 'heic') return { status: 415, msg: 'این عکس با فرمت مخصوص آیفون ذخیره شده است. در تنظیمات دوربین گزینهٔ «سازگارترین» را بزنید یا از عکس اسکرین‌شات بگیرید.' };
  if (!type) return { status: 415, msg: 'این فایل عکس نیست. فقط عکس با پسوند jpg، png یا webp پذیرفته می‌شود.' };
  return { status: 200, type };
}
async function takePhoto(file) {
  return api('POST', '/api/v1/uploads/image', { body: { filename: str(file.name, 60), size: file.size, type: file.type || 'unknown' }, async run() {
    const c = await checkPhoto(file); if (c.status !== 200) return { status: c.status, data: { error: c.status === 413 ? 'payload_too_large' : 'unsupported_media_type' }, msg: c.msg };
    let bmp; try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { return { status: 415, data: { error: 'decode_failed' }, msg: 'این عکس خراب است و باز نمی‌شود. عکس دیگری انتخاب کنید.' }; }
    let max = 1000, q = .82, url = '', w, hh;
    for (let i = 0; i < 7; i++) {
      const k = Math.min(1, max / bmp.width, max * 1.4 / bmp.height); w = Math.max(1, Math.round(bmp.width * k)); hh = Math.max(1, Math.round(bmp.height * k));
      const cv = document.createElement('canvas'); cv.width = w; cv.height = hh; const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, hh); x.drawImage(bmp, 0, 0, w, hh);
      url = cv.toDataURL('image/webp', q); if (!url.startsWith('data:image/webp')) url = cv.toDataURL('image/jpeg', q);
      if (url.length < 21e4 && (url.length * .75 <= file.size || q < .6)) break; if (i % 2) max *= .82; else q -= .12;
    }
    bmp.close(); const after = Math.round((url.length - url.indexOf(',')) * .75);
    return { status: 201, data: { width: w, height: hh, bytes: after }, url, w, h: hh, before: file.size, after };
  } });
}
/* A cell that starts like a formula is stored as text, so Excel cannot run it. */
const csvCell = v => { let s = String(v ?? '').replace(/\r?\n/g, ' '); if (/^\s*[=+\-@\t]/.test(s)) s = "'" + s; return /[",;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const csvText = rows => '\ufeff' + rows.map(r => r.map(csvCell).join(',')).join('\r\n');
function download(name, data, type) { const a = h('a', { href: URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type })), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* older browsers and file: pages */ }
  const t = h('textarea', { readonly: true, class: 'sr' }); t.value = text; ($$('dialog[open]').pop() || document.body).append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { ok = false; } t.remove(); return ok;
}

/* ───────────── CORE: safe templating, state, formatting ───────────── */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
/** h`...` escapes every interpolated value. Only markup that h itself built passes through untouched. */
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
const val = v => v == null || v === false || v === true ? '' : v instanceof Raw ? v.s : Array.isArray(v) ? v.map(val).join('') : escapeHtml(v);
const h = (s, ...v) => new Raw(s.reduce((o, x, i) => o + val(v[i - 1]) + x));
const paint = (el, raw) => { if (!(raw instanceof Raw)) throw new TypeError('paint() takes h`` output only'); el.innerHTML = raw.s; };
const ic = n => new Raw(`<svg class="ic" viewBox="0 0 16 16" aria-hidden="true">${ICONS[n]}</svg>`);

const on = x => x ? 'true' : 'false';
/** Signs sit to the left of the number in both directions. */
const minus = s => (S.lang === 'fa' ? '\u200e' : '') + '−' + s, signed = (up, s) => (S.lang === 'fa' ? '\u200e' : '') + (up ? '+' : '−') + s;

const KEY = 'meridian:v1';
const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(16).padStart(2, '0')).join('');
const DAY = 864e5;
const freshDraft = () => ({ id: uid(), inc: 'FOB', hub: 0, split: true, terms: 'net', promo: '', ref: '', note: '' });
const defaults = () => ({
  lang: 'en', theme: 'light', cur: { en: 'USD', fa: 'IRT' }, role: 'gold', cart: { ...SEED_CART }, draft: freshDraft(),
  f: { q: '', cat: -1, stock: 'all', ordered: false, sort: 'cat' }, open: ['MRD-1042'],
  orders: seedOrders(), tpl: [
    { id: uid(), n: ['Showroom refit, spring', 'تجهیز شوروم، بهار'], at: Date.now() - 21 * DAY, cart: { 'MRD-1042': 24, 'MRD-1048': 32, 'MRD-1061': 48, 'MRD-2010': 40 } },
    { id: uid(), n: ['Monthly hardware top-up', 'شارژ ماهانهٔ یراق'], at: Date.now() - 9 * DAY, cart: { 'MRD-3005': 200, 'MRD-3012': 100, 'MRD-3018': 96, 'MRD-3024': 40 } }],
  rfq: [
    { id: 'RFQ-1182', role: 'gold', at: Date.now() - 2 * DAY, sku: 'MRD-1055', qty: 1200, target: 1100, counter: 1168, st: 'countered', note: '' },
    { id: 'RFQ-1176', role: 'gold', at: Date.now() - 16 * DAY, sku: 'MRD-3005', qty: 5000, target: 430, counter: 430, st: 'matched', note: '' }],
  quotes: {}, sold: {}, race: null, seen: {}, seq: 24880, audit: [], banner: true, chip: true, rfqForm: { sku: 'MRD-2014', qty: '1008', target: '', note: '' }, range: 12,
});
function seedOrders() {
  return SEED_ORDERS.map(o => {
    const fam = {}; o.l.forEach(([s, q]) => { const k = SKU[s].p.id; fam[k] = (fam[k] || 0) + q; });
    const lines = o.l.map(([s, q]) => { const pr = priceFor(SKU[s], fam[SKU[s].p.id], q, o.role, {}); return { sku: s, qty: q, list: pr.list, base: bp(pr.base, o.old), unit: bp(pr.unit, o.old), tier: pr.tier, tag: pr.tag }; });
    return { id: o.id, at: Date.now() - o.d * DAY, role: o.role, st: o.st, terms: o.terms, inc: o.inc, hub: o.hub, split: true, promo: '', ref: o.ref, note: '', paid: !!o.paid, lines };
  });
}
let S;
function load() {
  const d = defaults();
  try {
    const x = JSON.parse(localStorage.getItem(KEY));
    if (x && typeof x === 'object') for (const k in d) if (k in x && typeof x[k] === typeof d[k] && Array.isArray(x[k]) === Array.isArray(d[k])) d[k] = x[k];
  } catch { /* first visit, blocked storage or damaged data: start from the defaults */ }
  d.cart = Object.fromEntries(Object.entries(d.cart).filter(([s, q]) => SKU[s] && Number.isSafeInteger(q) && q > 0));
  if (!ROLES[d.role]) d.role = 'gold'; if (!INCO[d.draft.inc]) d.draft = freshDraft();
  const ask = new URLSearchParams(location.search).get('lang'); if (ask === 'en' || ask === 'fa') d.lang = ask;
  if (d.lang !== 'fa') d.lang = 'en'; if (d.theme !== 'dark') d.theme = 'light';
  if (!['USD', 'EUR', 'GBP'].includes(d.cur.en)) d.cur.en = 'USD'; if (!['IRT', 'USD'].includes(d.cur.fa)) d.cur.fa = 'IRT';
  return d;
}
let saveT = 0, saveOk = true;
const flush = () => { clearTimeout(saveT); saveT = 0; try { localStorage.setItem(KEY, JSON.stringify(S)); saveOk = true; } catch { saveOk = false; } };
const save = () => { if (!saveT) saveT = setTimeout(flush, 150); };

const fa = () => S.lang === 'fa';
/** Picks the text for the active language. L('English', 'فارسی') or L(['English', 'فارسی']). */
const L = (en, f) => Array.isArray(en) ? en[+fa()] : fa() ? f : en;
const toFa = s => String(s).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
const latin = s => String(s).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
const num = (n, dp = 0) => new Intl.NumberFormat(fa() ? 'fa-IR' : 'en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp }).format(n);
const pct = (basis, dp = 0) => { const s = num(basis / 100, dp); return fa() ? s + '٪' : s + '%'; };
const date = (t, o = { day: 'numeric', month: 'short', year: 'numeric' }) => new Intl.DateTimeFormat(fa() ? 'fa-IR-u-ca-persian' : 'en-GB', o).format(t);
const time = t => date(t, { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
const month = i => { const d = new Date(); d.setDate(15); d.setMonth(d.getMonth() - (11 - i)); return date(d, { month: 'short' }); };

/* ───────────── MONEY: every amount is an integer. Source amounts are US cents. ───────────── */
/** Share of an integer amount, given in basis points (10000 = 100%). */
const bp = (c, b) => Math.round(c * b / 10000);
const cur = () => S.cur[S.lang];
/** US cents to integer minor units of a currency. Toman is rounded to 100 so that prices stay readable. */
const conv = (c, k = cur()) => k === 'IRT' ? Math.round(c * CUR.IRT.perUsd / 10000) * 100 : Math.round(c * CUR[k].fx / 10000);
const usd = c => c;
const SYM = { USD: '$', EUR: '€', GBP: '£' };
const curName = (k = cur()) => ({ USD: L('USD', 'دلار'), EUR: 'EUR', GBP: 'GBP', IRT: 'تومان' })[k];
/** Formats minor units. bare leaves the currency name out, for columns whose header already names it. */
function money(m, bare = false, k = cur()) {
  const neg = m < 0 ? (fa() ? '\u200e−' : '−') : '', a = Math.abs(m), dp = CUR[k].dp;
  const whole = Math.trunc(a / 10 ** dp), n = dp ? num(whole) + (fa() ? '٫' : '.') + (fa() ? toFa : String)(String(a % 100).padStart(2, '0')) : num(whole);
  return fa() ? neg + n + (bare ? '' : ' ' + curName(k)) : neg + SYM[k] + n;
}
/** Short form for tiles and axes. */
function moneyK(m, k = cur()) {
  const a = Math.abs(m) / 10 ** CUR[k].dp, neg = m < 0 ? minus('') : '';
  if (k === 'IRT') return neg + (a >= 1e9 ? num(a / 1e9, a < 1e11 ? 2 : 1) + ' میلیارد' : num(a / 1e6, a && a < 1e7 ? 1 : 0) + ' میلیون') + ' تومان';
  if (fa()) return neg + (a >= 1e4 ? num(a / 1e3, a < 1e5 ? 1 : 0) + ' هزار' : num(a)) + ' دلار';
  return neg + SYM[k] + (a >= 1e4 ? num(a / 1e3, a < 1e5 ? 1 : 0) + 'K' : num(a));
}
const usdM = c => money(conv(c));

/* ───────────── PRICING: the price book, used by the page and by the simulated server ───────────── */
const tierOf = (p, fam) => p.tr.reduce((t, n, i) => fam >= n ? i + 1 : t, 0);
/** Tiers count the whole product family, so finishes can be mixed. */
function priceFor(v, fam, qty, role, quotes = S.quotes) {
  const r = ROLES[role], list = v.list;
  if (role === 'guest') return { list, base: list, unit: list, tier: 0, tag: '' };
  let base = bp(list, 10000 - r.base), tag = '';
  if (r.contract && v.p.ct && v.p.ct + v.px < base) { base = v.p.ct + v.px; tag = 'contract'; }
  const tier = tierOf(v.p, fam);
  let unit = bp(base, 10000 - TIER_BP[tier] - (tier ? r.extra : 0));
  const q = quotes[role + ':' + v.sku];
  if (q && qty >= q.qty && q.unit < unit) { unit = q.unit; tag = 'rfq'; }
  return { list, base, unit, tier, tag };
}
const tierPct = (t, role = S.role) => TIER_BP[t] + (t ? ROLES[role].extra : 0);
const snap = (v, q) => q <= 0 ? 0 : Math.max(v.p.moq, Math.ceil(q / v.p.ctn) * v.p.ctn);
const famQty = (p, cart = S.cart) => p.v.reduce((n, v) => n + (cart[v.sku] || 0), 0);
const lineOf = (sku, cart = S.cart, role = S.role) => { const v = SKU[sku], qty = cart[sku] || 0; return { sku, qty, ...priceFor(v, famQty(v.p, cart), qty, role) }; };
const linesOf = (cart = S.cart, role = S.role) => SKUS.filter(v => cart[v.sku]).map(v => lineOf(v.sku, cart, role));

/** The next break for a family: how many units to add on this line, and what the family then saves against today's prices. */
function nudge(v) {
  const p = v.p, fam = famQty(p), t = tierOf(p, fam);
  if (S.role === 'guest' || t > 2 || !fam) return null;
  const q = S.cart[v.sku] || 0, target = snap(v, q + p.tr[t] - fam), add = target - q;
  const next = { ...S.cart, [v.sku]: target };
  const saves = p.v.reduce((s, x) => next[x.sku] ? s + next[x.sku] * (conv(lineOf(x.sku).unit) - conv(lineOf(x.sku, next).unit)) : s, 0);
  return saves > 0 ? { add, target, tier: tierOf(p, famQty(p, next)), saves } : null;
}

/** Totals for any set of lines. c converts US cents, so the same rules give the USD ledger value and the amount on screen. */
function totals(lines, o, c = conv) {
  const rnd = c === conv && cur() === 'IRT' ? x => Math.round(x / 100) * 100 : x => x, part = (x, b) => rnd(bp(x, b)); // toman charges stay on the 100 step
  let goods = 0, list = 0, base = 0, g = 0, cc = 0, units = 0;
  for (const l of lines) { const p = SKU[l.sku].p; goods += c(l.unit) * l.qty; list += c(l.list) * l.qty; base += c(l.base) * l.qty; g += p.g * l.qty; cc += p.cc * l.qty; units += l.qty; }
  const i = INCO[o.inc], ltl = cc >= PALLET.ltl || g >= PALLET.g / 2, kg = Math.ceil(Math.max(g / 1000, cc / 5000));
  const promo = PROMO[o.promo] && lines.reduce((s, l) => s + l.unit * l.qty, 0) >= PROMO_MIN ? part(goods, PROMO[o.promo]) : 0, net = goods - promo;
  const full = lines.length ? c(i.fix + i.kg * kg) : 0, freight = ltl ? part(full, 10000 - PALLET.off) : full;
  const ins = part(net, i.ins * 1.1), duty = part(net, i.duty), vat = part(net + freight + ins + duty, i.vat);
  return { goods, list, base, saved: base - goods, promo, net, freight, freightCut: full - freight, ins, duty, vat, total: net + freight + ins + duty + vat, g, cc, units, ltl, fill: Math.max(cc / PALLET.cc, g / PALLET.g), margin: list ? Math.round((list - net) * 10000 / list) : 0 };
}

/* ───────────── STOCK ───────────── */
const atp = (v, hub) => Math.max(0, v.stock[hub] - (S.sold[v.sku]?.[hub] || 0) - (S.race?.sku === v.sku ? S.race.take[hub] : 0));
const stockAll = v => atp(v, 0) + atp(v, 1) + atp(v, 2);
const stockState = v => { const n = stockAll(v); return v.p.pre && !n ? 'pre' : n < v.p.ctn * 6 ? 'low' : 'in'; };
/** Fills a line from the chosen hub, then from the other hubs when splitting is on. The rest is a dated back-order. */
function allocate(v, qty, hub, split) {
  const parts = [];
  for (const i of split ? [hub, ...[0, 1, 2].filter(x => x !== hub)] : [hub]) {
    const n = Math.min(qty, atp(v, i)); if (n > 0) { parts.push({ hub: i, qty: n, days: i === hub ? 0 : 2 }); qty -= n; }
  }
  return { parts, back: qty, backDays: v.p.pre || 21 };
}

/* ───────────── CREDIT: derived from the order book, never stored separately ───────────── */
const orderUsd = o => totals(o.lines, o, usd).total;
const live = o => !['pending', 'rejected'].includes(o.st);
/** In US cents for decisions, or in display units so the strip matches the totals on the page. */
function credit(role = S.role, c = usd) {
  const sum = list => list.reduce((s, o) => s + totals(o.lines, o, c).total, 0);
  const mine = S.orders.filter(o => o.role === role && o.terms === 'net');
  const used = sum(mine.filter(o => live(o) && !o.paid));
  const pending = sum(mine.filter(o => o.st === 'pending'));
  const draft = S.draft.terms === 'net' && role === S.role ? totals(linesOf(), S.draft, c).total : 0, limit = c(ROLES[role].limit);
  return { used, pending, draft, limit, free: limit - used - pending - draft };
}

/* ───────────── HASHES: a fast non-cryptographic digest for demo keys and the audit chain ───────────── */
function digest(s) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (b >>> 0).toString(16).padStart(8, '0') + (a >>> 0).toString(16).padStart(8, '0');
}
function audit(act, d = {}, role = S.role, at = Date.now()) {
  const prev = S.audit[0]?.h || '0'.repeat(16), e = { at, role, act, d };
  S.audit.unshift({ ...e, h: digest(prev + JSON.stringify(e)) }); S.audit.length = Math.min(S.audit.length, 200); save();
}
const chainOk = () => S.audit.every(({ h: x, ...e }, i) => i === S.audit.length - 1 || x === digest(S.audit[i + 1].h + JSON.stringify(e)));

/* ───────────── SERVER_SIM: one request pipeline for real submits and for the failure drills ───────────── */
const Server = {
  log: [], bucket: 5, at: 0, size: 5, refill: 8000,
  trace(method, path, status, x = {}) {
    this.log.unshift({ id: 'req_' + uid(), at: Date.now(), ms: x.ms ?? 18 + Math.floor(Math.random() * 70), method, path, status, ...x });
    this.log.length = Math.min(this.log.length, 80); onTrace(); return { status, body: x.res, retry: x.retry };
  },
  take() {
    const now = Date.now(); if (!this.at) this.at = now;
    const add = Math.floor((now - this.at) / this.refill); if (add > 0) { this.bucket = Math.min(this.size, this.bucket + add); this.at += add * this.refill; }
    if (this.bucket < 1) return Math.max(1, Math.ceil((this.at + this.refill - now) / 1000));
    this.bucket--; return 0;
  },
  /** Order of checks: replay, rate limit, price authority, schema, stock, credit. Only then does it write. */
  orders(req, key, dry = false) {
    const path = '/api/v1/b2b/orders' + (dry ? '?dry_run=true' : ''), out = (status, res, x) => this.trace('POST', path, status, { req, res, key, ...x });
    if (S.seen[key]) return out(200, { ...S.seen[key], replayed: true }, { replay: true });
    const wait = this.take(); if (wait) return out(429, { error: 'rate_limited', retry_after: wait }, { retry: wait });
    const cart = Object.fromEntries(req.lines.map(l => [l.sku, l.qty])), role = req.session;
    const priced = req.lines.map(l => lineOf(l.sku, cart, role));
    const forged = req.lines.map((l, i) => ({ field: `lines[${i}].unit_price`, sent: l.unit_price, price_book: priced[i].unit })).filter(e => e.sent < e.price_book);
    if (forged.length) { audit('security.tamper', { role, sku: req.lines[0].sku, sent: forged[0].sent, book: forged[0].price_book }, role); return out(403, { error: 'price_tampering', errors: forged }); }
    if (role === 'guest') return out(403, { error: 'account_required' });
    const bad = req.lines.map((l, i) => ({ field: `lines[${i}].qty`, sku: l.sku, qty: l.qty, moq: SKU[l.sku].p.moq, multiple: SKU[l.sku].p.ctn, suggested_qty: snap(SKU[l.sku], l.qty) })).filter(e => e.suggested_qty !== e.qty);
    if (bad.length || !req.lines.length) return out(422, { error: 'validation_failed', errors: bad.length ? bad : [{ field: 'lines', reason: 'empty' }] });
    const gone = req.lines.map((l, i) => ({ field: `lines[${i}].qty`, sku: l.sku, seen: l.stock_seen, available: stockAll(SKU[l.sku]) })).filter((e, i) => e.available < e.seen && e.available < req.lines[i].qty);
    if (gone.length) return out(409, { error: 'stock_conflict', errors: gone });
    const o = { inc: req.incoterm, promo: req.promo }, total = totals(priced, o, usd).total, r = ROLES[role];
    if (req.terms === 'net') { const c = credit(role), left = c.limit - c.used - c.pending; if (total > left) return out(403, { error: 'credit_limit_exceeded', total, available: left }); }
    if (dry) return out(200, { ok: true, total, currency: 'USD' });
    const st = r.cap && total > r.cap ? 'pending' : 'confirmed', id = 'PO-' + ++S.seq;
    const order = { id, at: Date.now(), role, st, terms: req.terms, inc: req.incoterm, hub: req.hub, split: req.split, promo: totals(priced, o, usd).promo ? req.promo : '', ref: req.reference, note: req.note, paid: req.terms === 'instant', lines: priced.map(({ sku, qty, list, base, unit, tier, tag }) => ({ sku, qty, list, base, unit, tier, tag })), alloc: {} };
    for (const l of order.lines) { const a = allocate(SKU[l.sku], l.qty, order.hub, order.split); order.alloc[l.sku] = a; const s = S.sold[l.sku] ||= [0, 0, 0]; a.parts.forEach(p => { s[p.hub] += p.qty; }); }
    S.orders.unshift(order); const res = { id, status: st, total, currency: 'USD' }; S.seen[key] = res;
    audit('order.submit', { id, status: st, total }, role);
    return out(201, res);
  },
  decide(id, ok, note) {
    const path = `/api/v1/b2b/approvals/${id}/decision`, req = { decision: ok ? 'approve' : 'reject', note }, o = S.orders.find(x => x.id === id);
    if (!ROLES[S.role].admin) return this.trace('POST', path, 403, { req, res: { error: 'approver_role_required' } });
    if (o.st !== 'pending') return this.trace('POST', path, 409, { req, res: { error: 'already_decided', status: o.st } });
    o.st = ok ? 'confirmed' : 'rejected'; o.dec = { at: Date.now(), role: S.role, note };
    if (!ok && o.alloc) for (const s in o.alloc) o.alloc[s].parts.forEach(p => { S.sold[s][p.hub] -= p.qty; });
    audit(ok ? 'order.approve' : 'order.reject', { id, note });
    return this.trace('POST', path, 200, { req, res: { id, status: o.st } });
  },
  rfq(f) {
    const v = SKU[f.sku], floor = bp(bp(v.list, 7600), 7000), counter = f.target >= floor ? f.target : Math.max(floor, Math.round((floor + priceFor(v, 1e6, 0, S.role, {}).unit) / 2));
    const r = { id: 'RFQ-' + (1183 + S.rfq.length), role: S.role, at: Date.now(), sku: f.sku, qty: f.qty, target: f.target, counter, st: counter === f.target ? 'matched' : 'countered', note: f.note };
    S.rfq.unshift(r); audit('rfq.submit', { id: r.id, sku: r.sku, qty: r.qty });
    return this.trace('POST', '/api/v1/b2b/rfq', 201, { req: { sku: f.sku, qty: f.qty, target_unit: f.target }, res: { id: r.id, status: r.st, counter_unit: counter } });
  },
};
/** Same draft, same key. The draft id changes after a successful order, so a later identical order is still possible. */
function request() {
  const d = S.draft;
  return { session: S.role, draft: d.id, lines: linesOf().map(l => ({ sku: l.sku, qty: l.qty, unit_price: l.unit, stock_seen: stockAll(SKU[l.sku]) })), incoterm: d.inc, hub: d.hub, split: d.split, terms: d.terms, promo: d.promo, reference: d.ref, note: d.note };
}
const idemKey = r => 'idem_' + digest(JSON.stringify(r));

/* ───────────── CSV ───────────── */
/** Quotes cells and defuses spreadsheet formulas in user text. */
const csv = rows => '\ufeff' + rows.map(r => r.map(c => { let s = String(c ?? ''); if (/^[=+\-@\t]/.test(s) && !/^-?[\d.,]+$/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(',')).join('\r\n');
function download(name, text, type = 'text/csv') {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type + ';charset=utf-8' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
const plain = m => cur() === 'IRT' ? String(m) : (m / 100).toFixed(2);
/** Reads pasted text: comma, semicolon or tab separated, Persian digits allowed. Returns one verdict per row. */
function parseBulk(text) {
  const rows = [], seen = {};
  for (const line of latin(text).split(/\r?\n/).slice(0, 500)) {
    if (!line.trim()) continue;
    const c = line.split(line.includes('\t') ? '\t' : /[,;،]/).map(s => s.trim().replace(/^"|"$/g, ''));
    if (!rows.length && /^(sku|کد)/i.test(c[0])) continue;
    const v = SKU[c[0].toUpperCase()] || SKUS.find(x => x.ean === c[0]), q = /^\d{1,7}$/.test((c[1] || '').replace(/[,٬ ]/g, '')) ? +c[1].replace(/[,٬ ]/g, '') : NaN;
    if (!v) { rows.push({ raw: c[0], q: c[1] || '', st: 'unknown' }); continue; }
    if (!(q > 0)) { rows.push({ raw: c[0], v, q: c[1] || '', st: 'badqty' }); continue; }
    const want = snap(v, q), have = stockAll(v), room = v.p.pre ? Infinity : Math.floor(have / v.p.ctn) * v.p.ctn - (seen[v.sku] || 0);
    const use = want > room ? (room >= v.p.moq ? room : 0) : want; seen[v.sku] = (seen[v.sku] || 0) + use;
    rows.push({ raw: c[0], v, q, use, st: want > room ? 'stock' : want !== q ? 'snap' : 'ok' });
  }
  return rows;
}

/* ───────────── QR: byte mode, error correction M, versions 1 to 6 ───────────── */
function qrSvg(text) {
  const bytes = [...new TextEncoder().encode(text)], T = [[16, 10, 1], [28, 16, 1], [44, 26, 1], [32, 18, 2], [43, 24, 2], [27, 16, 4]];
  const ver = T.findIndex(([d, , b]) => d * b >= bytes.length + 2) + 1; if (!ver) throw new RangeError('QR text too long');
  const [dn, en, bn] = T[ver - 1], N = ver * 4 + 17, bits = [];
  const put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push(v >> i & 1); };
  put(4, 4); put(bytes.length, 8); bytes.forEach(b => put(b, 8)); put(0, Math.min(4, dn * bn * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let p = 236; data.length < dn * bn; p ^= 236 ^ 17) data.push(p);
  const exp = [], log = []; for (let i = 0, x = 1; i < 255; i++) { exp[i] = x; log[x] = i; x <<= 1; if (x > 255) x ^= 285; }
  const mul = (a, b) => a && b ? exp[(log[a] + log[b]) % 255] : 0;
  let gen = [1]; for (let i = 0; i < en; i++) { const n = [...gen, 0]; gen.forEach((g, j) => { n[j + 1] ^= mul(g, exp[i]); }); gen = n; }
  const blocks = [], ecs = [];
  for (let b = 0; b < bn; b++) { const d = data.slice(b * dn, b * dn + dn), r = [...d, ...Array(en).fill(0)]; for (let i = 0; i < dn; i++) { const f = r[i]; if (f) gen.forEach((g, j) => { r[i + j] ^= mul(g, f); }); } blocks.push(d); ecs.push(r.slice(dn)); }
  const code = []; for (let i = 0; i < dn; i++) blocks.forEach(b => code.push(b[i])); for (let i = 0; i < en; i++) ecs.forEach(b => code.push(b[i]));
  const M = Array.from({ length: N }, () => Array(N).fill(null)), set = (r, c, v) => { if (r >= 0 && c >= 0 && r < N && c < N) M[r][c] = v ? 1 : 0; };
  for (const [r0, c0] of [[0, 0], [0, N - 7], [N - 7, 0]]) for (let r = -1; r < 8; r++) for (let c = -1; c < 8; c++) { const m = Math.max(Math.abs(r - 3), Math.abs(c - 3)); set(r0 + r, c0 + c, m === 3 || m < 2); }
  for (let i = 8; i < N - 8; i++) { M[6][i] = M[i][6] = +!(i % 2); }
  if (ver > 1) { const a = N - 7; for (let r = -2; r < 3; r++) for (let c = -2; c < 3; c++) set(a + r, a + c, Math.max(Math.abs(r), Math.abs(c)) !== 1); }
  let f = 0; for (let v = 0, i = 0; !i; i++) { v = 0; let d = v << 10; for (let k = 14; k > 9; k--) if (d >> k & 1) d ^= 0x537 << (k - 10); f = (v << 10 | d) ^ 0x5412; } // level M, mask 0
  for (let i = 0; i < 15; i++) { const b = f >> i & 1; if (i < 6) M[i][8] = b; else if (i < 8) M[i + 1][8] = b; else M[N - 15 + i][8] = b; if (i < 8) M[8][N - 1 - i] = b; else if (i < 9) M[8][7] = b; else M[8][14 - i] = b; }
  M[N - 8][8] = 1;
  const stream = code.flatMap(b => [7, 6, 5, 4, 3, 2, 1, 0].map(i => b >> i & 1)); let k = 0, up = true;
  for (let c = N - 1; c > 0; c -= 2) { if (c === 6) c--; for (let i = 0; i < N; i++) { const r = up ? N - 1 - i : i; for (const x of [c, c - 1]) if (M[r][x] === null) M[r][x] = (stream[k++] || 0) ^ +!((r + x) % 2); } up = !up; }
  let path = ''; M.forEach((row, r) => row.forEach((v, c) => { if (v) path += `M${c} ${r}h1v1h-1z`; }));
  return new Raw(`<svg class="qr" viewBox="-3 -3 ${N + 6} ${N + 6}" role="img" aria-label="${escapeHtml(L('Verification code: ', 'کد بررسی: ') + text)}" shape-rendering="crispEdges"><path fill="#fff" d="M-3-3h${N + 6}v${N + 6}h-${N + 6}z"/><path fill="#111" d="${path}"/></svg>`);
}

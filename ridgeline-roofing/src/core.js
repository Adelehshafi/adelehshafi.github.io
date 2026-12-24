/* ───────────── CORE: safe HTML, language, state, integer-cent pricing, dates, files ───────────── */
const KEY = 'ridgeline.v1', $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
const raw = s => new Raw(s), esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const val = v => v == null || v === false ? '' : v instanceof Raw ? v.s : Array.isArray(v) ? v.map(val).join('') : esc(v);
const h = (s, ...v) => raw(s.reduce((o, p, i) => o + val(v[i - 1]) + p)); // every value is escaped unless it is already Raw
const clamp = (n, a, b) => Math.min(b, Math.max(a, n)), pick = (v, o, d) => Object.prototype.hasOwnProperty.call(o, v) ? v : d;

/* State. Saved data is checked field by field, because anyone can edit localStorage. */
function restore() {
  let j = {}; try { j = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* first visit or blocked storage */ }
  const e = j.est || {}, f = j.fin || {}, n = j.ins || {}, int = (v, a, b, d) => Number.isFinite(+v) && v !== null && v !== '' ? clamp(Math.round(+v), a, b) : d, str = (v, m) => typeof v === 'string' ? v.slice(0, m) : '';
  const s = {
    lang: j.lang === 'fa' ? 'fa' : 'en', theme: j.theme === 'dark' ? 'dark' : 'light', mkt: pick(j.mkt, MARKETS, 'aus'),
    est: { area: Math.round(int(e.area, 800, 5500, 2400) / 50) * 50, shape: pick(e.shape, SHAPES, 'gable'), pitch: PITCHES.includes(e.pitch) ? e.pitch : 6, stories: int(e.stories, 1, 3, 2), layers: int(e.layers, 0, 2, 1), deck: [0, 5, 12].includes(e.deck) ? e.deck : 5, mat: pick(e.mat, MATS, 'arch'), add: Object.keys(ADDONS).filter(k => Array.isArray(e.add) && e.add.includes(k)), label: str(e.label, 60), code: str(e.code, 20) },
    fin: { term: pick(String(f.term), TERMS, '84'), tier: pick(f.tier, TIERS, 'excellent'), mode: f.mode === 'usd' ? 'usd' : 'pct', down: int(f.down, 0, 200000, 10) },
    ins: { mode: n.mode === 'acv' ? 'acv' : 'rcv', ded: int(n.ded, 0, 2, 1), home: int(n.home, 200, 1500, 450), age: int(n.age, 0, 30, 12) },
    chk: Array.isArray(j.chk) ? CHECK.map((_, i) => !!j.chk[i]) : CHECK.map(() => false),
    list: (Array.isArray(j.list) ? j.list : []).filter(b => b && /^RL-INSP-\d{4}$/.test(b.ref) && MARKETS[b.mkt] && WINS[b.win] && SERVICES[b.svc] && URG[b.urg] && HOMES[b.home] && /^\d{4}-\d\d-\d\d$/.test(b.date)).slice(0, 20).map(b => ({ ref: b.ref, mkt: b.mkt, win: b.win, svc: b.svc, urg: b.urg, home: b.home, date: b.date, zip: str(b.zip, 5), street: str(b.street, 80), name: str(b.name, 60), email: str(b.email, 100), phone: str(b.phone, 14), notes: str(b.notes, 400), quote: str(b.quote, 14), status: pick(b.status, { confirmed: 1, pending: 1, cancelled: 1 }, 'confirmed'), seq: int(b.seq, 0, 999, 0) })),
    queue: (Array.isArray(j.queue) ? j.queue : []).filter(q => q && ['share', 'book'].includes(q.kind)).slice(0, 9).map(q => ({ kind: q.kind, ref: str(q.ref, 14) })),
  };
  if (s.fin.mode === 'pct') s.fin.down = clamp(s.fin.down, 0, 50);
  const q = new URLSearchParams(location.search).get('lang'); if (q === 'fa' || q === 'en') s.lang = q;
  return s;
}
const S = restore();
const UI = { layer: 4, risk: false, cat: 'all', proj: 'westlake', ba: 50, zipMsg: null, estErr: null, log: [], tab: 'api', diff: 0, dlg: null, arg: null, tour: -1, cool: 0, outage: 0, taken: new Set(), slotMsg: null, err: {}, busy: false, photo: null, photoErr: '', share: '', shareErr: '', shared: null, last: null, q: '', sel: 0, faq: 0, wizErr: '' };
const blank = () => ({ step: 1, svc: '', urg: '', zip: '', street: '', home: 'single', link: true, date: '', win: '', name: '', email: '', phone: '', notes: '', ok: false, hp: '', key: uuid() });
const uuid = () => crypto.randomUUID ? crypto.randomUUID() : [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
let B = blank();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* private mode: the page still works */ } };

/* Language and formats */
const L = (en, fa) => S.lang === 'fa' ? fa : en, T = a => S.lang === 'fa' ? a[1] : a[0];
const toFa = s => String(s).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]), dg = s => S.lang === 'fa' ? toFa(s) : String(s);
const toEn = s => String(s).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 1776).replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632);
const num = (n, d = 0) => new Intl.NumberFormat(S.lang === 'fa' ? 'fa-IR' : 'en-US', { minimumFractionDigits: d, maximumFractionDigits: d }).format(n);
const usd = (c, d = 0) => { const v = num(Math.abs(c) / 100, d), neg = c < 0 ? '−' : ''; return S.lang === 'fa' ? `${neg}${v} دلار` : `${neg}$${v}`; };
const pct = (bps, d = 0) => S.lang === 'fa' ? num(bps / 100, d) + '٪' : num(bps / 100, d) + '%';
const sqft = n => L(`${num(n)} sq ft`, `${num(n)} فوت مربع`), metric = n => S.lang === 'fa' ? `${num(Math.round(n * .09290304))} متر مربع` : '';
const pitchTxt = p => dg(`${p}/12`), sqTxt = n => num(n / 100, 1);

/* Pricing: integers in, integers out. billSqft is footprint × pitch × waste, rounded up to a whole square foot. */
const bps = (cents, rate) => Math.round(cents * rate / 10000), perSquare = (rate, sf) => Math.round(rate * sf / 100);
const pitchOf = e => e.shape === 'flat' ? LOW : e.pitch, fits = (mat, e) => !(mat === 'tile' && e.shape === 'flat');
function addonCents(k, e, m, mat) {
  const roof = Math.round(e.area * FACTOR[pitchOf(e)] / 10000), side = Math.sqrt(e.area);
  if (k === 'ice') return bps(roof * 38, m.material);
  if (k === 'gutter') return bps(Math.ceil(side * 4.2) * 1950, m.labor);
  if (k === 'vent') return bps(Math.ceil(side) * 3200, m.labor);
  if (k === 'sky') return bps(145000, m.labor);
  return mat === 'class4' || mat === 'metal' ? 14900 : 0; // paperwork only helps on an impact-rated roof
}
function quote(mat = S.est.mat, e = S.est, mk = S.mkt) {
  const m = MARKETS[mk], M = MATS[mat], sh = SHAPES[e.shape], p = pitchOf(e), factor = FACTOR[p];
  const roof = Math.round(e.area * factor / 10000), bill = Math.ceil(e.area * factor * (10000 + sh.waste) / 1e8);
  let material = bps(perSquare(M.mat, bill), m.material); if (e.shape === 'flat' && mat !== 'metal') material += perSquare(3800, bill); // double underlayment below 4/12
  const labor = bps(bps(perSquare(M.lab, roof), 10000 + STEEP[p] + HIGH[e.stories] + sh.labor), m.labor);
  const tear = e.layers ? bps(perSquare(7500 + (e.layers - 1) * 4500, roof), m.disposal) : 0, deck = e.deck * 9500;
  const adds = e.add.map(k => ({ k, c: addonCents(k, e, m, mat) })).filter(a => a.c), sum = material + labor + tear + deck + adds.reduce((t, a) => t + a.c, 0);
  const code = e.code.trim().toUpperCase(), off = Object.prototype.hasOwnProperty.call(PROMO, code) ? PROMO[code] : 0;
  const lines = [
    ['material', L(`Materials: ${T(M.name)}`, `متریال: ${T(M.name)}`), material], ['labor', L('Labor and steep-pitch safety', 'اجرت و ایمنی کار در شیب'), labor],
    ['tear', e.layers ? L(`Tear-off and dumpster, ${e.layers} layer${e.layers > 1 ? 's' : ''}`, `برداشتن سقف قدیمی و حمل نخاله، ${toFa(e.layers)} لایه`) : L('Tear-off (none selected)', 'برداشتن سقف قدیمی (انتخاب نشده)'), tear],
    ['deck', L(`Decking allowance, ${e.deck} sheets`, `سهم تعویض تخته، ${toFa(e.deck)} ورق`), deck], ...adds.map(a => ['add', T(ADDONS[a.k].name), a.c]),
    ['permit', L('City permit and inspection', 'مجوز و بازرسی شهرداری'), m.permit], ['tax', L(`Estimated sales tax on materials, ${pct(m.tax, 2)}`, `مالیات تقریبی متریال، ${pct(m.tax, 2)}`), bps(material + deck, m.tax)], ['spare', L('Contingency, 3%', 'ذخیرهٔ پیش‌بینی‌نشده، ۳٪'), bps(sum, 300)],
  ];
  if (off) lines.push(['off', L(`Demo promo ${code}`, `کد تخفیف نمایشی ${code}`), -off]);
  const total = lines.reduce((t, l) => t + l[2], 0), near = c => Math.round(c / 10000) * 10000;
  return { mat, p, factor, waste: sh.waste, roof, bill, lines, total, low: near(bps(total, M.lo)), high: near(bps(total, M.hi)), per: Math.round(total * 100 / bill), adds };
}
/* The same inputs always give the same reference. */
function quoteRef() { let x = 2166136261; for (const c of JSON.stringify([S.mkt, S.est.area, S.est.shape, S.est.pitch, S.est.stories, S.est.layers, S.est.deck, S.est.mat, [...S.est.add].sort(), S.est.code])) x = Math.imul(x ^ c.charCodeAt(0), 16777619); return `RL-${today('aus').slice(0, 4)}-${String((x >>> 0) % 9000 + 1000)}`; }
/* Loan: the payment is rounded to a cent, then the balance is walked month by month so interest is exact. */
function loan(principal, apr, n) {
  if (!principal) return { pay: 0, interest: 0 };
  if (!apr) return { pay: Math.ceil(principal / n), interest: 0 };
  const r = apr / 120000, pay = Math.ceil(principal * r / (1 - Math.pow(1 + r, -n))); let left = principal, interest = 0;
  for (let i = 0; i < n && left > 0; i++) { const c = Math.round(left * apr / 120000); interest += c; left = Math.max(0, left + c - pay); }
  return { pay, interest };
}
function finance(total) { const f = S.fin, down = f.mode === 'pct' ? bps(total, f.down * 100) : Math.min(total, f.down * 100), apr = f.term === '12' ? 0 : TIERS[f.tier].apr; return { down, apr, ...loan(total - down, apr, +f.term) }; }
function claim(total) {
  const i = S.ins, dep = bps(total, Math.min(8000, i.age * 400)), home = i.home * 100000, ded = Math.min(total, i.ded ? bps(home, i.ded * 100) : 100000);
  const first = Math.max(0, total - dep - ded); return { ded, dep, first, rcv: { hold: total - ded - first, own: ded }, acv: { hold: 0, own: total - first } };
}

/* Dates are plain YYYY-MM-DD strings in the market's own time zone. */
const today = mk => new Intl.DateTimeFormat('en-CA', { timeZone: MARKETS[mk].tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const addDays = (d, n) => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const fdate = (d, o = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) => new Intl.DateTimeFormat(S.lang === 'fa' ? 'fa-IR-u-ca-gregory' : 'en-US', { ...o, timeZone: 'UTC' }).format(new Date(d + 'T12:00:00Z'));
const hr = x => S.lang === 'fa' ? toFa(x) : `${x % 12 || 12} ${x < 12 ? 'am' : 'pm'}`, winTxt = w => L(`${hr(WINS[w].a)} to ${hr(WINS[w].b)}`, `${hr(WINS[w].a)} تا ${hr(WINS[w].b)}`);
const slotKey = (mk, d, w) => `${mk}|${d}|${w}`, mix = s => { let x = 7; for (const c of s) x = (x * 31 + c.charCodeAt(0)) >>> 0; return x; };
const busySlot = (mk, d, w, but) => UI.taken.has(slotKey(mk, d, w)) || mix(slotKey(mk, d, w)) % 4 === 0 || S.list.some(b => b.ref !== but && b.status !== 'cancelled' && b.mkt === mk && b.date === d && b.win === w);
const days = mk => Array.from({ length: 14 }, (_, i) => { const d = addDays(today(mk), i + 1), sun = new Date(d + 'T12:00:00Z').getUTCDay() === 0; return { d, sun, open: sun ? [] : Object.keys(WINS).filter(w => !busySlot(mk, d, w)) }; });
const zipMarket = z => /^787\d\d$/.test(z) ? 'aus' : /^802\d\d$/.test(z) ? 'den' : null, bookMkt = () => zipMarket(B.zip) || S.mkt;

/* Files */
function download(name, type, text) { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([text], { type })); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
const csvCell = v => { let s = String(v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
function quoteCsv() {
  const q = quote(), e = S.est, dec = c => c < 0 ? `(${(-c / 100).toFixed(2)})` : (c / 100).toFixed(2);
  return '\ufeff' + [[L('RidgeLine sample estimate', 'برآورد نمونهٔ RidgeLine'), quoteRef()], [L('Project label', 'نام پروژه'), e.label], [L('Date', 'تاریخ'), today(S.mkt)], [L('Market', 'شهر'), T(MARKETS[S.mkt].name)], [L('Footprint (sq ft)', 'متراژ (فوت مربع)'), e.area], [L('Pitch', 'شیب'), `${q.p} in 12`], [L('Billable squares', 'مقدار متریال (اسکوئر)'), (q.bill / 100).toFixed(2)], [], [L('Line', 'ردیف'), L('USD', 'دلار')], ...q.lines.map(l => [l[1], dec(l[2])]), [L('Expected total', 'مبلغ مورد انتظار'), dec(q.total)], [L('Sample demo estimate, not a binding contract', 'برآورد نمایشی، قرارداد الزام‌آور نیست')]].map(r => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
const TZ = {
  'America/Chicago': ['-0600', '-0500', 'CST', 'CDT'], 'America/Denver': ['-0700', '-0600', 'MST', 'MDT'],
};
function icsFile(b) {
  const w = WINS[b.win], tz = MARKETS[b.mkt].tz, [std, dst, sn, dn] = TZ[tz], day = b.date.replace(/-/g, ''), t = x => String(x).padStart(2, '0') + '0000', q = s => String(s).replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
  const fold = s => { const out = []; let line = '', n = 0; for (const c of s) { const k = new TextEncoder().encode(c).length; if (n + k > 73) { out.push(line); line = ' '; n = 1; } line += c; n += k; } out.push(line); return out.join('\r\n'); };
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//RidgeLine demo//Roof inspection//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VTIMEZONE', `TZID:${tz}`, 'BEGIN:DAYLIGHT', 'DTSTART:20070311T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU', `TZOFFSETFROM:${std}`, `TZOFFSETTO:${dst}`, `TZNAME:${dn}`, 'END:DAYLIGHT', 'BEGIN:STANDARD', 'DTSTART:20071104T020000', 'RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU', `TZOFFSETFROM:${dst}`, `TZOFFSETTO:${std}`, `TZNAME:${sn}`, 'END:STANDARD', 'END:VTIMEZONE', 'BEGIN:VEVENT', `UID:${b.ref.toLowerCase()}-${b.date.slice(0, 4)}@ridgeline.example`, `SEQUENCE:${b.seq}`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART;TZID=${tz}:${day}T${t(w.a)}`, `DTEND;TZID=${tz}:${day}T${t(w.b)}`, `SUMMARY:${q(L('Roof inspection (demo)', 'بازدید سقف (نمایشی)') + ' ' + b.ref)}`, `LOCATION:${q(`${b.street}, ${MARKETS[b.mkt].name[0]} ${b.zip}`)}`, `DESCRIPTION:${q(`${T(SERVICES[b.svc][0])}. ${b.notes ? b.notes + '\n' : ''}${L('Interactive demo. No contractor is coming.', 'نسخهٔ نمایشی. کسی اعزام نمی‌شود.')}`)}`, `STATUS:${b.status === 'cancelled' ? 'CANCELLED' : 'CONFIRMED'}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-P1D', `DESCRIPTION:${q(L('Roof inspection tomorrow', 'بازدید سقف، فردا'))}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
/* Simulated API: nothing leaves the browser. Personal details are masked before they reach the log. */
const mask = b => ({ ...b, ...(b.name && { name: b.name[0] + '***' }), ...(b.email && { email: b.email.replace(/^(.).*@/, '$1***@') }), ...(b.phone && { phone: '(***) ***-' + b.phone.slice(-4) }), ...(b.street && { street: '***' }), ...(b.notes && { notes: `[${b.notes.length} chars]` }) });
function api(method, path, req, status, res, key, ms = 40 + Math.floor(Math.random() * 130)) { UI.log.unshift({ at: new Date().toISOString(), method, path, status, ms, key, req, res }); UI.log.length = Math.min(UI.log.length, 60); if (UI.dlg === 'inspector' && UI.tab === 'api') paintDlg(); return ms; }
const sleep = ms => new Promise(r => setTimeout(r, ms));

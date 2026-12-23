  /* ───────────── STORE: localStorage that never throws ───────────── */
  const STORE = {
    get(k, d) { try { const v = localStorage.getItem('aurelia:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('aurelia:' + k, JSON.stringify(v)); } catch { /* private mode: keep going in memory */ } },
    wipe() { try { Object.keys(localStorage).filter(k => k.startsWith('aurelia:')).forEach(k => localStorage.removeItem(k)); } catch { /* nothing stored */ } },
    size() { try { return Object.keys(localStorage).filter(k => k.startsWith('aurelia:')).reduce((n, k) => n + k.length + localStorage.getItem(k).length, 0); } catch { return 0; } },
  };
  const byId = Object.fromEntries(DATA.treatments.map(t => [t.id, t]));
  const docById = Object.fromEntries(DATA.team.map(d => [d.id, d]));
  const cleanItems = o => Object.fromEntries(Object.entries(o || {}).filter(([id, q]) => byId[id] && q > 0));
  const asked = new URLSearchParams(location.search).get('lang');
  const S = {
    lang: ['en', 'fa'].includes(asked) ? asked : STORE.get('lang', 'en') === 'fa' ? 'fa' : 'en',
    theme: STORE.get('theme', 'light') === 'dark' ? 'dark' : 'light',
    loc: DATA.locs[STORE.get('loc', 'bh')] ? STORE.get('loc', 'bh') : 'bh',
    cat: 'all', sort: 'rec', q: '', compare: [], gcat: 'all', gcase: 'c1', dcat: 'all', dloc: 'all', fcat: 'booking', fopen: 0, fly: 0,
    find: { goal: 'symmetry', when: 'flex', comfort: 'mid' },
    est: { items: { veneers: 6 }, tier: 'std', months: 12, ins: false },
    studio: { shade: 88, align: 90, width: 50, length: 50 },
    appts: STORE.get('appts', []).filter(a => a && a.ref && a.date && DATA.locs[a.loc]),
  };
  const fa = () => S.lang === 'fa';
  const t = key => I18N[S.lang][key] ?? key;
  const T = pair => Array.isArray(pair) ? pair[+fa()] : pair;

  /* ───────────── FORMAT: money, numbers, time zones, Gregorian and Jalali dates ───────────── */
  const digits = s => fa() ? String(s).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]) : String(s);
  const latin = s => String(s).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  const num = (n, o) => new Intl.NumberFormat(fa() ? 'fa-IR' : 'en-US', o).format(n);
  const money = n => {
    if (!fa()) return (n < 0 ? '−$' : '$') + num(Math.abs(Math.round(n)));
    const m = Math.abs(n) * CONFIG.tomanPerUsd / 1e6;
    return (n < 0 ? 'منهای ' : '') + num(m, { maximumFractionDigits: m < 100 ? 1 : 0 }) + ' میلیون تومان';
  };
  const noon = iso => new Date(iso + 'T12:00:00Z');
  const addDays = (iso, n) => new Date(noon(iso).getTime() + n * 864e5).toISOString().slice(0, 10);
  const dateFmt = (iso, o) => new Intl.DateTimeFormat(fa() ? 'fa-IR-u-ca-persian' : 'en-US', { timeZone: 'UTC', ...o }).format(noon(iso));
  const longDate = iso => dateFmt(iso, { weekday: 'long', month: 'long', day: 'numeric' });
  const clock = hm => {
    const [H, M] = hm.split(':').map(Number);
    return fa() ? digits(hm) : `${H % 12 || 12}:${String(M).padStart(2, '0')} ${H < 12 ? 'AM' : 'PM'}`;
  };
  const hm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  const wall = (tz, d = new Date()) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).map(x => [x.type, x.value]));
    return { iso: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute };
  };
  /** Clinic wall time to an absolute instant, correct across daylight saving changes. */
  const instant = (iso, time, tz) => {
    const target = Date.parse(`${iso}T${time}:00Z`);
    let guess = target;
    for (let i = 0; i < 2; i++) { const w = wall(tz, new Date(guess)); guess += target - Date.parse(`${w.iso}T${hm(w.min)}:00Z`); }
    return new Date(guess);
  };
  const dur = m => m < 120 || m % 60 ? `${num(m)} ${t('min')}` : `${num(m / 60)} ${t('hr')}`;
  const down = n => n ? `${num(n)} ${t(n === 1 ? 'day' : 'days')}` : t('none0');
  const unitPrice = (x, q) => x.tiers ? x.tiers[q] ?? x.price : x.price;
  const lineTotal = (id, q) => unitPrice(byId[id], q) * q;
  const itemName = (id, q) => T(byId[id].name) + (q > 1 ? ` × ${num(q)}` : '');
  const itemList = items => Object.entries(items).map(([id, q]) => itemName(id, q)).join(fa() ? '، ' : ', ');

  /* ───────────── API_SIM: a small in-page server with a schedule, locks, and a request log ───────────── */
  const hash = s => { let x = 2166136261; for (const c of s) x = Math.imul(x ^ c.charCodeAt(0), 16777619); x ^= x >>> 13; return (Math.imul(x, 1540483477) >>> 0) / 4294967296; };
  const hex = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, '0')).join('');
  const maskMail = m => m.replace(/^(.).*(@.).*(\..+)$/, '$1•••$2•••$3');
  const API = {
    log: [], taken: new Set(), seen: new Map(),
    trace(method, path, status, { req, res, key, ms } = {}) {
      const row = { at: new Date(), method, path, status, ms: ms ?? Math.round(18 + Math.random() * 74), id: 'req_' + hex(5), key, req, res };
      this.log.unshift(row); this.log.length = Math.min(this.log.length, 80);
      if ($('#ins').open && insTab === 0) paintLog();
      return { status, body: res, row };
    },
    openDay(loc, iso) { return DATA.closed.includes(iso.slice(5)) ? null : DATA.locs[loc].hrs[noon(iso).getUTCDay()] || null; },
    times(loc, iso) {
      const o = this.openDay(loc, iso), out = [];
      if (o) for (let m = o[0]; m + 45 <= o[1]; m += 45) if (m < 750 || m >= 800) out.push(hm(m));
      return out;
    },
    busy(loc, doc, iso, time) {
      const k = [loc, doc, iso, time].join('|');
      return hash(k) < .5 || this.taken.has(k) || S.appts.some(a => a.status !== 'x' && a.doc === doc && a.date === iso && a.time === time);
    },
    who(loc, items) { const ids = Object.keys(items); return DATA.team.filter(d => d.loc.includes(loc) && (!ids.length || ids.some(i => d.does.includes(i)))); },
    freeDoc(loc, doc, items, iso, time) { return (doc === 'any' ? this.who(loc, items) : [docById[doc]]).find(d => !this.busy(loc, d.id, iso, time)); },
    slots(loc, doc, items, iso) {
      if (iso <= wall(DATA.locs[loc].tz).iso) return [];
      return this.times(loc, iso).map(time => ({ time, free: !!this.freeDoc(loc, doc, items, iso, time) }));
    },
    next(loc, doc, items, after) {
      let iso = wall(DATA.locs[loc].tz).iso;
      for (let i = 1; i <= CONFIG.horizonDays; i++) {
        const d = addDays(iso, i), s = this.slots(loc, doc, items, d).find(x => x.free && (!after || d + x.time > after));
        if (s) return { date: d, time: s.time };
      }
      return null;
    },
    /** Server-side schema. The form uses the same rules, so both sides always agree. */
    validate(b) {
      const e = {};
      if (!/^\S{2,}(\s+\S+)+$/.test((b.name || '').trim())) e.name = 'eName';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((b.email || '').trim())) e.email = 'eMail';
      const p = latin(b.phone || '').trim(), n = p.replace(/\D/g, '').length;
      if (!(p.startsWith('+') ? n >= 9 && n <= 15 : n === 10 || (n === 11 && /^\D*[01]/.test(p)))) e.phone = 'ePhone';
      if (b.consent !== true) e.consent = 'eCons';
      return e;
    },
    reserve(b, key) {
      const path = '/api/v1/appointments/reserve', req = { treatments: b.items, location: b.loc, specialist: b.doc, start: instant(b.date, b.time, DATA.locs[b.loc].tz).toISOString(), patient: { name: '[redacted]', email: maskMail(b.form.email.trim()), phone: '[redacted]' } };
      if (this.seen.has(key)) return this.trace('POST', path, 200, { req, res: this.seen.get(key), key });
      const errors = this.validate(b.form);
      if (Object.keys(errors).length) return this.trace('POST', path, 422, { req, res: { errors }, key });
      const doc = this.freeDoc(b.loc, b.doc, b.items, b.date, b.time);
      if (!doc) return this.trace('POST', path, 409, { req, res: { error: 'slot_taken', next: this.next(b.loc, b.doc, b.items, b.date + b.time) }, key });
      const ref = `AA-${b.date.slice(0, 4)}-${String(1000 + Math.floor(Math.random() * 9000))}`;
      const res = { ref, status: 'confirmed', specialist: doc.id };
      this.seen.set(key, res);
      return this.trace('POST', path, 201, { req, res, key });
    },
  };

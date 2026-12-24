  /* ───────────── RENDER helpers ───────────── */
  /** Replace children but keep keyboard focus on the control that has the same data-k. */
  function paint(box, ...kids) {
    const a = document.activeElement, key = box.contains(a) ? a.dataset.k : null;
    box.replaceChildren(...kids.flat(9).filter(Boolean));
    if (key) $(`[data-k="${key}"]`, box)?.focus({ preventScroll: true });
  }
  const icon = (d, vb = '0 0 20 20') => h('svg', { viewBox: vb, 'aria-hidden': 'true' }, h('path', { d }));
  const X = 'M4 4l12 12M16 4 4 16';
  const btn = (cls, text, click, more) => h('button', { type: 'button', class: cls, click, ...more }, text);
  const dl = rows => rows.filter(Boolean).map(([a, b]) => h('div', null, h('dt', null, a), h('dd', { class: 'num' }, b)));
  const photo = (id, w, hgt, fx = '&crop=faces,entropy') => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop${fx}&w=${w}&h=${hgt}&q=80`;
  /** Photo with a drawn fallback, so a broken image icon can never appear. */
  function pic(id, alt, w, hgt, sizes, kind, fx) {
    if (!id) return art(kind, alt);
    const img = h('img', { alt, width: w, height: hgt, loading: 'lazy', decoding: 'async', sizes, srcset: [.6, 1, 1.8].map(k => `${photo(id, Math.round(w * k), Math.round(hgt * k), fx)} ${Math.round(w * k)}w`).join(', ') });
    img.addEventListener('error', () => img.replaceWith(art(kind, img.alt)), { once: true });
    img.src = photo(id, w, hgt, fx);
    return img;
  }
  const lookOf = d => `${T(d.name)}${fa() ? '، ' : ', '}${T(d.look)}`;
  const pct = n => num(n) + (fa() ? '٪' : '%');
  const slideTo = box => requestAnimationFrame(() => {
    const on = $('[aria-pressed=true]', box);
    let s = $('.sl', box);
    if (!on) { s?.remove(); return; }
    if (!s) { s = h('i', { class: 'sl', 'aria-hidden': 'true' }); box.prepend(s); }
    s.style.cssText = `width:${on.offsetWidth}px;height:${on.offsetHeight}px;transform:translate(${on.offsetLeft}px,${on.offsetTop}px)`;
  });
  /** Pill group with a sliding indicator. Rebuilt on language change, updated in place otherwise. */
  function pills(box, opts, get, set, cls = 'pill') {
    const sync = () => { $$('button', box).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === String(get()))); slideTo(box); };
    box.replaceChildren(...Object.entries(opts).map(([v, label]) => btn(cls, T(label), () => { set(v); sync(); }, { 'data-v': v, 'data-k': 'p' + v })));
    sync();
    box.sync = sync;
    return box;
  }
  let toastT;
  function toast(text) {
    const el = $('#toast');
    if (el.matches(':popover-open')) el.hidePopover();
    el.textContent = text; el.showPopover();
    clearTimeout(toastT); toastT = setTimeout(() => el.matches(':popover-open') && el.hidePopover(), 3600);
  }
  const openDlg = id => { const d = $('#' + id); if (!d.open) d.showModal(); return d; };
  const closeDlg = id => $('#' + id).open && $('#' + id).close();
  const head = (id, title, extra) => h('div', { class: 'dh' }, h('h2', { id: id + 'T' }, title), extra, h('button', { class: 'ico', type: 'button', 'aria-label': t('close'), 'data-k': 'x', click: () => closeDlg(id) }, icon(X)));

  /* ───────────── RENDER: page sections ───────────── */
  function renderStatic() {
    const r = document.documentElement;
    r.lang = S.lang; r.dir = fa() ? 'rtl' : 'ltr'; r.dataset.theme = S.theme;
    document.title = t('title');
    $('meta[name=description]').content = t('desc');
    $('meta[property="og:title"]').content = t('title'); $('meta[property="og:description"]').content = t('desc');
    $('meta[property="og:locale"]').content = fa() ? 'fa_IR' : 'en_US'; $('meta[property="og:locale:alternate"]').content = fa() ? 'en_US' : 'fa_IR'; $('meta[property="og:image:alt"]').content = t('heroAlt');
    $('meta[name=theme-color]').content = S.theme === 'dark' ? '#0E0F11' : '#FAF8F5';
    $$('[data-t]').forEach(e => { e.textContent = t(e.dataset.t); });
    $$('[data-ta]').forEach(e => e.setAttribute('aria-label', t(e.dataset.ta)));
    $$('[data-tp]').forEach(e => { e.placeholder = t(e.dataset.tp); });
    $$('[data-talt]').forEach(e => { if (e instanceof HTMLImageElement) e.alt = t(e.dataset.talt); else e.setAttribute('aria-label', t(e.dataset.talt)); });
    $$('.lang button').forEach(b => b.setAttribute('aria-pressed', b.dataset.act === S.lang));
    $('#loc').replaceChildren(...Object.entries(DATA.locs).map(([id, l]) => h('option', { value: id }, T(l.name))));
    $('#loc').value = S.loc;
    $('#sort').replaceChildren(...[['rec', 'sRec'], ['price', 'sPrice'], ['down', 'sDown']].map(([v, k]) => h('option', { value: v }, t(k))));
    $('#sort').value = S.sort;
    $('#trust').replaceChildren(...[[num(4.98), 'tr1'], [num(14200) + '+', 'tr2'], [num(6), 'tr3']].map(([a, b]) => h('div', null, h('b', { class: 'num' }, a), h('span', null, t(b)))), h('p', { class: 'sample' }, t('trS')));
  }
  function renderPulse() {
    const L = DATA.locs[S.loc], w = wall(L.tz), o = API.openDay(S.loc, w.iso), on = !!o && w.min >= o[0] && w.min < o[1];
    const n = API.next(S.loc, 'any', {});
    paint($('#avail'), h('span', { class: 'dot' + (on ? '' : ' off') }),
      h('span', null, `${T(L.name)}${fa() ? '؛ ' : ': '}${on ? `${t('open')} ${t('until')} ${clock(hm(o[1]))}` : t('closed')}`,
        n && h('b', null, `${t('nextAv')}: ${n.date === addDays(w.iso, 1) ? t('tomorrow') : longDate(n.date)}${fa() ? '، ' : ', '}${clock(n.time)}`)));
    const m = S.appts.find(a => a.status !== 'x');
    $('#mine').hidden = !m;
    if (m) { $('#mineD').textContent = `${dateFmt(m.date, { month: 'short', day: 'numeric' })}${fa() ? '، ' : ', '}${clock(m.time)}`; }
  }

  function matchPlan() {
    const { goal, when, comfort } = S.find, F = DATA.finder;
    let items = { ...F.plans[goal][comfort] }, note = 'ok';
    if (when === 'soon') {
      if (items.aligners) { items = { whitening: 1 }; note = 'swap'; }
      else if (items.implant || items.fullarch) note = 'temp';
      else if (items.laser > 1) { items.laser = 1; note = 'one'; }
    } else if (when === 'flex') {
      if (items.implant || items.fullarch) note = 'long';
      else if (items.aligners) note = 'aligner';
    }
    const ids = Object.keys(items), sum = ids.reduce((n, i) => n + lineTotal(i, items[i]), 0), round = x => Math.round(x / 50) * 50;
    const visits = ids.reduce((n, i) => n + (byId[i].cat === 'skin' ? items[i] : byId[i].visits), 0);
    const lead = ids[0];
    const doc = DATA.team.find(d => d.loc.includes(S.loc) && d.does[0] === lead) || DATA.team.find(d => d.loc.includes(S.loc) && d.does.includes(lead));
    return { items, note, visits, down: Math.max(...ids.map(i => byId[i].down)), lo: round(sum * .92), hi: round(sum * 1.12), doc };
  }
  function renderFinder() {
    const F = DATA.finder;
    const set = (key, title, opts) => h('fieldset', null, h('legend', null, t(title)), h('div', { class: 'ans' }, Object.entries(opts).map(([v, l]) =>
      h('label', null, h('input', { type: 'radio', name: key, value: v, checked: S.find[key] === v, change: () => { S.find[key] = v; renderPlan(); API.trace('POST', '/api/v1/protocols/match', 200, { req: { ...S.find }, res: { items: matchPlan().items } }); } }), h('span', null, T(l))))));
    paint($('#fq'), set('goal', 'fq1', F.goal), set('when', 'fq2', F.when), set('comfort', 'fq3', F.comfort));
    renderPlan();
  }
  function renderPlan() {
    const p = matchPlan(), F = DATA.finder;
    paint($('#plan'), h('div', { class: 'k' }, t('fPlan')), h('h3', null, T(F.names[S.find.goal])), h('p', null, itemList(p.items)),
      h('dl', null, dl([[t('fVis'), num(p.visits)], [t('fDown'), down(p.down)], [t('fBud'), fa() ? `${num(p.lo / 10, { maximumFractionDigits: 0 })} تا ${num(p.hi / 10, { maximumFractionDigits: 0 })} میلیون تومان` : `${money(p.lo)} to ${money(p.hi)}`], [t('fDoc'), T(p.doc.name)]])),
      h('p', { style: 'margin-bottom:24px' }, T(F.notes[p.note])),
      h('div', { class: 'row' }, btn('btn gold', t('bookPlan'), () => openWiz({ items: p.items, doc: p.doc.id, loc: S.loc }), { 'data-k': 'pb' }),
        btn('btn line', t('toEst'), () => { S.est.items = { ...p.items }; renderEst(); calcTrace(); goTo('estimator'); toast(t('added')); }, { 'data-k': 'pe' })));
  }

  function shown() {
    const q = latin(S.q).trim().toLowerCase().replace(/ي/g, 'ی').replace(/ك/g, 'ک');
    const list = DATA.treatments.filter(x => (S.cat === 'all' || x.cat === S.cat) && (!q || q.split(/\s+/).every(w => [x.name, x.d, x.out, x.tech, DATA.cats[x.cat]].flat().concat(x.kw).join(' ').toLowerCase().includes(w))));
    if (S.sort === 'price') list.sort((a, b) => a.price - b.price);
    if (S.sort === 'down') list.sort((a, b) => a.down - b.down || a.visits - b.visits);
    return list;
  }
  function renderCards() {
    const list = shown(), wide = S.sort === 'rec' && list.length === DATA.treatments.length;
    $('#count').textContent = `${num(list.length)} ${t('found')}`;
    paint($('#cards'), list.length ? list.map((x, i) => h('article', { class: 'card' + (wide && (i === 0 || i === 5) ? ' wide' : ''), 'data-id': x.id },
      h('div', { class: 'im' }, pic(x.img, T(x.alt), wide && (i === 0 || i === 5) ? 860 : 440, wide && (i === 0 || i === 5) ? 430 : 400, wide && (i === 0 || i === 5) ? '(max-width:640px) 100vw, 860px' : '(max-width:640px) 100vw, 440px', x.art, x.fx)),
      h('h3', null, btn('', T(x.name), () => openProto(x.id), { 'data-k': 'v' + x.id })),
      h('p', { class: 'd' }, T(x.d)), h('div', { class: 'tags' }, h('span', { class: 'tag' }, T(x.out))),
      h('dl', { class: 'meta num' }, dl([[t('from'), money(x.price)], [t('time'), dur(x.mins)], [t('rec'), down(x.down)]])),
      h('div', { class: 'acts' }, btn('link', t('view'), () => openProto(x.id), { 'aria-label': `${t('view')}: ${T(x.name)}` }),
        h('label', { class: 'cmpk' }, h('input', { type: 'checkbox', id: 'cmp-' + x.id, 'data-k': 'c' + x.id, checked: S.compare.includes(x.id), change: e => toggleCmp(x.id, e.target) }), t('cmp'), h('span', { class: 'sr' }, T(x.name))))))
      : h('div', { class: 'none' }, h('p', null, t('none')), btn('link', t('clear'), () => { S.q = ''; S.cat = 'all'; $('#q').value = ''; $('#cats').sync(); renderCards(); $('#q').focus(); })));
  }
  function toggleCmp(id, box) {
    if (!box.checked) S.compare = S.compare.filter(x => x !== id);
    else if (S.compare.length === 3) { box.checked = false; toast(t('cmpMax')); return; }
    else S.compare.push(id);
    renderTray();
  }
  function renderTray() {
    const n = S.compare.length;
    paint($('#trayBox'), n ? h('div', { class: 'tray', role: 'region', 'aria-label': t('cmpT') }, h('span', { 'aria-live': 'polite' }, `${num(n)} ${t('cmpN')}`),
      btn('btn gold sm', t('cmpGo'), openCmp, { disabled: n < 2, 'data-k': 'go' }), h('button', { class: 'ico', type: 'button', 'aria-label': t('cmpClear'), click: () => { S.compare = []; renderTray(); $$('.cmpk input').forEach(b => { b.checked = false; }); } }, icon(X))) : null);
  }

  let baPos = 50;
  function setBa(v) {
    baPos = Math.max(0, Math.min(100, v));
    const box = $('#ba'), k = $('.knob', box);
    box.style.setProperty('--p', baPos + '%');
    k.setAttribute('aria-valuenow', Math.round(baPos));
    k.setAttribute('aria-valuetext', `${t('before')} ${pct(Math.round(baPos))}`);
    $('.cap.l', box).style.opacity = baPos > 16 ? 1 : 0; $('.cap.r', box).style.opacity = baPos < 84 ? 1 : 0;
  }
  function renderGallery() {
    const list = DATA.cases.filter(c => S.gcat === 'all' || c.cat === S.gcat);
    if (!list.some(c => c.id === S.gcase)) S.gcase = list[0].id;
    const c = DATA.cases.find(x => x.id === S.gcase), lab = k => `${t('fig')}${fa() ? '، ' : ', '}${fa() ? t(k) : t(k).toLowerCase()}: ${T(c.alt[+(k === 'after')])}`;
    const [a, b] = c.kind === 'smile' ? [smile(c.a, lab('before')).svg, smile(c.b, lab('after')).svg] : c.kind === 'skin' ? [skin({ tone: 0, red: c.red, seed: c.seed }, lab('before')), skin({ tone: 1, red: c.red, seed: c.seed }, lab('after'))] : [profile({ v: 0 }, lab('before')), profile({ v: 1 }, lab('after'))];
    b.classList.add('aft');
    const knob = h('div', { class: 'knob', role: 'slider', tabindex: 0, 'aria-label': t('baLabel'), 'aria-valuemin': 0, 'aria-valuemax': 100, 'data-k': 'knob',
      keydown: e => { const d = { ArrowLeft: -4, ArrowDown: -4, ArrowRight: 4, ArrowUp: 4, PageUp: 15, PageDown: -15 }[e.key]; if (d) setBa(baPos + d); else if (e.key === 'Home') setBa(0); else if (e.key === 'End') setBa(100); else return; e.preventDefault(); } }, h('i', null, icon('M8 5 3 10l5 5M12 5l5 5-5 5')));
    paint($('#ba'), a, b, h('span', { class: 'cap l' }, t('before')), h('span', { class: 'cap r' }, t('after')), knob);
    setBa(c.kind === 'profile' ? 34 : 50);
    paint($('#case'), h('h3', null, T(c.t)), h('p', { class: 'lead', style: 'margin-top:12px;font-size:16.5px' }, T(c.d)),
      h('dl', null, dl([[t('dur'), T(c.dur)], [t('visits'), num(c.v)], [t('tec'), T(c.tec)], [t('shade'), Array.isArray(c.sh) ? T(c.sh) : h('span', { class: 'ltr' }, c.sh)]])),
      h('p', { class: 'sample' }, t('caseNote')),
      h('div', { class: 'thumbs' }, list.length > 1 && list.map(x => btn('', T(x.t), () => { S.gcase = x.id; renderGallery(); }, { 'aria-pressed': x.id === c.id, 'data-k': x.id }))));
  }
  let studio;
  const studioParams = () => ({ shade: S.studio.shade / 100, align: S.studio.align / 100, width: .92 + S.studio.width / 100 * .16, length: .88 + S.studio.length / 100 * .24 });
  const SHADES = ['A3.5', 'A3', 'A2', 'A1', 'B1', 'BL4', 'BL3', 'BL2', 'BL1'];
  const shadeName = () => SHADES[Math.min(8, Math.floor(S.studio.shade / 100 * 9))];
  function renderStudio() {
    studio = smile(studioParams(), t('studioAlt'));
    paint($('#stage'), studio.svg);
    paint($('#rngs'), [['shade', 'r1'], ['align', 'r2'], ['width', 'r3'], ['length', 'r4']].map(([k, l]) => {
      const val = () => k === 'shade' ? shadeName() : pct(S.studio[k]);
      const out = h('output', { for: 'r-' + k, class: 'num ltr' }, val());
      return h('div', { class: 'rng' }, h('label', { for: 'r-' + k }, t(l)), out, h('input', { type: 'range', id: 'r-' + k, 'data-k': 'r' + k, min: 0, max: 100, value: S.studio[k], 'aria-valuetext': val(), input: e => { S.studio[k] = +e.target.value; out.textContent = val(); e.target.setAttribute('aria-valuetext', val()); studio.put(studioParams()); } }));
    }));
  }

  function renderTeam() {
    const list = DATA.team.filter(d => (S.dcat === 'all' || d.cat === S.dcat || d.does.some(i => byId[i].cat === S.dcat)) && (S.dloc === 'all' || d.loc.includes(S.dloc)));
    paint($('#team'), list.length ? list.map(d => h('article', { class: 'doc' }, h('div', { class: 'im' }, pic(d.img, lookOf(d), 420, 525, '(max-width:640px) 100vw, 420px')),
      h('h3', null, T(d.name)), h('p', { class: 'role' }, T(d.role)), h('p', { class: 'lg' }, `${T(d.sp).join(fa() ? '، ' : ', ')} · ${d.loc.map(l => T(DATA.locs[l].name)).join(fa() ? ' و ' : ' and ')}`),
      h('div', { class: 'tags' }, d.tags.map(x => h('span', { class: 'tag' }, T(x)))),
      h('div', { class: 'row' }, btn('link', t('profile'), () => openDoc(d.id), { 'aria-label': `${t('profile')}: ${T(d.name)}` }), btn('link', t('bookShort'), () => openWiz({ doc: d.id }), { 'aria-label': `${t('bookWith')} ${T(d.name)}` })))) : h('p', { class: 'none' }, t('noDoc')));
  }
  function renderFly() {
    const tabs = $('#fly');
    paint(tabs, DATA.fly.map((p, i) => h('button', { type: 'button', role: 'tab', id: 'fly' + i, 'data-k': 'f' + i, 'aria-controls': 'phase', 'aria-selected': S.fly === i, tabindex: S.fly === i ? 0 : -1, click: () => { S.fly = i; renderFly(); }, keydown: e => { const d = (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0) * (fa() ? -1 : 1); if (d) { S.fly = (S.fly + d + 3) % 3; renderFly(); $('#fly' + S.fly).focus(); } } }, h('b', null, T(p.t)), T(p.s))));
    $('#phase').setAttribute('aria-labelledby', 'fly' + S.fly);
    paint($('#phase'), h('ol', { class: 'tl' }, DATA.fly[S.fly].li.map(x => h('li', null, T(x)))));
    paint($('#perks'), DATA.perks.map(([a, b]) => h('div', null, h('b', null, T(a)), h('span', null, T(b)))));
  }

  /* estimator */
  function bill() {
    const { items, tier, months, ins } = S.est, ids = Object.keys(items);
    const sub = ids.reduce((n, i) => n + lineTotal(i, items[i]), 0), member = tier === 'con' && sub > 0;
    const disc = member ? Math.round(sub * CONFIG.memberRate) : 0, fee = member ? CONFIG.membership : 0;
    const restorative = ids.filter(i => byId[i].ins).reduce((n, i) => n + lineTotal(i, items[i]), 0);
    const insr = ins ? Math.min(CONFIG.insuranceCap, Math.round(restorative * CONFIG.insuranceShare)) : 0;
    const total = sub - disc + fee - insr;
    return { sub, disc, fee, insr, total, monthly: months ? total / months : total };
  }
  let calcT;
  const calcTrace = () => { clearTimeout(calcT); calcT = setTimeout(() => { const b = bill(); API.trace('POST', '/api/v1/estimates/calculate', 200, { req: { items: S.est.items, tier: S.est.tier, months: S.est.months, insurance: S.est.ins }, res: { total_usd: b.total, monthly_usd: +b.monthly.toFixed(2) } }); }, 350); };
  function setItem(id, q) { if (q) S.est.items[id] = q; else delete S.est.items[id]; renderEst(); calcTrace(); }
  function renderEst() {
    paint($('#opts'), DATA.treatments.map(x => {
      const q = S.est.items[x.id] || 0, first = x.qty ? x.qty[0] : 1;
      return h('div', { class: 'opt' }, h('input', { type: 'checkbox', id: 'e-' + x.id, 'data-k': 'e' + x.id, checked: !!q, change: e => setItem(x.id, e.target.checked ? first : 0) }),
        h('label', { for: 'e-' + x.id }, T(x.name), h('small', { class: 'num' }, `${money(unitPrice(x, q || first))} ${T(x.unit)}`)),
        x.tiers && q ? h('div', { class: 'qty' }, h('select', { 'data-k': 'q' + x.id, 'aria-label': `${T(x.name)}: ${t('teeth')}`, change: e => setItem(x.id, +e.target.value) }, x.qty.map(n => h('option', { value: n, selected: n === q }, `${num(n)} ${t('teeth')}`))))
          : x.qty && q ? h('div', { class: 'qty', role: 'group', 'aria-label': T(x.name) }, btn('', '−', () => setItem(x.id, q - 1), { 'aria-label': `${t('less')}: ${T(x.name)}`, 'data-k': 'm' + x.id }), h('output', null, num(q)), btn('', '+', () => setItem(x.id, Math.min(x.qty.at(-1), q + 1)), { 'aria-label': `${t('more')}: ${T(x.name)}`, 'data-k': 'a' + x.id })) : h('span'),
        h('span', { class: 'p num' }, q ? money(lineTotal(x.id, q)) : ''));
    }));
    const b = bill(), any = b.sub > 0, saved = STORE.get('estimate');
    const seg = (key, opts) => { const box = h('div', { class: 'seg', role: 'group' }, opts.map(([v, l]) => btn('', t(l), () => { S.est[key] = v; renderEst(); calcTrace(); }, { 'aria-pressed': S.est[key] === v, 'data-k': 's' + v }))); slideTo(box); return box; };
    paint($('#bill'), h('span', { class: 'lab' }, t('care')), seg('tier', [['std', 'std'], ['con', 'con']]), h('p', { class: 'sample', style: 'margin-top:-8px;margin-bottom:16px' }, t(S.est.tier === 'con' ? 'conD' : 'stdD')),
      h('span', { class: 'lab' }, t('payH')), seg('months', [[0, 'full'], [12, 'm12'], [24, 'm24']]),
      h('label', { class: 'chk' }, h('input', { type: 'checkbox', id: 'e-ins', 'data-k': 'ins', checked: S.est.ins, change: e => { S.est.ins = e.target.checked; renderEst(); calcTrace(); } }), h('span', null, t('ins'))),
      any ? [h('dl', { class: 'sum' }, dl([[t('sub'), money(b.sub)], b.disc && [t('disc'), money(-b.disc)], b.fee && [t('memb'), money(b.fee)], b.insr && [t('insr'), money(-b.insr)], [t('total'), money(b.total)]])),
        h('div', { class: 'pay', 'aria-live': 'polite' }, h('b', { class: 'num' }, money(b.monthly)), S.est.months ? `${t('perM')} ${num(S.est.months)} ${t('months')}` : t('onceP')),
        btn('btn', t('lock'), () => openWiz({ items: { ...S.est.items } }), { 'data-k': 'lock' }),
        h('div', { class: 'two' }, btn('btn line sm', t('save'), () => { STORE.set('estimate', { ...S.est, items: { ...S.est.items } }); renderEst(); toast(t('savedM')); API.trace('PUT', '/api/v1/estimates/draft', 200, { req: { items: S.est.items } }); }, { 'data-k': 'save' }), btn('btn line sm', t('print'), printEst, { 'data-k': 'prt' }))]
        : h('p', { class: 'note', 'aria-live': 'polite' }, t('pickOne')),
      saved && h('div', { class: 'saved' }, h('span', null, `${t('savedAt')}: ${itemList(cleanItems(saved.items))}`), btn('link', t('restore'), () => { S.est = { tier: saved.tier === 'con' ? 'con' : 'std', months: [0, 12, 24].includes(saved.months) ? saved.months : 12, ins: !!saved.ins, items: cleanItems(saved.items) }; renderEst(); calcTrace(); toast(t('restored')); }, { 'data-k': 'rest' })),
      fa() && h('p', { class: 'sample', style: 'margin-top:12px' }, t('rate')));
  }
  function printSheet(title, rows, foot) {
    paint($('#receipt'), h('h1', null, 'Aurelia Atelier'), h('p', null, title), h('dl', { class: 'recap' }, dl(rows)), h('p', null, foot || t('legal')));
    window.print();
  }
  const printEst = () => { const b = bill(); printSheet(t('estSheet'), [...Object.entries(S.est.items).map(([i, q]) => [itemName(i, q), money(lineTotal(i, q))]), b.disc && [t('disc'), money(-b.disc)], b.fee && [t('memb'), money(b.fee)], b.insr && [t('insr'), money(-b.insr)], [t('total'), money(b.total)], S.est.months && [`${num(S.est.months)} ${t('months')}`, money(b.monthly)]]); };

  function renderStories() {
    paint($('#score'), h('div', { class: 'score num' }, num(4.98)), h('p', null, t('rOf')),
      h('div', { class: 'bars' }, DATA.dist.map(([s, p]) => h('div', { class: 'num' }, h('span', null, `${num(s)} ${t(s === 1 ? 'star1' : 'star')}`), h('i', { style: `--w:${p}%` }), h('span', null, num(p) + (fa() ? '٪' : '%'))))), h('p', { class: 'sample' }, t('rN')));
    paint($('#quotes'), DATA.reviews.map(r => h('figure', null, h('blockquote', null, T(r.q)), h('figcaption', null, `${T(r.n)}${fa() ? '، ' : ', '}${T(r.c)}`, h('span', { class: 'tag' }, T(byId[r.t].name))))));
  }
  function renderFaq() {
    paint($('#acc'), DATA.faq.filter(f => f[0] === S.fcat).map(([, q, a], i) => {
      const row = h('div', { class: S.fopen === i ? 'open' : '' }, h('h3', null, h('button', { type: 'button', class: 'q', id: 'q' + i, 'aria-expanded': S.fopen === i, 'aria-controls': 'a' + i, click: () => {
        S.fopen = S.fopen === i ? -1 : i;
        $$('#acc>div').forEach((d, j) => { d.classList.toggle('open', j === S.fopen); $('.q', d).setAttribute('aria-expanded', j === S.fopen); });
      } }, T(q))), h('div', { class: 'a', id: 'a' + i, role: 'region', 'aria-labelledby': 'q' + i }, h('div', null, h('p', null, T(a)))));
      return row;
    }));
  }
  function renderFoot() {
    const L = DATA.locs[S.loc], groups = [];
    for (const d of [1, 2, 3, 4, 5, 6, 0]) {
      const o = L.hrs[d], v = o ? `${clock(hm(o[0]))} ${fa() ? 'تا' : 'to'} ${clock(hm(o[1]))}` : t('closedD'), last = groups.at(-1);
      if (last && last.v === v) last.b = d; else groups.push({ a: d, b: d, v });
    }
    const wd = d => dateFmt(addDays('2026-11-01', d), { weekday: 'short' });
    const msg = h('p', { class: 'msg', role: 'status' });
    const mail = h('input', { type: 'email', id: 'nl', 'aria-label': t('emailP'), placeholder: t('emailP'), autocomplete: 'email', input: () => { msg.textContent = ''; mail.removeAttribute('aria-invalid'); } });
    paint($('#cols'), h('div', null, h('h3', null, T(L.name)), h('p', null, T(L.addr)), h('p', { style: 'margin-top:10px' }, btn('link', T(DATA.locs[S.loc === 'bh' ? 'zh' : 'bh'].name), () => setLoc(S.loc === 'bh' ? 'zh' : 'bh')))),
      h('div', null, h('h3', null, t('hours')), h('dl', { class: 'num' }, groups.map(g => h('div', null, h('dt', null, g.a === g.b ? wd(g.a) : `${wd(g.a)} ${fa() ? 'تا' : 'to'} ${wd(g.b)}`), h('dd', null, g.v))))),
      h('div', null, h('h3', null, t('contact')), h('p', null, h('span', { class: 'ltr num' }, L.tel)), h('p', null, 'hello@aurelia.example'), h('p', { style: 'margin-top:10px' }, t('emerg'), ' ', h('span', { class: 'ltr num' }, L.sos))),
      h('form', { novalidate: true, submit: e => {
        e.preventDefault();
        const ok = !API.validate({ email: mail.value }).email;
        if (ok) { mail.value = ''; msg.textContent = t('subOk'); API.trace('POST', '/api/v1/newsletter', 202, { req: { email: '[redacted]' } }); } else { mail.setAttribute('aria-invalid', 'true'); msg.textContent = t('eMail'); mail.focus(); }
      } }, h('h3', null, t('news')), h('p', null, t('newsD')), h('div', { class: 'news' }, mail, h('button', { class: 'btn gold sm' }, t('subB'))), msg));
  }

  /* ───────────── MODALS: protocol, comparison, profile, menu ───────────── */
  const shownId = {};
  function openProto(id) {
    const x = byId[id], box = $('#proto');
    paint(box, head('proto', T(x.name)), h('div', { class: 'db', tabindex: 0 }, h('div', { class: 'hero-im' }, pic(x.img, T(x.alt), 620, 300, '620px', x.art, x.fx)), h('p', { class: 'lead' }, T(x.d)),
      h('dl', { class: 'recap' }, dl([[t('from'), `${money(x.price)} ${T(x.unit)}`], [t('time'), dur(x.mins)], [t('visits'), num(x.visits)], [t('rec'), down(x.down)]])),
      h('section', null, h('h3', null, t('tlH')), h('ol', { class: 'tl', style: 'margin-top:14px' }, x.steps.map(([a, b]) => h('li', null, h('b', null, T(a)), h('span', null, T(b)))))),
      h('section', { style: 'margin-top:14px' }, h('h3', null, t('idH')), h('ul', { class: 'dash' }, x.ideal.map(i => h('li', null, T(i))))),
      h('section', null, h('h3', null, t('tech')), h('p', null, T(x.tech))),
      h('section', { class: 'qa' }, h('h3', null, t('qaH')), x.qa.map(([q, a]) => [h('b', null, T(q)), h('p', null, T(a))]))),
      h('div', { class: 'df' }, btn('btn line', t('addEst'), () => { setItem(id, S.est.items[id] || (x.qty ? x.qty[0] : 1)); toast(t('added')); }, { 'data-k': 'ae' }), btn('btn', t('bookThis'), () => { closeDlg('proto'); openWiz({ items: { [id]: x.qty ? x.qty[0] : 1 } }); }, { 'data-k': 'bt' })));
    openDlg('proto');
    shownId.proto = id;
    API.trace('GET', `/api/v1/treatments/${id}`, 200);
  }
  function openCmp() {
    const xs = S.compare.map(i => byId[i]), row = (l, f) => h('tr', null, h('th', { scope: 'row' }, l), xs.map(x => h('td', { class: 'num' }, f(x))));
    paint($('#cmp'), head('cmp', t('cmpT')), h('div', { class: 'db', tabindex: 0 }, h('div', { class: 'scrollx' }, h('table', { class: 'cmpt' }, h('thead', null, h('tr', null, h('td'), xs.map(x => h('th', { scope: 'col' }, T(x.name))))),
      h('tbody', null, row(t('from'), x => `${money(x.price)} ${T(x.unit)}`), row(t('visits'), x => num(x.visits)), row(t('time'), x => dur(x.mins)), row(t('rec'), x => down(x.down)), row(t('best'), x => T(x.ideal[0])), row(t('tech'), x => T(x.tech)),
        h('tr', null, h('td'), xs.map(x => h('td', null, btn('btn sm', t('bookShort'), () => { closeDlg('cmp'); openWiz({ items: { [x.id]: x.qty ? x.qty[0] : 1 } }); }, { 'aria-label': `${t('bookThis')}: ${T(x.name)}` })))))))));
    openDlg('cmp');
  }
  function openDoc(id) {
    const d = docById[id];
    paint($('#doc'), head('doc', T(d.name)), h('div', { class: 'docm', tabindex: 0 }, h('div', { class: 'im' }, pic(d.img, lookOf(d), 420, 620, '420px')), h('div', { class: 'tx' }, h('p', { style: 'color:var(--goldink);font-weight:600' }, T(d.role)), h('blockquote', null, T(d.q)),
      h('h3', null, t('edu')), h('ul', { class: 'dash' }, d.edu.map(x => h('li', null, T(x)))), h('h3', null, t('focus')), h('p', null, T(d.f)), h('h3', null, t('langs')), h('p', null, T(d.sp).join(fa() ? '، ' : ', ')),
      btn('btn', `${t('bookWith')} ${T(d.name)}`, () => { closeDlg('doc'); openWiz({ doc: id }); }, { style: 'margin-top:26px;white-space:normal' }))));
    openDlg('doc'); shownId.doc = id;
  }
  function openMenu() {
    paint($('#menu'), head('menu', t('menu')), h('div', { class: 'db' }, h('ul', null, SECTIONS.map(([id, k]) => h('li', null, h('a', { href: '#' + id, class: 'link', style: 'font:500 28px/1.5 var(--serif);text-decoration:none', click: () => closeDlg('menu') }, t(k))))),
      h('div', { style: 'margin-top:24px' }, h('label', { class: 'lab', for: 'mloc' }, t('locLabel')), h('select', { class: 'sel', id: 'mloc', style: 'display:block;width:100%;margin-top:6px', change: e => setLoc(e.target.value) }, Object.entries(DATA.locs).map(([id, l]) => h('option', { value: id, selected: id === S.loc }, T(l.name))))),
      h('div', { class: 'row', style: 'margin-top:20px' }, btn('btn line sm', t('cmdOpen'), () => { closeDlg('menu'); openCmdk(); }), btn('btn line sm', t('tourBtn'), () => { closeDlg('menu'); startTour(); }))),
      h('div', { class: 'df' }, btn('btn', t('bookLong'), () => { closeDlg('menu'); resumeWiz(); }, { style: 'flex:1' })));
    openDlg('menu');
  }

  /* ───────────── MODALS: booking wizard ───────────── */
  const blankForm = () => ({ name: '', email: '', phone: '', kind: 'new', notes: '', consent: false });
  let B = { form: blankForm() }, holdT;
  /** Plain "Book" buttons return to an unfinished booking. Buttons that name a treatment, doctor, or time start a new one. */
  function resumeWiz() {
    if (!B.items || B.move || B.step > 4 || !Object.keys(B.items).length) return openWiz();
    if (B.step === 4 && !API.slots(B.loc, B.doc, B.items, B.date).some(s => s.free && s.time === B.time)) { B.time = null; B.step = 3; B.err = { step: 'eSlot' }; }
    if (B.step === 4) startHold();
    renderWiz(); openDlg('wiz');
  }
  function openWiz(o = {}) {
    const loc = o.loc || (o.doc && o.doc !== 'any' && !docById[o.doc].loc.includes(S.loc) ? docById[o.doc].loc[0] : S.loc);
    clearInterval(holdT);
    B = { step: o.step || 1, items: { ...(o.items || (o.doc && !o.move ? { [docById[o.doc].does[0]]: byId[docById[o.doc].does[0]].qty?.[0] || 1 } : {})) }, addons: o.addons ? [...o.addons] : [], loc, doc: o.doc || 'any', date: null, time: null, month: null, err: {}, tried: false, move: o.move || null, key: crypto.randomUUID ? crypto.randomUUID() : hex(16), lost: null, form: { ...B.form, notes: o.note ? o.note() : B.form.notes, consent: false }, autoNote: o.note || null, hold: 0 };
    if (o.slot) { B.date = o.slot.date; B.time = o.slot.time; }
    renderWiz(); openDlg('wiz');
  }
  $('#wiz').addEventListener('close', () => clearInterval(holdT));
  /** The wizard covers the page header, so it carries its own language switch. */
  const wizLang = () => btn('link swap', t('otherLang'), () => setLang(fa() ? 'en' : 'fa'), { 'data-k': 'wl', lang: fa() ? 'en' : 'fa' });
  const wizOpts = () => API.who(B.loc, B.items);
  function wizGo(n) {
    if (n > B.step) {
      if (B.step === 1 && !Object.keys(B.items).length) { B.err = { step: 'eItem' }; return renderWiz(); }
      if (B.step === 3 && !B.time) { B.err = { step: 'eSlot' }; renderWiz(); $('#wiz .note.bad').scrollIntoView({ block: 'nearest' }); return; }
    }
    B.err = {}; B.step = n;
    if (n === 2 && B.doc !== 'any' && !wizOpts().some(d => d.id === B.doc)) B.doc = 'any';
    if (n === 3) {
      if (!B.date || !API.slots(B.loc, B.doc, B.items, B.date).some(s => s.free)) { const x = API.next(B.loc, B.doc, B.items); B.date = x?.date; B.time = null; }
      if (B.time && !API.freeDoc(B.loc, B.doc, B.items, B.date, B.time)) B.time = null;
      B.month = null;
      API.trace('GET', `/api/v1/availability?location=${B.loc}&specialist=${B.doc}&date=${B.date}`, 200, { res: { open: API.slots(B.loc, B.doc, B.items, B.date).filter(s => s.free).map(s => s.time) } });
    }
    if (n === 4) startHold(); else clearInterval(holdT);
    renderWiz(); $('#wiz .db').scrollTop = 0; $('#wizS')?.focus();
  }
  const holdText = () => digits(`${Math.floor(B.hold / 60)}:${String(B.hold % 60).padStart(2, '0')}`);
  function startHold() {
    clearInterval(holdT); B.hold = CONFIG.holdSeconds;
    API.trace('POST', '/api/v1/holds', 201, { req: { start: instant(B.date, B.time, DATA.locs[B.loc].tz).toISOString() }, res: { expires_in: B.hold } });
    holdT = setInterval(() => {
      B.hold--; const e = $('#hold'); if (e) e.textContent = holdText();
      if (B.hold <= 0) { clearInterval(holdT); B.time = null; B.step = 3; B.err = { step: 'holdX' }; renderWiz(); }
    }, 1000);
  }
  function renderWiz() {
    const n = B.step, moving = !!B.move;
    if (n === 5) return renderDone();
    const last = moving ? n === 3 : n === 4, first = moving ? 3 : 1;
    const body = [wiz1, wiz2, wiz3, wiz4][n - 1]();
    paint($('#wiz'), head('wiz', t(moving ? 'wR' : 'wT'), wizLang()), !moving && h('div', { class: 'prog', 'aria-hidden': 'true' }, [1, 2, 3, 4, 5].map(i => h('i', { class: i <= n ? 'on' : '' }))),
      h('div', { class: 'db' }, !moving && h('p', { class: 'sample' }, `${t('step')} ${num(n)} ${t('of')} ${num(5)}${fa() ? '؛ ' : '. '}${t('demoLine')}`), body, B.err.step && h('p', { class: 'note bad', role: 'alert' }, t(B.err.step))),
      h('div', { class: 'df' }, n > first ? btn('btn line', t('back'), () => wizGo(n - 1), { 'data-k': 'bk' }) : h('span'), btn('btn', last ? t(moving ? 'confR' : 'confirm') : t('next'), last ? submitWiz : () => wizGo(n + 1), { 'data-k': 'nx' })));
  }
  const wizHead = (a, b) => [h('h3', { id: 'wizS', tabindex: -1, style: 'outline:0' }, t(a)), b && h('p', { class: 'hint' }, t(b))];
  function wiz1() {
    return [wizHead('w1', 'w1h'), h('div', { class: 'pick' }, DATA.treatments.map(x => h('label', null, h('input', { type: 'checkbox', 'data-k': 'w' + x.id, checked: !!B.items[x.id], change: e => { if (e.target.checked) B.items[x.id] = x.qty ? x.qty[0] : 1; else delete B.items[x.id]; B.err = {}; B.time = null; renderWiz(); } }), h('span', null, h('b', null, B.items[x.id] ? itemName(x.id, B.items[x.id]) : T(x.name)), h('small', null, T(DATA.cats[x.cat]))), h('span', { class: 'pr num' }, `${t('from')} ${money(x.price)}`)))),
      h('section', null, h('h3', null, t('addH')), h('div', { class: 'pick', style: 'margin-top:12px' }, DATA.addons.map(a => h('label', null, h('input', { type: 'checkbox', 'data-k': 'w' + a.id, checked: B.addons.includes(a.id), change: e => { B.addons = e.target.checked ? [...B.addons, a.id] : B.addons.filter(i => i !== a.id); } }), h('span', null, h('b', null, T(a.n)), h('small', null, T(a.d))), h('span', { class: 'pr num' }, money(a.p))))))];
  }
  function wiz2() {
    const opt = (id, node, a, b) => h('label', null, h('input', { type: 'radio', name: 'wdoc', 'data-k': 'd' + id, checked: B.doc === id, change: () => { B.doc = id; B.time = null; } }), h('span', { class: 'av' }, node, h('span', null, h('b', null, a), h('small', null, b))), h('span'));
    return [wizHead('w2', 'w2h'), h('div', { class: 'pick', style: 'grid-template-columns:1fr 1fr;margin-bottom:22px' }, Object.entries(DATA.locs).map(([id, l]) => h('label', { style: 'grid-template-columns:22px 1fr' }, h('input', { type: 'radio', name: 'wloc', 'data-k': 'l' + id, checked: B.loc === id, change: () => { B.loc = id; B.time = null; B.date = null; if (B.doc !== 'any' && !wizOpts().some(d => d.id === B.doc)) B.doc = 'any'; renderWiz(); } }), h('b', null, T(l.name))))),
      h('div', { class: 'pick' }, opt('any', h('span', { class: 'ph', style: 'display:grid;place-items:center;color:var(--goldink);font:500 24px/1 "Cormorant Garamond",serif' }, 'A'), t('any'), t('anyD')), wizOpts().map(d => { const im = pic(d.img, '', 104, 104, '52px'); return opt(d.id, h('span', { class: 'ph', style: 'overflow:hidden' }, im), T(d.name), T(d.role)); }))];
  }
  /** One month grid for either calendar: walk back to day 1, then forward until the month changes. */
  function monthGrid(iso) {
    const f = new Intl.DateTimeFormat(fa() ? 'en-u-ca-persian-nu-latn' : 'en-u-ca-gregory-nu-latn', { timeZone: 'UTC', month: 'numeric', day: 'numeric' });
    const part = d => Object.fromEntries(f.formatToParts(noon(d)).map(p => [p.type, p.value]));
    const start = addDays(iso, 1 - +part(iso).day), m = part(start).month, days = [];
    for (let d = start; part(d).month === m; d = addDays(d, 1)) days.push(d);
    return days;
  }
  function wiz3() {
    const L = DATA.locs[B.loc], today = wall(L.tz).iso, max = addDays(today, CONFIG.horizonDays);
    const days = monthGrid(B.month || B.date || today), w0 = fa() ? 6 : 0, pad = (noon(days[0]).getUTCDay() - w0 + 7) % 7;
    const nav = (d, k, lab, off) => h('button', { type: 'button', class: 'ico', disabled: off, style: off ? 'opacity:.3' : null, 'aria-label': t(lab), 'data-k': k, click: () => { B.month = d; renderWiz(); } }, h('span', { class: 'flip', style: 'display:block' }, icon(k === 'pm' ? 'M12 4 6 10l6 6' : 'M8 4l6 6-6 6')));
    const slots = B.date ? API.slots(B.loc, B.doc, B.items, B.date) : [];
    let local = null;
    if (B.time) { const at = instant(B.date, B.time, L.tz), mine = Intl.DateTimeFormat().resolvedOptions().timeZone; if (wall(mine, at).min !== wall(L.tz, at).min) { const w = wall(mine, at); local = `${t('yours')} ${longDate(w.iso)}${fa() ? '، ' : ', '}${clock(hm(w.min))}`; } }
    return [wizHead('w3'), h('p', { class: 'hint' }, `${t('tzN')} `, h('b', null, T(L.tzn)), ' ', h('span', { class: 'ltr', style: 'font:400 13.5px var(--mono)' }, `(${L.tz})`)),
      h('div', { class: 'cal' }, h('div', { class: 'mh' }, nav(addDays(days[0], -1), 'pm', 'prevM', days[0] <= today), h('span', { 'aria-live': 'polite' }, `${dateFmt(days[9], { month: 'long' })} ${fa() ? digits(new Intl.DateTimeFormat('en-u-ca-persian-nu-latn', { timeZone: 'UTC', year: 'numeric' }).formatToParts(noon(days[9])).find(p => p.type === 'year' || p.type === 'relatedYear').value) : days[9].slice(0, 4)}`), nav(addDays(days.at(-1), 1), 'nm', 'nextM', days.at(-1) >= max)),
        h('div', { class: 'g' }, [0, 1, 2, 3, 4, 5, 6].map(i => h('span', null, dateFmt(addDays('2026-11-01', w0 + i), { weekday: fa() ? 'narrow' : 'short' }))), Array.from({ length: pad }, () => h('span')),
          days.map(d => { const ok = d > today && d <= max && API.slots(B.loc, B.doc, B.items, d).some(s => s.free); return btn('num', dateFmt(d, { day: 'numeric' }), () => { B.date = d; B.time = null; B.err = {}; B.lost = null; renderWiz(); API.trace('GET', `/api/v1/availability?location=${B.loc}&specialist=${B.doc}&date=${d}`, 200, { res: { open: API.slots(B.loc, B.doc, B.items, d).filter(s => s.free).map(s => s.time) } }); }, { disabled: !ok, 'aria-pressed': d === B.date, 'aria-label': longDate(d), 'data-k': 'd' + d }); }))),
      B.date && h('p', { style: 'font-weight:600;margin-bottom:12px' }, longDate(B.date)),
      slots.length ? h('div', { class: 'slots', role: 'group', 'aria-label': t('slotsL') }, slots.map(s => s.free ? btn('num', clock(s.time), () => { B.time = s.time; B.err = {}; B.lost = null; renderWiz(); }, { 'aria-pressed': s.time === B.time, 'data-k': 't' + s.time }) : h('button', { type: 'button', disabled: true, class: 'num' }, h('s', null, clock(s.time)), h('small', null, t('booked'))))) : h('p', { class: 'hint' }, t('noSlots')),
      local && h('p', { class: 'note' }, local),
      B.lost && h('div', { class: 'note bad', role: 'alert' }, `${t('lost')} ${B.lost.date === B.date ? '' : longDate(B.lost.date) + (fa() ? '، ' : ', ')}${clock(B.lost.time)}. `, btn('link', t('take'), () => { B.date = B.lost.date; B.time = B.lost.time; B.month = null; B.lost = null; renderWiz(); }, { 'data-k': 'take' })),
      B.time && !B.lost && h('p', { class: 'sample', style: 'margin-top:14px' }, `${t('clashH')}: `, btn('link', t('clash'), collide, { 'data-k': 'clash', style: 'font-size:14px' }))];
  }
  /** Another patient commits first: every matching specialist loses this slot, and the lock answers 409. */
  function collide() {
    (B.doc === 'any' ? wizOpts() : [docById[B.doc]]).forEach(d => API.taken.add([B.loc, d.id, B.date, B.time].join('|')));
    B.lost = API.next(B.loc, B.doc, B.items, B.date + B.time);
    API.trace('POST', '/api/v1/appointments/reserve', 409, { req: { start: instant(B.date, B.time, DATA.locs[B.loc].tz).toISOString() }, res: { error: 'slot_taken', next: B.lost }, key: B.key });
    B.time = null; renderWiz(); $('#wiz .note.bad').scrollIntoView({ block: 'center' });
  }
  function maskPhone(v) {
    const raw = latin(v).replace(/[^\d+]/g, '');
    if (raw.startsWith('+')) return '+' + raw.slice(1).replace(/\D/g, '').slice(0, 15).replace(/(\d{1,2})(\d{0,3})(\d{0,3})(\d{0,7})/, (_, ...p) => p.slice(0, 4).filter(Boolean).join(' '));
    if (raw.startsWith('0')) return raw.slice(0, 11).replace(/(\d{4})(\d{0,3})(\d{0,4})/, (_, a, b, c) => [a, b, c].filter(Boolean).join(' '));
    const d = raw.replace(/^1/, '').slice(0, 10);
    return d.length < 4 ? d : d.length < 7 ? `(${d.slice(0, 3)}) ${d.slice(3)}` : `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
  }
  function wiz4() {
    const check = k => { if (!B.tried && !B.form[k]) return; const e = API.validate(B.form)[k], el = $('#w-' + k), m = $('#w-' + k + '-e'); if (e) { el.setAttribute('aria-invalid', 'true'); m.textContent = t(e); } else { el.removeAttribute('aria-invalid'); m.textContent = ''; } };
    wiz4.check = check;
    const field = (k, label, more) => h('label', { class: 'f' }, t(label), h('input', { id: 'w-' + k, 'data-k': 'i' + k, value: B.form[k], 'aria-describedby': `w-${k}-e`, required: true, input: e => { if (k === 'phone') { const v = maskPhone(e.target.value); if (e.target.selectionStart === e.target.value.length) e.target.value = v; } B.form[k] = e.target.value; if ($('#w-' + k + '-e').textContent) check(k); }, blur: () => check(k), ...more }), h('span', { class: 'e', id: `w-${k}-e`, 'aria-live': 'polite' }));
    return [wizHead('w4', 'w4h'), h('p', { class: 'note' }, `${longDate(B.date)}${fa() ? '، ' : ', '}${clock(B.time)}. ${t('held')} `, h('b', { id: 'hold', class: 'num' }, holdText())),
      field('name', 'fn', { autocomplete: 'name' }), field('email', 'em', { type: 'email', autocomplete: 'email', dir: 'ltr' }), field('phone', 'ph', { type: 'tel', autocomplete: 'tel', dir: 'ltr', placeholder: fa() ? '۰۹۱۲ ۰۰۰ ۰۰۰۰' : '(310) 555-0100' }),
      h('div', { class: 'row', role: 'radiogroup', 'aria-label': t('kindL'), style: 'gap:22px;margin-bottom:16px' }, [['new', 'isNew'], ['ret', 'isRet']].map(([v, l]) => h('label', { class: 'chk' }, h('input', { type: 'radio', name: 'kind', checked: B.form.kind === v, change: () => { B.form.kind = v; } }), t(l)))),
      h('label', { class: 'f' }, t('notes'), h('textarea', { id: 'w-notes', maxlength: 600, value: B.form.notes, input: e => { B.form.notes = e.target.value; } })),
      h('label', { class: 'chk' }, h('input', { type: 'checkbox', id: 'w-consent', 'aria-describedby': 'w-consent-e', checked: B.form.consent, change: e => { B.form.consent = e.target.checked; check('consent'); }, style: 'margin-top:2px' }), h('span', null, t('consent'), h('span', { class: 'e', id: 'w-consent-e', 'aria-live': 'polite' })))];
  }
  function submitWiz() {
    if (B.move) return submitMove();
    B.tried = true;
    const res = API.reserve(B, B.key);
    if (res.status === 422) { ['name', 'email', 'phone', 'consent'].forEach(wiz4.check); $('#w-' + Object.keys(res.body.errors)[0])?.focus(); return; }
    if (res.status === 409) { B.lost = res.body.next; B.time = null; B.step = 3; return renderWiz(); }
    clearInterval(holdT);
    B.done = { ref: res.body.ref, items: B.items, addons: B.addons, loc: B.loc, doc: res.body.specialist, date: B.date, time: B.time, name: B.form.name.trim(), status: 'ok' };
    if (!S.appts.some(a => a.ref === B.done.ref)) S.appts.unshift(B.done);
    STORE.set('appts', S.appts); B.step = 5; renderPulse(); renderWiz(); $('#wizS').focus();
  }
  function submitMove() {
    if (!B.time) { B.err = { step: 'eSlot' }; return renderWiz(); }
    const a = S.appts.find(x => x.ref === B.move), d = API.freeDoc(B.loc, B.doc, B.items, B.date, B.time);
    Object.assign(a, { date: B.date, time: B.time, doc: d.id, seq: (a.seq || 0) + 1 });
    STORE.set('appts', S.appts); API.trace('PATCH', `/api/v1/appointments/${a.ref}`, 200, { req: { start: instant(a.date, a.time, DATA.locs[a.loc].tz).toISOString() }, key: B.key });
    closeDlg('wiz'); renderPulse(); toast(t('moved')); openAppts();
  }
  const apptRows = a => [[t('when'), `${longDate(a.date)}${fa() ? '، ' : ', '}${clock(a.time)} (${T(DATA.locs[a.loc].tzn)})`], [t('where'), T(DATA.locs[a.loc].name)], [t('who'), T(docById[a.doc].name)], [t('what'), [itemList(cleanItems(a.items)), ...(a.addons || []).map(i => T(DATA.addons.find(x => x.id === i)?.n || ''))].filter(Boolean).join(fa() ? '، ' : ', ')]];
  const printAppt = a => printSheet(t('receipt'), [[t('refL'), h('span', { class: 'ltr' }, a.ref)], [t('patient'), a.name], ...apptRows(a)]);
  function renderDone() {
    const a = B.done;
    paint($('#wiz'), head('wiz', t('wT'), wizLang()), h('div', { class: 'prog', 'aria-hidden': 'true' }, [1, 2, 3, 4, 5].map(() => h('i', { class: 'on' }))), h('div', { class: 'db' },
      h('svg', { class: 'seal', viewBox: '0 0 62 80', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.6, 'aria-hidden': 'true' }, h('path', { d: 'M2 79V31a29 29 0 0 1 58 0v48' }), h('path', { d: 'M19 46l9 9 16-19', 'stroke-linecap': 'round' })),
      h('h3', { id: 'wizS', tabindex: -1, style: 'font-size:38px;outline:0' }, t('w5')), h('p', { class: 'hint' }, t('w5h')), h('p', { class: 'lab' }, t('refL')), h('p', { class: 'ref' }, a.ref),
      h('dl', { class: 'recap' }, dl([[t('patient'), a.name], ...apptRows(a)])),
      h('div', { class: 'row' }, btn('btn line', t('ics'), () => saveIcs(a)), btn('btn line', t('printR'), () => printAppt(a)))),
      h('div', { class: 'df' }, btn('link', t('manage'), () => { closeDlg('wiz'); openAppts(); }), btn('btn', t('done'), () => closeDlg('wiz'))));
  }
  /** RFC 5545 file: UTC times, escaped text, folded lines, CRLF. */
  function saveIcs(a) {
    const L = DATA.locs[a.loc], s = instant(a.date, a.time, L.tz), z = d => d.toISOString().replace(/[-:]|\.\d{3}/g, ''), esc = x => String(x).replace(/[\\;,]/g, c => '\\' + c).replace(/\n/g, '\\n');
    const fold = l => { const out = []; let cur = '', n = 0; for (const c of l) { const b = new TextEncoder().encode(c).length; if (n + b > 73) { out.push(cur); cur = ' '; n = 1; } cur += c; n += b; } return [...out, cur].join('\r\n'); };
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Aurelia Atelier//Design concept//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT', `UID:${a.ref}@aurelia.example`, `SEQUENCE:${a.seq || 0}`, `DTSTAMP:${z(new Date())}`, `DTSTART:${z(s)}`, `DTEND:${z(new Date(s.getTime() + 45 * 6e4))}`,
      `SUMMARY:${esc(`Aurelia Atelier (${t('demoTag')}): ` + itemList(cleanItems(a.items)))}`, `LOCATION:${esc(T(L.addr))}`, `DESCRIPTION:${esc(`${t('refL')}: ${a.ref}\n${T(docById[a.doc].name)}\n${t('w5h')}`)}`, 'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', `DESCRIPTION:${esc(t('wT'))}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'];
    download(`${a.ref}.ics`, lines.map(fold).join('\r\n') + '\r\n', 'text/calendar;charset=utf-8');
  }
  function download(name, text, type) {
    const url = URL.createObjectURL(new Blob([text], { type })), a = h('a', { href: url, download: name });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  let asking = null;
  function openAppts() { asking = null; renderAppts(); openDlg('appts'); }
  $('#appts').addEventListener('close', () => requestAnimationFrame(() => { if (document.activeElement === document.body && !$('dialog[open]')) $$('.top [data-act=book],.top [data-act=menu]').find(e => e.offsetParent)?.focus(); }));
  function renderAppts() {
    paint($('#appts'), head('appts', t('mineT')), h('div', { class: 'db' }, S.appts.length ? S.appts.map(a => { const off = a.status === 'x'; return h('article', { class: 'apc' + (off ? ' off' : '') }, h('div', { style: 'display:flex;justify-content:space-between;gap:10px;align-items:center' }, h('span', { class: 'ref', style: 'font-size:18px' }, a.ref), h('span', { class: 'st' + (off ? ' x' : '') }, t(off ? 'canc' : 'conf'))),
      h('dl', { class: 'recap' }, dl(apptRows(a))),
      off ? null : asking === a.ref ? h('div', { role: 'alert' }, h('p', { style: 'font-weight:600;margin-bottom:10px' }, t('sure')), h('div', { class: 'row' }, btn('btn sm', t('yes'), () => { a.status = 'x'; asking = null; STORE.set('appts', S.appts); API.trace('DELETE', `/api/v1/appointments/${a.ref}`, 204); renderAppts(); renderPulse(); toast(t('cancM')); }, { 'data-k': 'y' }), btn('btn line sm', t('no'), () => { asking = null; renderAppts(); }, { 'data-k': 'n' })))
        : h('div', { class: 'row' }, btn('btn sm', t('resch'), () => { closeDlg('appts'); openWiz({ step: 3, move: a.ref, items: cleanItems(a.items), loc: a.loc, doc: a.doc }); wizGo(3); }), btn('btn line sm', t('ics'), () => saveIcs(a)), btn('btn line sm', t('printR'), () => printAppt(a)), btn('link', t('cancel'), () => { asking = a.ref; renderAppts(); $('#appts [data-k=y]').focus(); }))); }) : h('p', { class: 'none' }, t('noApt'))),
      h('div', { class: 'df' }, h('span'), btn('btn', t('bookShort'), () => { closeDlg('appts'); resumeWiz(); })));
  }

  /* ───────────── CMDK: command palette ───────────── */
  const SECTIONS = [['finder', 'nFind'], ['treatments', 'nTreat'], ['gallery', 'nRes'], ['specialists', 'nTeam'], ['concierge', 'nFly'], ['estimator', 'nEst'], ['reviews', 'nRev'], ['faq', 'nFaq']];
  const goTo = id => { const e = $('#' + id); e.scrollIntoView(); if (location.hash !== '#' + id) history.pushState(null, '', '#' + id); };
  function openCmdk() {
    const all = [...SECTIONS.map(([id, k]) => [t(k), 'cSec', () => goTo(id)]),
      [t('bookLong'), 'cAc', resumeWiz], [t('mineT'), 'cAc', openAppts], [t('aLang'), 'cAc', () => setLang(fa() ? 'en' : 'fa')], [t('aTheme'), 'cAc', flipTheme], [t('aIns'), 'cAc', openIns], [t('tourBtn'), 'cAc', startTour],
      ...DATA.treatments.map(x => [T(x.name), 'cTr', () => openProto(x.id), x.kw]), ...DATA.team.map(d => [T(d.name), 'cSp', () => openDoc(d.id), T(d.role)]),
      ...DATA.faq.map(f => [T(f[1]), 'cQ', () => { S.fcat = f[0]; S.fopen = DATA.faq.filter(x => x[0] === f[0]).indexOf(f); $('#fcats').sync(); renderFaq(); goTo('faq'); }])];
    let list = all, at = 0;
    const ul = h('ul', { id: 'cl', role: 'listbox', 'aria-label': t('cmdOpen') });
    const run = i => { const f = list[i]; if (f) { closeDlg('cmdk'); f[2](); } };
    const draw = () => {
      ul.replaceChildren(...(list.length ? list.map((x, i) => h('li', { role: 'option', id: 'co' + i, 'aria-selected': i === at, click: () => run(i), pointermove: () => { if (at !== i) { at = i; mark(); } } }, x[0], h('small', null, t(x[1])))) : [h('li', { role: 'option', 'aria-disabled': 'true', 'aria-selected': 'false' }, t('cNo'))]));
      input.setAttribute('aria-activedescendant', list.length ? 'co' + at : '');
    };
    const mark = scroll => { [...ul.children].forEach((e, i) => e.setAttribute('aria-selected', i === at)); input.setAttribute('aria-activedescendant', 'co' + at); if (scroll) ul.children[at]?.scrollIntoView({ block: 'nearest' }); };
    const input = h('input', { type: 'text', id: 'cq', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'cl', 'aria-autocomplete': 'list', 'aria-label': t('cmdP'), placeholder: t('cmdP'), autocomplete: 'off', spellcheck: 'false',
      input: () => { const q = input.value.trim().toLowerCase(); list = all.filter(x => `${x[0]} ${t(x[1])} ${x[3] || ''}`.toLowerCase().includes(q)); at = 0; draw(); },
      keydown: e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (list.length) { at = (at + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length; mark(true); } } else if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); run(at); } } });
    draw();
    paint($('#cmdk'), input, ul, h('div', { class: 'kf', 'aria-hidden': 'true' }, h('span', null, h('kbd', null, '↑↓'), ' ', t('kMove')), h('span', null, h('kbd', null, '↵'), ' ', t('kOpen')), h('span', null, h('kbd', null, 'esc'), ' ', t('kEsc'))));
    openDlg('cmdk'); input.focus();
  }

  /* ───────────── TOUR ───────────── */
  let tour = null;
  function startTour() {
    endTour();
    const spot = h('div', { class: 'spot', 'aria-hidden': 'true' }), tip = h('div', { class: 'tip', role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': 'tipT', tabindex: -1 });
    document.body.append(spot, tip);
    tour = { i: 0, spot, tip, back: document.activeElement };
    showTour();
  }
  const tourTarget = () => $$(DATA.tour[tour.i].at).find(e => e.offsetParent !== null || getComputedStyle(e).position === 'fixed' && e.getClientRects().length);
  function showTour() {
    const s = DATA.tour[tour.i], end = tour.i === DATA.tour.length - 1, el = tourTarget();
    if (el && !el.closest('.mbar,.insp')) el.scrollIntoView({ block: el.offsetHeight > innerHeight * .6 ? 'start' : 'center' });
    paint(tour.tip, h('span', { class: 'sample num' }, `${num(tour.i + 1)} ${t('of')} ${num(DATA.tour.length)}`), h('h3', { id: 'tipT' }, T(s.t)), h('p', null, T(s.d)),
      h('div', { class: 'row' }, btn('link', t('skipT'), endTour, { 'data-k': 'sk' }), h('span', { class: 'row', style: 'flex-wrap:nowrap' }, tour.i > 0 && btn('btn line sm', t('back'), () => { tour.i--; showTour(); }, { 'data-k': 'tb' }), btn('btn sm', t(end ? 'tEnd' : 'tNext'), () => { if (end) endTour(); else { tour.i++; showTour(); } }, { 'data-k': 'tn' }))));
    $('[data-k=tn]', tour.tip).focus({ preventScroll: true });
    placeTour(); clearInterval(tour.t); let n = 0; tour.t = setInterval(() => { placeTour(); if (++n > 14) clearInterval(tour.t); }, 100);
  }
  function placeTour() {
    if (!tour) return;
    const el = tourTarget(); if (!el) return;
    const r = el.getBoundingClientRect(), g = 8, W = document.documentElement.clientWidth, top = Math.max(r.top - g, 6), bot = Math.min(r.bottom + g, innerHeight - 6), th = tour.tip.offsetHeight, tw = tour.tip.offsetWidth;
    tour.spot.style.cssText = `left:${Math.max(r.left - g, 4)}px;top:${top}px;width:${Math.min(r.right + g, W - 4) - Math.max(r.left - g, 4)}px;height:${Math.max(0, bot - top)}px`;
    const y = bot + 14 + th < innerHeight ? bot + 14 : top - 14 - th > 0 ? top - 14 - th : innerHeight - th - 18;
    tour.tip.style.top = y + 'px'; tour.tip.style.left = Math.max(16, Math.min(W - tw - 16, fa() ? r.right - tw : r.left)) + 'px';
  }
  function endTour() { if (!tour) return; clearInterval(tour.t); tour.spot.remove(); tour.tip.remove(); const b = tour.back; tour = null; b?.focus?.({ preventScroll: true }); }

  /* ───────────── System and Security Inspector ───────────── */
  let insTab = 0, logFilter = 'all', simBox, simT;
  const vit = { lcp: 0, cls: 0 };
  try {
    new PerformanceObserver(l => { vit.lcp = l.getEntries().at(-1).startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) vit.cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
  } catch { /* metrics are optional */ }
  function openIns() { renderIns(); openDlg('ins'); }
  $('#ins').addEventListener('close', () => clearInterval(simT));
  function renderIns() {
    clearInterval(simT);
    const names = ['i1', 'i2', 'i3', 'i4'];
    const pick = i => { insTab = (i + 4) % 4; renderIns(); $('#it' + insTab).focus(); };
    paint($('#ins'), head('ins', t('insp')), h('div', { class: 'tabs', role: 'tablist' }, names.map((k, i) => h('button', { type: 'button', role: 'tab', id: 'it' + i, 'data-k': 'it' + i, 'aria-selected': i === insTab, 'aria-controls': 'ip', tabindex: i === insTab ? 0 : -1, click: () => pick(i), keydown: e => { const d = (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0) * (fa() ? -1 : 1); if (d) { e.preventDefault(); pick(insTab + d); } } }, t(k)))),
      h('div', { class: 'db', id: 'ip', role: 'tabpanel', 'aria-labelledby': 'it' + insTab, tabindex: 0 }, [insApi, insArch, insData, insAudit][insTab]()));
    if (insTab === 0) paintLog();
    if (insTab === 2) verifyHook();
  }
  function insApi() {
    simBox = h('div', { 'aria-live': 'polite' });
    const c = (k, code, f) => h('button', { type: 'button', 'data-k': k, click: f }, h('code', null, code), h('b', null, t(k)), t(k + 'd'));
    return [h('p', { class: 'hint' }, t('iIntro')), h('div', { class: 'chaos', style: 'grid-template-columns:repeat(auto-fit,minmax(210px,1fr))' }, c('x1', '409 Conflict', simRace), c('x2', '429 Too Many Requests', simRate), c('x3', '422 Unprocessable Entity', simBad), c('x4', '403 Forbidden', simPhi)), simBox,
      h('div', { class: 'tbar', id: 'lf' }), h('div', { class: 'log', id: 'log', tabindex: 0, role: 'log', 'aria-label': t('i1') })];
  }
  function paintLog() {
    const F = { all: 'all', GET: 'GET', POST: 'POST', err: 'errs' };
    paint($('#lf'), Object.entries(F).map(([v, l]) => btn('', I18N.en[l] ? t(l) : l, () => { logFilter = v; paintLog(); }, { 'aria-pressed': logFilter === v, 'data-k': 'lf' + v })),
      btn('sp', t('exportL'), () => download('aurelia-api-log.json', JSON.stringify(API.log, null, 2), 'application/json'), { 'data-k': 'ex' }), btn('', t('clearL'), () => { API.log = []; paintLog(); }, { 'data-k': 'cl' }));
    const rows = API.log.filter(r => logFilter === 'all' || (logFilter === 'err' ? r.status >= 400 : r.method === logFilter));
    $('#log').replaceChildren(...(rows.length ? rows.map(r => h('details', null, h('summary', null, h('span', { class: 't' }, r.at.toLocaleTimeString('en-GB')), h('span', { class: 'm' }, r.method), h('span', { class: r.status < 400 ? 's2' : 's4' }, r.status), h('span', null, r.path), h('span', { class: 't' }, r.ms + ' ms')),
      h('pre', null, [`X-Request-Id: ${r.id}`, r.key && `Idempotency-Key: ${r.key}`, r.req && `\n> ${JSON.stringify(r.req, null, 2)}`, r.res && `\n< ${JSON.stringify(r.res, null, 2)}`].filter(Boolean).join('\n')))) : [h('p', { style: 'padding:14px' }, t('empty'))]));
  }
  const sim = (title, ...kids) => { clearInterval(simT); paint(simBox, h('div', { class: 'sim' }, h('h3', null, t(title)), kids)); };
  function simRace() {
    const n = API.next(S.loc, 'any', {}), alt = API.next(S.loc, 'any', {}, n.date + n.time), A = h('ul'), Z = h('ul'), foot = h('p', { style: 'margin-top:12px' });
    sim('race', h('div', { class: 'lanes' }, h('div', null, h('b', null, 'patient_a'), A), h('div', null, h('b', null, 'patient_b'), Z)), foot);
    const s = [[A, 'BEGIN'], [Z, 'BEGIN'], [A, `SELECT … FOR UPDATE  (${n.time})`], [Z, 'SELECT … FOR UPDATE  waiting on row lock'], [A, 'INSERT appointment'], [A, 'COMMIT → 201 Created'], [Z, 'lock acquired, slot is taken'], [Z, 'ROLLBACK → 409 Conflict']];
    let i = 0;
    simT = setInterval(() => {
      const [l, x] = s[i++]; l.append(h('li', null, x));
      if (i === 6) API.trace('POST', '/api/v1/appointments/reserve', 201, { req: { start: `${n.date} ${n.time}` }, key: hex(8), ms: 41 });
      if (i === s.length) { clearInterval(simT); API.trace('POST', '/api/v1/appointments/reserve', 409, { req: { start: `${n.date} ${n.time}` }, res: { error: 'slot_taken', next: alt }, key: hex(8), ms: 187 }); foot.textContent = `${t('sugg')} ${longDate(alt.date)}${fa() ? '، ' : ', '}${clock(alt.time)}.`; }
    }, 420);
  }
  function simRate() {
    const box = h('div', { class: 'toks' }), foot = h('p', { style: 'margin-top:12px' });
    sim('bucket', box, foot);
    let i = 0, wait = 5;
    simT = setInterval(() => {
      if (i < 12) {
        const ok = i++ < CONFIG.bucket; box.append(h('i', { class: ok ? '' : 'x' }, ok ? 200 : 429));
        API.trace('GET', '/api/v1/availability', ok ? 200 : 429, { ms: ok ? 22 : 3, res: ok ? { 'X-RateLimit-Remaining': CONFIG.bucket - i } : { error: 'rate_limited', 'Retry-After': 5 } });
        if (i === 12) { clearInterval(simT); foot.textContent = `${t('retry')} ${num(wait)}`; simT = setInterval(() => { wait--; if (wait) foot.textContent = `${t('retry')} ${num(wait)}`; else { clearInterval(simT); foot.textContent = t('refilled'); API.trace('GET', '/api/v1/availability', 200, { ms: 24 }); } }, 1000); }
      }
    }, 110);
  }
  function simBad() {
    const body = { name: 'X', email: 'not-an-email', phone: '12', consent: false }, errors = API.validate(body);
    API.trace('POST', '/api/v1/appointments/reserve', 422, { req: body, res: { errors }, key: hex(8), ms: 6 });
    sim('schemaH', h('dl', { class: 'recap' }, Object.entries(errors).map(([k, e]) => h('div', null, h('dt', { class: 'ltr', style: 'font-family:var(--mono);font-size:13.5px' }, `${k}: ${JSON.stringify(body[k])}`), h('dd', { style: 'color:var(--bad);font-weight:500' }, t(e))))));
  }
  function simPhi() {
    const row = { at: new Date().toISOString(), actor: 'usr_reception_04', role: 'front_desk', action: 'read', resource: 'patients/pt_demo/clinical_notes', decision: 'deny', rule: 'phi.clinical requires role=clinician' };
    API.trace('GET', '/api/v1/patients/pt_demo/clinical_notes', 403, { res: { error: 'forbidden', audit_id: 'aud_' + hex(4) }, ms: 9 });
    sim('phiH', h('pre', { style: 'font:400 13px/1.7 var(--mono);white-space:pre-wrap;overflow-wrap:anywhere;direction:ltr;text-align:left' }, JSON.stringify(row, null, 2)));
  }
  const CODE = [
    ['ac1', `// Two requests can both pass this check
const taken = await db.query(
  \`SELECT 1 FROM appointments
   WHERE specialist_id = $1 AND starts_at = $2\`,
  [specialistId, startsAt]);

if (taken.rowCount === 0) {
  // ...and both arrive here
  await db.query(
    \`INSERT INTO appointments
       (specialist_id, starts_at, patient_id)
     VALUES ($1, $2, $3)\`,
    [specialistId, startsAt, patientId]);
}`, `-- The database refuses overlap, whatever the code does
CREATE EXTENSION IF NOT EXISTS btree_gist;
ALTER TABLE appointments
  ADD CONSTRAINT no_overlap
  EXCLUDE USING gist (
    specialist_id WITH =,
    during WITH &&
  ) WHERE (status IN ('held', 'confirmed'));

BEGIN;
SELECT id FROM slots
 WHERE id = $1 AND status = 'open'
   FOR UPDATE;            -- others wait here
-- no row returned: ROLLBACK and answer 409
UPDATE slots SET status = 'booked' WHERE id = $1;
INSERT INTO appointments
  (slot_id, specialist_id, patient_id, during, status)
SELECT id, specialist_id, $2, during, 'confirmed'
  FROM slots WHERE id = $1;
COMMIT;`],
    ['ac2', `app.post('/appointments/reserve', async (req, res) => {
  // A retry or a double tap runs this twice
  const appt = await createAppointment(req.body);
  await sendConfirmation(appt);
  res.status(201).json(appt);
});`, `app.post('/appointments/reserve', async (req, res) => {
  const key = req.get('Idempotency-Key');
  if (!key) return res.status(400).json({ error: 'key_required' });
  const hash = sha256(stableStringify(req.body));

  // Only one request can insert the key
  const claim = await db.query(
    \`INSERT INTO idempotency_keys (key, body_hash)
     VALUES ($1, $2) ON CONFLICT (key) DO NOTHING
     RETURNING key\`, [key, hash]);

  if (claim.rowCount === 0) {
    const prev = await loadKey(key);
    if (prev.body_hash !== hash)
      return res.status(422).json({ error: 'key_reused' });
    if (!prev.response)
      return res.status(409).json({ error: 'in_progress' });
    return res.status(200).json(prev.response);
  }

  try {
    // Appointment, stored response, and email job commit together
    const appt = await db.tx(async tx => {
      const a = await createAppointment(tx, req.body);
      await saveResponse(tx, key, a);
      await enqueue(tx, 'confirmation', a.id);
      return a;
    });
    res.status(201).json(appt);
  } catch (err) {
    await releaseKey(key);   // let the client retry
    throw err;
  }
});`],
    ['ac3', `app.post('/intake', async (req, res) => {
  // Name, phone, and symptoms now live in the logs
  logger.info('intake received', req.body);
  await db.insert('intakes', req.body);
  res.sendStatus(201);
});`, `const PHI = new Set(['name', 'email', 'phone', 'notes']);
const redact = body => Object.fromEntries(
  Object.entries(body).map(([k, v]) =>
    [k, PHI.has(k) ? '[redacted]' : v]));

function seal(text, dataKey) {           // AES-256-GCM
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', dataKey, iv);
  const body = Buffer.concat([c.update(text, 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]);
}

app.post('/intake', async (req, res) => {
  const input = IntakeSchema.parse(req.body);
  logger.info('intake received', redact(input));
  await db.tx(async tx => {
    const id = await tx.insert('intakes',
      { payload: seal(JSON.stringify(input), await dataKey()) });
    await tx.insert('audit_logs',        // append-only table
      { actor: req.user.id, action: 'create', resource: id });
  });
  res.sendStatus(201);
});`]];
  function codeBox(kind, src) {
    const pre = h('pre', { tabindex: 0 }, src.split('\n').map(l => { const m = l.match(/^(.*?)((?:\/\/|-- ).*)?$/); return [m[1].split(/\b(SELECT|INSERT|INTO|UPDATE|WHERE|FROM|VALUES|BEGIN|COMMIT|FOR UPDATE|EXCLUDE USING|CONSTRAINT|ALTER TABLE|CREATE EXTENSION|const|await|async|return|if|function|new|try|catch|throw)\b/).map((x, i) => i % 2 ? h('span', { class: 'k' }, x) : x), m[2] ? h('span', { class: 'c' }, m[2]) : '', '\n']; }));
    const b = btn('', t('copy'), async () => {
      try { await navigator.clipboard.writeText(src); } catch { const ta = h('textarea', { value: src, style: 'position:fixed;opacity:0' }); $('#ins').append(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
      b.textContent = t('copied'); setTimeout(() => { b.textContent = t('copy'); }, 1600);
    });
    return h('div', { class: 'code ' + (kind === 'naive' ? 'no' : 'yes') }, h('div', null, t(kind), b), pre);
  }
  const insArch = () => CODE.map(([k, a, b]) => h('section', { style: 'margin:0' }, h('h3', null, t(k)), h('p', { class: 'hint', style: 'margin:0;max-width:75ch' }, t(k + 'd')), h('div', { class: 'pair' }, codeBox('naive', a), codeBox('prod', b))));

  const HOOK_SECRET = 'whsec_demo_only';
  const hookBody = JSON.stringify({ id: 'evt_7Qm2', type: 'appointment.confirmed', created: '2026-12-23T18:30:00Z', data: { ref: 'AA-2026-4821', location: 'bh', specialist: 'marchetti', start: '2026-12-29T18:30:00Z', plan_total_usd: 11280, patient: 'pt_demo' } }, null, 2);
  async function hmac(text) {
    const e = new TextEncoder(), k = await crypto.subtle.importKey('raw', e.encode(HOOK_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    return Array.from(new Uint8Array(await crypto.subtle.sign('HMAC', k, e.encode(text))), b => b.toString(16).padStart(2, '0')).join('');
  }
  async function verifyHook() {
    const v = $('#vd');
    if (!crypto.subtle) { v.textContent = t('noSub'); return; }
    const sig = await hmac(hookBody), now = await hmac($('#hk').value), ok = sig === now;
    if (!v.isConnected) return;
    $('#sg').textContent = `X-Aurelia-Signature: sha256=${sig}\ncomputed:            sha256=${now}`;
    v.className = 'vd ' + (ok ? 'y' : 'n'); v.textContent = t(ok ? 'sigY' : 'sigN');
  }
  let insBody = hookBody;
  function insData() {
    const ta = h('textarea', { id: 'hk', spellcheck: 'false', 'aria-label': t('payload'), value: insBody, input: e => { insBody = e.target.value; } });
    return [h('h3', null, t('dH')), h('div', { class: 'ents' }, Object.entries(DATA.schema).map(([n, f]) => h('div', null, h('b', null, n), f.split('|').map(x => { const [a, ...r] = x.split(' '); return h('span', { style: 'display:block' }, a + ' ', h('i', null, r.join(' '))); })))),
      h('div', { class: 'hook' }, h('h3', null, t('wbH')), h('p', { class: 'hint' }, t('wbD')), ta, h('pre', { class: 'sig', id: 'sg', style: 'white-space:pre-wrap' }), h('p', { id: 'vd', role: 'status', class: 'vd', style: 'min-height:26px;margin-bottom:12px' }),
        h('div', { class: 'row' }, btn('btn sm', t('verify'), verifyHook), btn('btn line sm', t('tamper'), () => { ta.value = insBody = hookBody.replace('11280', '112'); verifyHook(); }), btn('btn line sm', t('resetB'), () => { ta.value = insBody = hookBody; verifyHook(); })))];
  }
  function contrast() {
    const px = c => { const m = c.match(/[\d.]+/g).map(Number); return m.slice(0, 3); }, lum = c => { const [r, g, b] = px(c).map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
    const pair = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }, css = (s, p) => getComputedStyle($(s))[p], bg = css('body', 'backgroundColor');
    return Math.min(pair(css('body', 'color'), bg), pair(css('#treatments .lead', 'color'), bg), pair(css('.doc .role', 'color'), bg), pair(css('#gallery .lead', 'color'), css('#gallery', 'backgroundColor')), pair(css('#heroBook', 'color'), css('#heroBook', 'backgroundColor')), pair(css('.plan>p', 'color'), css('.plan', 'backgroundColor')));
  }
  /* Accessible names, following the order browsers use: labelledby, aria-label, native label, content, title, placeholder. */
  const CONTROLS = 'button,a[href],input:not([type=hidden]),select,textarea,summary,' + ['button', 'link', 'slider', 'checkbox', 'radio', 'switch', 'tab', 'combobox', 'textbox'].map(r => `[role=${r}]`).join();
  const exposed = e => e.checkVisibility({ visibilityProperty: true }) && !e.closest('[aria-hidden=true],[inert]');
  function textOf(node, skip) {
    return [...node.childNodes].map(n => {
      if (n.nodeType === 3) return n.data;
      if (n.nodeType !== 1 || n === skip || n.matches('[aria-hidden=true],[hidden],script,style')) return '';
      return n.getAttribute('aria-label') || (n.matches('img') ? n.alt : n.matches('input,select,textarea') ? '' : textOf(n, skip));
    }).join(' ').trim();
  }
  function accName(e) {
    const refs = (e.getAttribute('aria-labelledby') || '').split(/\s+/).map(id => id && document.getElementById(id)).filter(Boolean);
    const field = e.matches('input,select,textarea');
    return refs.map(r => r.getAttribute('aria-label') || textOf(r)).join(' ').trim() || (e.getAttribute('aria-label') || '').trim() || [...e.labels || []].map(l => textOf(l, e)).join(' ').trim()
      || (field ? e.matches('[type=submit],[type=button],[type=reset]') ? e.value.trim() : e.matches('[type=image]') ? e.alt.trim() : '' : e.matches('[role=slider],[role=combobox],[role=textbox]') ? '' : textOf(e))
      || (e.title || '').trim() || (e.placeholder || '').trim();
  }
  function audit() {
    const src = [...document.scripts].filter(s => !s.type).map(s => s.textContent).join(''), sinks = ['inner' + 'HTML', 'outer' + 'HTML', 'insertAdjacent' + 'HTML', 'document.' + 'write'].filter(x => src.includes(x));
    let ld = null; try { ld = JSON.parse($('script[type="application/ld+json"]').textContent); } catch { /* reported below */ }
    const csp = $('meta[http-equiv="Content-Security-Policy"]')?.content || '', imgs = $$('img'), broken = imgs.filter(i => i.complete && !i.naturalWidth && i.currentSrc), c = contrast();
    const handlers = $$('*').filter(e => [...e.attributes].some(a => a.name.startsWith('on'))).length;
    const controls = $$(CONTROLS).filter(exposed), nameless = controls.filter(e => !accName(e)).map(e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : ''));
    const sep = fa() ? '، ' : ', ', ext = [...document.scripts].filter(s => s.src).length, motion = [...document.styleSheets].some(s => [...s.cssRules].some(r => r.conditionText?.includes('prefers-reduced-motion')));
    return [[!sinks.length, 'q1', `${num(sinks.length)} ${t('aSinks')}`], [!handlers, 'q2', `${num(handlers)} ${t('aOn')}`], [csp.includes("connect-src 'none'"), 'q3', "connect-src 'none'"], [ld?.['@context'] === 'https://schema.org', 'q4', [].concat(ld?.['@type'] || []).join(', ')],
      [!!($('meta[property="og:title"]') && $('meta[name=viewport]') && $('link[rel=icon]')?.href.startsWith('data:')), 'q5', 'og:title, viewport, data: icon'], [!broken.length, 'q6', [[imgs.filter(i => i.naturalWidth).length, 'aImg'], [imgs.filter(i => !i.complete).length, 'aWait'], [broken.length, 'aBroken']].map(([n, k]) => `${num(n)} ${t(k)}`).join(sep)], [(document.documentElement.dir === 'rtl') === (document.documentElement.lang === 'fa'), 'q7', `lang=${document.documentElement.lang} dir=${document.documentElement.dir}`],
      [c >= 4.5, 'q8', `${t('aLow')} ${num(+c.toFixed(2))}:${num(1)}`], [motion, 'q9', `prefers-reduced-motion: ${matchMedia('(prefers-reduced-motion:reduce)').matches ? 'reduce' : 'no-preference'}`], [!nameless.length, 'q10', `${num(controls.length)} ${t('aCtl')}${sep}${num(nameless.length)} ${t('aNo')}${nameless.length ? ': ' + nameless.join(', ') : ''}`], [!ext, 'q11', `${num(ext)} ${t('aExt')}`]];
  }
  function insAudit() {
    const cell = (v, k) => h('div', null, h('b', { class: 'num', dir: document.documentElement.dir }, v), t(k));
    return [h('p', { class: 'hint' }, t('auI')), h('div', { class: 'vit' }, cell(vit.lcp ? `${num(+(vit.lcp / 1000).toFixed(2))} ${t('sec')}` : '–', 'vLcp'), cell(num(+vit.cls.toFixed(3)), 'vCls'), cell(num($$('*').length), 'vDom'), cell(`${num(+(STORE.size() / 1024).toFixed(1))} ${t('kb')}`, 'vSto')),
      h('ul', { class: 'ck' }, audit().map(([ok, k, d]) => h('li', { class: ok ? '' : 'bad' }, icon(ok ? 'M3 10.500 8 15.500 17 5' : X), h('div', null, h('b', null, t(k), h('span', { class: 'sr' }, ` ${t(ok ? 'pass' : 'failS')}`)), h('code', { dir: 'auto' }, d))))),
      h('p', { class: 'note', style: 'margin-top:22px' }, t('privN')), btn('btn line sm', t('wipe'), () => { STORE.wipe(); S.appts = []; renderPulse(); renderEst(); renderIns(); toast(t('wiped')); }, { 'data-k': 'wp' })];
  }

  /* ───────────── INIT ───────────── */
  function renderAll() {
    renderStatic(); renderPulse(); renderFinder();
    pills($('#cats'), DATA.cats, () => S.cat, v => { S.cat = v; renderCards(); API.trace('GET', `/api/v1/treatments?category=${v}`, 200, { res: { count: shown().length } }); });
    renderCards(); renderTray();
    pills($('#gcats'), DATA.gcats, () => S.gcat, v => { S.gcat = v; renderGallery(); });
    renderGallery(); renderStudio();
    pills($('#dcats'), DATA.cats, () => S.dcat, v => { S.dcat = v; renderTeam(); });
    pills($('#dlocs'), { all: COPY.both, bh: DATA.locs.bh.name, zh: DATA.locs.zh.name }, () => S.dloc, v => { S.dloc = v; renderTeam(); });
    renderTeam(); renderFly(); renderEst(); renderStories();
    pills($('#fcats'), DATA.fcats, () => S.fcat, v => { S.fcat = v; S.fopen = 0; renderFaq(); });
    renderFaq(); renderFoot();
  }
  function setLang(l) {
    if (l === S.lang) return;
    const note = B.autoNote && B.form.notes === B.autoNote();
    S.lang = l; STORE.set('lang', l);
    if (note) B.form.notes = B.autoNote();
    const u = new URL(location.href); if (u.searchParams.has('lang')) { u.searchParams.delete('lang'); history.replaceState(null, '', u); }
    const y = [...$$('main>section')].find(s => s.getBoundingClientRect().bottom > 120), off = y?.getBoundingClientRect().top;
    const at = baPos, mail = $('#nl').value;
    renderAll();
    setBa(at); $('#nl').value = mail;
    // Whatever is open on top changes language too, on the same step and with the same choices.
    const redraw = { wiz: () => { renderWiz(); if (B.step === 4 && B.tried) ['name', 'email', 'phone', 'consent'].forEach(wiz4.check); }, appts: renderAppts, ins: renderIns, cmp: openCmp, menu: openMenu, proto: () => openProto(shownId.proto), doc: () => openDoc(shownId.doc) };
    for (const [id, f] of Object.entries(redraw)) if ($('#' + id).open) f();
    if (tour) showTour();
    if (y && scrollY > 40) scrollTo({ top: scrollY + y.getBoundingClientRect().top - off, behavior: 'instant' });
  }
  function setLoc(id) { S.loc = id; STORE.set('loc', id); $('#loc').value = id; renderPulse(); renderPlan(); renderFoot(); toast(`${T(DATA.locs[id].name)}`); API.trace('GET', `/api/v1/availability?location=${id}`, 200, { res: { next: API.next(id, 'any', {}) } }); }
  function flipTheme() { S.theme = S.theme === 'dark' ? 'light' : 'dark'; STORE.set('theme', S.theme); renderStatic(); }

  const studioNote = (s, shade) => () => `${t('sNote')}: ${[[t('r1'), shade], [t('r2'), pct(s.align)], [t('r3'), pct(s.width)], [t('r4'), pct(s.length)]].map(x => x.join(' ')).join(fa() ? '، ' : ', ')}`;
  const ACTS = {
    en: () => setLang('en'), fa: () => setLang('fa'), theme: flipTheme, cmdk: openCmdk, menu: openMenu, mine: openAppts, insp: openIns, tour: startTour, book: resumeWiz,
    booknext: () => { const n = API.next(S.loc, 'any', {}); openWiz({ slot: n }); },
    studiobook: () => openWiz({ items: { veneers: 8 }, note: studioNote({ ...S.studio }, shadeName()) }),
    inquire: () => openWiz({ note: () => t('cNote') }),
  };
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-act]'); if (a) ACTS[a.dataset.act]();
    if (e.target.matches('dialog')) { const r = e.target.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.target.close(); }
  });
  document.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if ($('#cmdk').open) closeDlg('cmdk'); else { endTour(); openCmdk(); } }
    if (e.key === 'Escape' && tour) endTour();
  });
  $('#loc').addEventListener('change', e => setLoc(e.target.value));
  $('#sort').addEventListener('change', e => { S.sort = e.target.value; renderCards(); });
  let qT;
  $('#q').addEventListener('input', e => { S.q = e.target.value; renderCards(); clearTimeout(qT); qT = setTimeout(() => S.q && API.trace('GET', `/api/v1/treatments?q=${encodeURIComponent(S.q)}`, 200, { res: { count: shown().length } }), 400); });
  $('#fq').addEventListener('submit', e => e.preventDefault());

  const ba = $('#ba');
  const dragTo = e => { const r = ba.getBoundingClientRect(); setBa((e.clientX - r.left) / r.width * 100); };
  ba.addEventListener('pointerdown', e => { if (e.button) return; ba.setPointerCapture(e.pointerId); dragTo(e); $('.knob', ba).focus({ preventScroll: true }); });
  ba.addEventListener('pointermove', e => { if (ba.hasPointerCapture(e.pointerId)) dragTo(e); });

  const hero = $('#heroImg'), heroFail = () => { const a = art('arch', t('heroAlt')); a.dataset.talt = 'heroAlt'; hero.replaceWith(a); };
  hero.addEventListener('error', heroFail, { once: true });
  if (hero.complete && !hero.naturalWidth && hero.currentSrc) heroFail();

  renderAll();
  // Mood photo with no information of its own, so its alt stays empty.
  paint($('#flyImg'), pic('1599554241958-0c5f1a01aa39', '', 900, 1100, '(max-width:980px) 100vw, 50vw'));
  addEventListener('resize', () => { $$('.pills,.seg').forEach(slideTo); placeTour(); });
  document.fonts?.ready.then(() => $$('.pills,.seg').forEach(slideTo));
  setInterval(renderPulse, 60000);

  const bar = () => { $('#top').classList.toggle('on', scrollY > 12); $('#insp').classList.toggle('min', scrollY > 80); };
  addEventListener('scroll', bar, { passive: true }); bar();
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches) {
    document.documentElement.classList.add('js');
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    $$('.rv').forEach(e => io.observe(e));
    if (matchMedia('(pointer:fine)').matches) $$('.mag').forEach(b => {
      b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .14}px,${(e.clientY - r.top - r.height / 2) * .22}px)`; });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  }
  if (location.hash.length > 1) requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' }));
  const spy = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !tour) { const id = e.target.id; if (location.hash.slice(1) !== id && !(id === 'home' && !location.hash)) history.replaceState(null, '', id === 'home' ? location.pathname + location.search : '#' + id); } }), { rootMargin: '-45% 0px -54% 0px' });
  setTimeout(() => $$('main>section').forEach(s => spy.observe(s)), 800);
  API.trace('GET', `/api/v1/availability?location=${S.loc}`, 200, { res: { next: API.next(S.loc, 'any', {}) } });

/* ───────────── DIALOG CONTROL ───────────── */
const dlg = n => $('#d-' + n);
const back = [];
function open_(name, arg = true) {
  const d = dlg(name); UI.dlg[name] = arg;
  if (!d.open) { back.push([name, document.activeElement]); }
  paintDlg(name); if (!d.open) d.showModal();
  (d.querySelector('[data-focus]') || $('#pq', d) || $('#bulk', d) || $('#dnote', d) || $('#tname', d) || d.querySelector('.x') || d.querySelector('button'))?.focus();
  if (name === 'tour') placeTour();
}
function paintDlg(name) {
  const d = dlg(name), sc = d.querySelector('.scroll')?.scrollTop || 0, id = d.contains(document.activeElement) && document.activeElement.id, a = document.activeElement, pos = id && a.selectionStart;
  const bare = name === 'palette' || name === 'tour', title = name === 'cart' && UI.result ? L('Order placed', 'سفارش ثبت شد') : L(TITLES[name]);
  d.setAttribute('aria-label', title);
  paint(d, bare ? BODY[name]() : h`<header class="dh"><h2>${title}</h2><button type="button" class="btn icon x" data-a="close" aria-label="${L('Close', 'بستن')}">${ic('x')}</button></header>${BODY[name]()}`);
  const s = d.querySelector('.scroll'); if (s) s.scrollTop = sc;
  if (id) { const e = document.getElementById(id); e?.focus({ preventScroll: true }); if (e && typeof pos === 'number') try { e.setSelectionRange(pos, pos); } catch { /* not a text field */ } }
}
const close_ = name => dlg(name).close();
const isOpen = n => dlg(n).open;
const refreshDialogs = () => Object.keys(BODY).forEach(n => { if (isOpen(n)) paintDlg(n); });
function onClosed(name) {
  if (name === 'cart') { UI.result = null; UI.replays = 0; UI.promoErr = false; UI.code = ''; } if (name === 'palette') UI.pq = ''; if (name === 'tour') UI.tour = -1; if (name === 'decide') { UI.dnote = ''; UI.dErr = false; }
  if (dlg(name).open) return; dlg(name).replaceChildren(); // no stale text or duplicate ids stay behind
  delete UI.dlg[name]; const i = back.findLastIndex(b => b[0] === name); if (i < 0) return; const [, el] = back.splice(i, 1)[0]; const t = el?.isConnected ? el : el?.id && document.getElementById(el.id); if (document.activeElement === document.body) t?.focus?.({ preventScroll: true });
}
let toastT;
function toast(text, undo) {
  const b = $('#toast'); UI.undo = undo; paint(b, h`<span>${text}</span>${undo ? btn('undo', L('Undo', 'بازگردانی'), { c: 'sm' }) : ''}`);
  try { if (b.matches(':popover-open')) b.hidePopover(); b.showPopover(); } catch { b.classList.add('on'); }
  $('#live').textContent = text; clearTimeout(toastT); toastT = setTimeout(() => { try { b.hidePopover(); } catch { b.classList.remove('on'); } }, 5200);
}

/* ───────────── STATE CHANGES ───────────── */
let evalT;
/** Logs one pricing call after typing pauses, the way a debounced client would. */
function evaluate() { clearTimeout(evalT); evalT = setTimeout(() => { const l = linesOf(); Server.trace('POST', '/api/v1/b2b/pricing/evaluate', 200, { req: { session: S.role, incoterm: S.draft.inc, lines: l.map(x => ({ sku: x.sku, qty: x.qty })) }, res: { currency: 'USD', unit: 'cent', lines: l.map(x => ({ sku: x.sku, tier: 'T' + (x.tier + 1), unit_price: x.unit, source: x.tag || 'price_book' })), total: totals(l, S.draft, usd).total } }); }, 500); }
function setQty(sku, q, settled = true, fill = true) {
  const v = SKU[sku]; if (q > 0) S.cart[sku] = Math.min(q, 9999999); else delete S.cart[sku];
  if (S.race?.sku === sku) S.race.hot = false;
  if (fill) { const e = document.getElementById('q-' + sku); if (e) e.value = q > 0 ? (fa() ? toFa : String)(S.cart[sku]) : ''; }
  if ($('#grid')) { if (!document.getElementById('r-' + sku) && q > 0) paintGrid(); v.p.v.forEach(x => updateRow(x, x !== v || settled)); }
  paintTotals(); if (isOpen('cart')) paintDlg('cart'); save(); evaluate();
}
function setCart(cart) { S.cart = { ...cart }; paintGrid(); paintTotals(); if (isOpen('cart')) paintDlg('cart'); save(); evaluate(); }
function setRole(r) { if (r === S.role) return; S.role = r; audit('role.switch', { role: r }); Server.trace('GET', '/api/v1/b2b/catalog?price_book=' + r, 200, { req: { session: r }, res: { skus: SKUS.length, price_book: r } }); for (const k in lastTier) delete lastTier[k]; repaint(); }
function setLang(l) {
  if (l === S.lang) return; const y = scrollY, id = document.activeElement?.id, on = document.activeElement?.dataset?.a === 'lang'; S.lang = l; UI.code = ''; repaint(); save(); scrollTo(0, y);
  if (on) $(`[data-a=lang][data-v=${l}]`)?.focus(); else if (id) document.getElementById(id)?.focus({ preventScroll: true });
}
function setCur(c) { S.cur[S.lang] = c; repaint(); save(); }
function setTheme() { S.theme = S.theme === 'dark' ? 'light' : 'dark'; const f = document.activeElement?.id; paintShell(); paintTotals(); if (f) document.getElementById(f)?.focus(); save(); }
function repaint() { const f = document.activeElement?.id; paintShell(); paintView(); refreshDialogs(); if (isOpen('tour')) placeTour(); if (f && document.activeElement?.id !== f) document.getElementById(f)?.focus({ preventScroll: true }); paintChip(); save(); }
function jump(sku) {
  const p = SKU[sku].p; S.f = { q: '', cat: -1, stock: 'all', ordered: false, sort: S.f.sort }; if (!S.open.includes(p.id)) S.open.push(p.id);
  const go = () => { const e = document.getElementById('q-' + sku); e?.scrollIntoView({ block: 'center' }); e?.focus({ preventScroll: true }); const tr = e?.closest('tr'); tr?.classList.add('ping'); setTimeout(() => tr?.classList.remove('ping'), 1400); };
  if (view() === 'matrix') { paintView(); go(); } else { UI.after = go; location.hash = 'matrix'; }
}
const waitLeft = () => Math.max(0, Math.ceil((UI.wait - Date.now()) / 1000));
const waitMsg = () => L(`429: too many requests. Try again in ${waitLeft()} s.`, `۴۲۹: درخواست بیش از حد. ${toFa(waitLeft())} ثانیه دیگر دوباره امتحان کنید.`);
let waitT;
function lockFor(s) {
  UI.wait = Date.now() + s * 1000; clearInterval(waitT); refreshDialogs();
  waitT = setInterval(() => { if (waitLeft()) $$('[data-t=wait]').forEach(e => { e.textContent = waitMsg(); }); else { clearInterval(waitT); refreshDialogs(); } }, 250);
}
function onTrace() {
  $$('[data-t=trace]').forEach(e => { e.textContent = num(Server.log.length); });
  if (isOpen('insp') && UI.tab === 'api') { const o = $('#ipanel details[open]'); UI.openReq = o?.id; paintDlg('insp'); }
}

/* ───────────── SUBMIT ───────────── */
function submit(req = request(), key = idemKey(req), again = false) {
  UI.busy = true; if (isOpen('cart') && !again) paintDlg('cart');
  setTimeout(() => {
    const res = Server.orders(req, key); UI.busy = false;
    if (res.status === 200) { UI.replays = (UI.replays || 0) + 1; toast(L(`200 OK (Idempotent Replay): still ${res.body.id}`, `۲۰۰ پاسخ تکراری: همان سفارش ${res.body.id}`)); }
    else if (res.status === 201) {
      UI.result = { res, req, key }; UI.replays = 0; S.cart = {}; S.draft = { ...freshDraft(), inc: S.draft.inc, hub: S.draft.hub, split: S.draft.split, terms: S.draft.terms };
      if (S.race) S.race.hot = false; for (const k in S.quotes) if (req.lines.some(l => k === req.session + ':' + l.sku)) delete S.quotes[k];
      paintShell(); paintView(); $('#live').textContent = L(`Order ${res.body.id} saved.`, `سفارش ${res.body.id} ثبت شد.`);
    } else failed(res);
    if (isOpen('cart')) { paintDlg('cart'); if (res.status === 201) dlg('cart').querySelector('.done .btn')?.focus(); } flush();
  }, 320);
}
function failed(res) {
  const e = res.body;
  if (res.status === 429) { lockFor(e.retry_after); toast(waitMsg()); }
  else if (res.status === 409) { S.race = { ...(S.race || { sku: e.errors[0].sku, take: [0, 0, 0] }), hot: true }; if (isOpen('cart')) close_('cart'); if (isOpen('insp')) close_('insp'); jump(S.race.sku); toast(L('409: stock changed while you were ordering. Fix the marked row.', '۴۰۹: موجودی هنگام سفارش تغییر کرد. ردیف مشخص‌شده را اصلاح کنید.')); }
  else if (res.status === 422) toast(L('422: some quantities break the carton rule.', '۴۲۲: بعضی تعدادها با قاعدهٔ کارتن جور نیست.'));
  else if (e.error === 'credit_limit_exceeded') toast(L('403: credit limit exceeded. Pay by wire or reduce the draft.', '۴۰۳: سقف اعتبار رد شد. با حواله پرداخت کنید یا سفارش را کم کنید.'));
  else toast(L('403: the server refused this request.', '۴۰۳: سرور این درخواست را نپذیرفت.'));
}
function drill(c) {
  UI.drill ||= {}; const v = SKU['MRD-1042'], one = (role, qty, unit = lineOf(v.sku, { [v.sku]: qty }, role).unit) => ({ session: role, draft: uid(), lines: [{ sku: v.sku, qty, unit_price: unit, stock_seen: stockAll(v) }], incoterm: 'EXW', hub: 0, split: true, terms: 'wire', promo: '', reference: '', note: '' });
  const send = r => Server.orders(r, idemKey(r), true), show = r => { UI.drill[c] = `HTTP ${r.status}\n${JSON.stringify(r.body, null, 2)}`; };
  if (c === 409) {
    if (S.role === 'guest') { S.role = 'gold'; audit('role.switch', { role: 'gold' }); }
    S.race = null; const have = stockAll(v), want = Math.min(Math.max(snap(v, S.cart[v.sku] || 0), 24), Math.floor(have / 6) * 6);
    if (want < 12) { toast(L('MRD-1042 is sold out in this demo. Reset the demo data to run this drill.', 'موجودی MRD-1042 در این نمونه تمام شده. برای این آزمون داده را بازنشانی کنید.')); return; }
    S.cart[v.sku] = want; const req = one(S.role, want), left = Math.floor(want / 12) * 6;
    let rest = left; const take = [0, 1, 2].map(i => { const a = atp(v, i), keep = Math.min(a, rest); rest -= keep; return a - keep; });
    S.race = { sku: v.sku, take, hot: false }; const r = send(req); show(r); failed(r); repaint(); jump(v.sku); return;
  }
  if (c === 422) show(send(one(S.role === 'guest' ? 'gold' : S.role, 7)));
  if (c === 429) { let r, i = 0; do r = send(one(S.role === 'guest' ? 'gold' : S.role, 6)); while (r.status !== 429 && ++i < 8); show(r); if (r.status === 429) lockFor(r.body.retry_after); }
  if (c === 403) { show(send(one('guest', 6, priceFor(v, 6, 6, 'vip', {}).unit))); if (view() === 'credit') paintView(); }
  paintDlg('insp');
}

/* ───────────── TOUR ───────────── */
function startTour() {
  S.chip = false; paintChip(); UI.tour = 0; if (view() !== 'matrix') { UI.after = () => startTour(); location.hash = 'matrix'; return; }
  S.f = { q: '', cat: -1, stock: 'all', ordered: false, sort: 'cat' }; paintView(); open_('tour'); $('#tour-n').focus(); save();
}
const endTour = () => { if (isOpen('tour')) close_('tour'); };
function placeTour() {
  const s = STEPS[UI.tour], el = typeof s.at === 'function' ? s.at() : $(s.at); if (!el) return;
  el.scrollIntoView({ block: 'center', inline: 'nearest' });
  requestAnimationFrame(() => {
    const r = el.getBoundingClientRect(), sp = $('.spot'), c = $('.tcard'); if (!sp) return; const p = 6;
    Object.assign(sp.style, { left: r.left - p + 'px', top: r.top - p + 'px', width: r.width + 2 * p + 'px', height: r.height + 2 * p + 'px' });
    const w = c.offsetWidth, hh = c.offsetHeight, below = r.bottom + 18 + hh < innerHeight; c.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2)) + 'px'; c.style.top = Math.max(12, below ? r.bottom + 18 : r.top - hh - 18 > 0 ? r.top - hh - 18 : innerHeight - hh - 12) + 'px';
  });
}
function paintChip() { const c = $('#chip'); c.hidden = !S.chip; paint(c, h`<button type="button" class="link" data-a="tour">${ic('play')}${L('New here? Take the four-step tour', 'اولین بار است؟ تور چهارمرحله‌ای را ببینید')}</button><button type="button" class="btn icon" data-a="chip" aria-label="${L('Dismiss tour offer', 'بستن پیشنهاد تور')}">${ic('x')}</button>`); }

/* ───────────── ACTIONS: every data-a on the page has an entry here ───────────── */
const orderCsv = (lines, name) => download(name, csv([[L('SKU', 'کد'), L('Product', 'کالا'), L('EAN', 'بارکد'), L('Quantity', 'تعداد'), L('List price', 'قیمت پایه'), L('Unit price', 'قیمت واحد'), L('Line total', 'جمع ردیف'), L('Currency', 'واحد پول')], ...lines.map(l => [l.sku, productName(SKU[l.sku]), SKU[l.sku].ean, l.qty, plain(conv(l.list)), plain(conv(l.unit)), plain(conv(l.unit) * l.qty), cur()])]));
const skuOf = b => b.closest('[data-sku]').dataset.sku;
const saveTpl = (n, cart) => { S.tpl.unshift({ id: uid(), n, at: Date.now(), cart: { ...cart } }); audit('template.save', { lines: Object.keys(cart).length }); };
const A = {
  banner() { S.banner = false; $('#banner').hidden = true; save(); $('.brand').focus({ preventScroll: true }); }, chip() { S.chip = false; paintChip(); save(); },
  theme: () => setTheme(), lang: b => setLang(b.dataset.v), cart: () => open_('cart'), insp: () => open_('insp'), palette() { sel = 0; open_('palette'); }, tour: () => startTour(),
  close: b => b.closest('dialog').close(), undo() { UI.undo?.(); UI.undo = null; try { $('#toast').hidePopover(); } catch { /* already hidden */ } },
  role(b) { setRole(b.dataset.v); }, terms(b) { S.draft.terms = b.dataset.v; paintTotals(); refreshDialogs(); save(); },
  cat(b) { S.f.cat = +b.dataset.v; $$('[data-a=cat]').forEach(x => x.setAttribute('aria-pressed', x === b)); paintGrid(); save(); },
  clear() { S.f = { q: '', cat: -1, stock: 'all', ordered: false, sort: S.f.sort }; paintView(); $('#q').focus(); save(); },
  expand(b) { const p = b.dataset.v, i = S.open.indexOf(p); i < 0 ? S.open.push(p) : S.open.splice(i, 1); paintGrid(); $(`[data-a=expand][data-v="${p}"]`)?.focus({ preventScroll: true }); save(); },
  step(b) { const s = skuOf(b), v = SKU[s], q = S.cart[s] || 0, up = b.dataset.v > 0, n = snap(v, q); setQty(s, up ? (n > q ? n : q ? q + v.p.ctn : v.p.moq) : q <= v.p.moq ? 0 : n > q ? Math.max(v.p.moq, n - v.p.ctn) : q - v.p.ctn); },
  snap(b) { const s = skuOf(b); setQty(s, snap(SKU[s], S.cart[s])); document.getElementById('q-' + s)?.focus(); },
  'snap-all'() { setCart(Object.fromEntries(Object.entries(S.cart).map(([s, q]) => [s, snap(SKU[s], q)]))); },
  nudge(b) { const s = skuOf(b), was = S.cart[s] || 0; setQty(s, +b.dataset.v); document.getElementById('q-' + s)?.focus({ preventScroll: true }); toast(L(`T${lineOf(s).tier + 1} price unlocked.`, `پلهٔ ${toFa(lineOf(s).tier + 1)} باز شد.`), () => setQty(s, was)); },
  drop(b) { const s = b.dataset.sku, q = S.cart[s]; setQty(s, 0); (dlg('cart').querySelector('[data-a=drop]') || dlg('cart').querySelector('.x')).focus(); toast(L(`${s} removed.`, `${s} حذف شد.`), () => setQty(s, q)); },
  whatif(b) { UI.mult = 1; open_('whatif', skuOf(b)); }, 'whatif-use'(b) { close_('whatif'); setQty(b.dataset.sku, +b.dataset.v); },
  'race-fix'(b) { const s = skuOf(b); setQty(s, +b.dataset.v); document.getElementById('q-' + s)?.focus(); }, 'race-back'(b) { const s = skuOf(b); S.race.hot = false; updateRow(SKU[s]); document.getElementById('q-' + s)?.focus(); save(); },
  'race-row'() { close_('insp'); jump('MRD-1042'); },
  import() { UI.merge ??= true; open_('import'); }, sample() { UI.bulk = 'SKU, Quantity\nMRD-1042, 48\nMRD-2014; 30\nMRD-1067, 900\nMRD-9999, 12\nMRD-3005\t200\n<img src=x onerror=alert(1)>, 5\nMRD-4016, lots'; paintDlg('import'); },
  'tpl-csv'() { download('meridian-order-template.csv', csv([[L('SKU', 'کد'), L('Quantity', 'تعداد'), L('Product', 'کالا'), L('Minimum', 'حداقل'), L('Carton', 'کارتن')], ...SKUS.map(v => [v.sku, '', productName(v), v.p.moq, v.p.ctn])])); },
  'import-go'() { const was = { ...S.cart }, c = UI.merge ? { ...S.cart } : {}, r = parseBulk(UI.bulk).filter(x => x.use); r.forEach(x => { c[x.v.sku] = (c[x.v.sku] || 0) + x.use; }); close_('import'); UI.bulk = ''; audit('import.apply', { rows: r.length }); if (view() !== 'matrix') location.hash = 'matrix'; setCart(c); toast(L(`${r.length} rows added to the draft.`, `${toFa(r.length)} ردیف به سفارش اضافه شد.`), () => setCart(was)); },
  'csv-draft'() { const l = linesOf(); if (!l.length) return toast(L('The draft is empty, so there is nothing to export.', 'سفارش خالی است و چیزی برای خروجی نیست.')); orderCsv(l, 'meridian-draft.csv'); toast(L('Draft exported.', 'خروجی سفارش آماده شد.')); },
  'csv-order'(b) { const o = S.orders.find(x => x.id === b.dataset.id); orderCsv(o.lines, o.id + '.csv'); toast(L(`${o.id} exported.`, `خروجی ${o.id} آماده شد.`)); },
  'csv-ledger'() { download('meridian-statement.csv', csv([[L('Invoice', 'فاکتور'), L('Order', 'سفارش'), L('Account', 'حساب'), L('Due', 'سررسید'), L('Status', 'وضعیت'), L('Amount', 'مبلغ'), L('Currency', 'واحد پول')], ...invoices().map(i => [i.id, i.o.id, orgName(i.o.role), date(i.due), L(IST[i.st]), plain(i.amt), cur()])])); toast(L('Statement downloaded.', 'صورت‌حساب دریافت شد.')); },
  'audit-json'() { download('meridian-audit.json', JSON.stringify(S.audit.map(e => ({ time: new Date(e.at).toISOString(), role: e.role, action: e.act, detail: e.d, hash: e.h })), null, 2), 'application/json'); toast(L('Audit trail downloaded.', 'گزارش دریافت شد.')); },
  'audit-csv'() { download('meridian-audit.csv', csv([[L('Time', 'زمان'), L('Role', 'نقش'), L('Action', 'رویداد'), L('Detail', 'جزئیات'), L('Hash', 'هش')], ...S.audit.map(e => [new Date(e.at).toISOString(), L(ROLES[e.role].n), L(ACT[e.act] || [e.act, e.act]), JSON.stringify(e.d), e.h])])); toast(L('Audit trail downloaded.', 'گزارش دریافت شد.')); },
  promo() { if (S.draft.promo) { S.draft.promo = ''; UI.code = ''; UI.promoErr = false; } else { const c = latin(UI.code).trim().toUpperCase(); if (Object.hasOwn(PROMO, c)) { S.draft.promo = c; UI.promoErr = false; } else UI.promoErr = true; } paintDlg('cart'); if (UI.promoErr) $('#promo').focus(); paintTotals(); save(); },
  submit() { if (linesOf().some(l => snap(SKU[l.sku], l.qty) !== l.qty)) { const r = request(); return failed(Server.orders(r, idemKey(r))); } submit(); },
  replay() { const { req, key } = UI.result; submit(req, key, true); },
  goto(b) { b.closest('dialog')?.close(); location.hash = b.dataset.v; }, invoice(b) { open_('invoice', b.dataset.id); }, print: () => print(),
  decide(b) { UI.dnote = ''; UI.dErr = false; open_('decide', { id: b.dataset.id, ok: b.dataset.v === '1' }); },
  'decide-go'() { const { id, ok } = UI.dlg.decide, n = (UI.dnote || '').trim(); if (!ok && !n) { UI.dErr = true; paintDlg('decide'); return $('#dnote').focus(); } Server.decide(id, ok, n); close_('decide'); paintShell(); paintView(); toast(ok ? L(`${id} approved.`, `${id} تأیید شد.`) : L(`${id} rejected.`, `${id} رد شد.`)); },
  reorder(b) { open_('reorder', b.dataset.id); }, 'reorder-go'(b) { const o = S.orders.find(x => x.id === UI.dlg.reorder), was = { ...S.cart }, c = b.dataset.v === 'set' ? {} : { ...S.cart }; o.lines.forEach(l => { c[l.sku] = (c[l.sku] || 0) + l.qty; }); close_('reorder'); location.hash = 'matrix'; setCart(c); toast(L(`${o.id} is in the draft.`, `${o.id} به سفارش اضافه شد.`), () => setCart(was)); },
  'tpl-save'() { if (!Object.keys(S.cart).length) return toast(L('Add products first, then save.', 'اول کالا اضافه کنید، بعد ذخیره کنید.')); UI.tname = L('Draft, ', 'سفارش ') + date(Date.now()); UI.nErr = false; open_('name', { mode: 'new' }); $('#tname').select(); },
  'tpl-ren'(b) { const x = S.tpl.find(y => y.id === b.dataset.id); UI.tname = Array.isArray(x.n) ? L(x.n) : x.n; UI.nErr = false; open_('name', { mode: 'ren', id: x.id }); $('#tname').select(); },
  'tpl-dup'(b) { const i = S.tpl.findIndex(y => y.id === b.dataset.id), x = S.tpl[i], n = Array.isArray(x.n) ? [x.n[0] + ', copy', x.n[1] + '، کپی'] : x.n + L(', copy', '، کپی'); S.tpl.splice(i + 1, 0, { ...x, id: uid(), at: Date.now(), n, cart: { ...x.cart } }); paintView(); save(); toast(L('Template duplicated.', 'از قالب کپی گرفته شد.')); },
  'tpl-del'(b) { const i = S.tpl.findIndex(y => y.id === b.dataset.id), [x] = S.tpl.splice(i, 1); paintView(); save(); $('#main').focus({ preventScroll: true }); toast(L('Template deleted.', 'قالب حذف شد.'), () => { S.tpl.splice(i, 0, x); paintView(); save(); }); },
  'tpl-load'(b) { const x = S.tpl.find(y => y.id === b.dataset.id), was = { ...S.cart }; location.hash = 'matrix'; setCart(x.cart); toast(L('Template loaded at today’s prices.', 'قالب با قیمت امروز بارگذاری شد.'), () => setCart(was)); },
  'rfq-take'(b) { const r = S.rfq.find(x => x.id === b.dataset.id); r.st = 'converted'; S.quotes[r.role + ':' + r.sku] = { unit: r.counter, qty: r.qty, id: r.id }; audit('rfq.convert', { id: r.id, unit: r.counter }); const q = snap(SKU[r.sku], r.qty); Server.trace('POST', `/api/v1/b2b/rfq/${r.id}/convert`, 200, { res: { sku: r.sku, qty: q, unit_price: r.counter } }); setQty(r.sku, q); jump(r.sku); toast(L(`${r.id} is in the draft at the agreed price.`, `${r.id} با قیمت توافقی به سفارش اضافه شد.`)); },
  'rfq-no'(b) { S.rfq.find(x => x.id === b.dataset.id).st = 'declined'; paintView(); save(); },
  pay(b) { const o = S.orders.find(x => x.id === b.dataset.id); o.paid = true; audit('invoice.paid', { id: 'INV-' + o.id.slice(3) }); paintView(); toast(L('Invoice settled in the demo ledger. Credit is free again.', 'فاکتور در دفتر نمایشی تسویه و اعتبار آزاد شد.'), () => { o.paid = false; paintView(); save(); }); },
  range(b) { S.range = +b.dataset.v; paintView(); $(`[data-a=range][data-v="${S.range}"]`).focus(); save(); },
  run(b) { const c = found[+b.dataset.v]; close_('palette'); c.run(); },
  itab(b) { UI.tab = b.dataset.v; paintDlg('insp'); $('#ipanel').scrollTop = 0; $('#t-' + UI.tab).focus(); }, diff(b) { UI.diff = +b.dataset.v; paintDlg('insp'); $(`[data-a=diff][data-v="${UI.diff}"]`).focus(); },
  drill(b) { drill(+b.dataset.v); }, 'log-clear'() { Server.log = []; onTrace(); paintDlg('insp'); },
  reset: () => open_('reset'), 'reset-go'() { const { lang, theme, cur: c } = S; $$('dialog[open]').forEach(d => d.close()); S = { ...defaults(), lang, theme, cur: c, banner: false }; seedAudit(); Server.log = []; Server.bucket = 5; UI.wait = 0; UI.drill = null; location.hash = 'matrix'; repaint(); flush(); toast(L('Sample data is back.', 'دادهٔ نمونه برگشت.')); },
  'tour-go'(b) { UI.tour += +b.dataset.v; if (UI.tour > 3) return endTour(); paintDlg('tour'); placeTour(); $('#tour-n').focus(); }, 'tour-end': () => endTour(), 'tour-do'() { STEPS[UI.tour].run(); if (isOpen('tour')) placeTour(); },
};
/* Inputs, by data-i. Free text goes to state only; it is escaped again wherever it is shown. */
let qT, sT;
const I = {
  q(e) { S.f.q = e.value; clearTimeout(sT); sT = setTimeout(() => { paintGrid(); save(); $('#live').textContent = L(`${visible().length} products`, `${toFa(visible().length)} کالا`); }, 140); },
  qty(e) { const s = skuOf(e), d = latin(e.value).replace(/\D/g, ''); if (latin(e.value) !== d) e.value = d; if (fa()) { const p = e.selectionStart; e.value = toFa(d); e.setSelectionRange(p, p); } setQty(s, +d, false, false); clearTimeout(qT); qT = setTimeout(() => updateRow(SKU[s]), 550); },
  bulk(e) { UI.bulk = e.value; const r = parseBulk(UI.bulk); paint($('#bulk-out'), bulkOut(r)); paint($('#bulk-go'), bulkGo(r.filter(x => x.use > 0))); },
  promo(e) { UI.code = e.value; if (S.draft.promo) { S.draft.promo = ''; paintDlg('cart'); paintTotals(); } }, ref(e) { S.draft.ref = e.value; key_(); }, note(e) { S.draft.note = e.value; key_(); },
  mult(e) { UI.mult = +e.value; paintDlg('whatif'); }, dnote(e) { UI.dnote = e.value; }, tname(e) { UI.tname = e.value; }, pq(e) { UI.pq = e.value; sel = 0; paint($('#plist'), h`${paletteItems()}`); mark(); },
  rfq(e) { S.rfqForm[e.id.slice(4)] = e.value; save(); },
};
const key_ = () => { $('#d-cart .key bdi').textContent = idemKey(request()); save(); };
const C = {
  cur: e => setCur(e.value), role: e => setRole(e.value), hub(e) { S.draft.hub = +e.value; stockMoved(); }, split(e) { S.draft.split = e.checked; stockMoved(); }, inc(e) { S.draft.inc = e.value; paintTotals(); evaluate(); save(); },
  stock(e) { S.f.stock = e.value; paintGrid(); save(); }, sort(e) { S.f.sort = e.value; paintGrid(); save(); }, ordered(e) { S.f.ordered = e.checked; paintGrid(); save(); },
  terms(e) { S.draft.terms = e.value; paintTotals(); paintDlg('cart'); save(); }, merge(e) { UI.merge = e.checked; }, rfq(e) { S.rfqForm.sku = e.value; paintView(); $('#rfq-sku').focus(); save(); },
  async file(e) { const f = e.files[0]; if (!f) return; if (f.size > 262144) return toast(L('Choose a file under 256 KB.', 'فایلی کوچک‌تر از ۲۵۶ کیلوبایت انتخاب کنید.')); UI.bulk = (await f.text()).replace(/^\ufeff/, ''); paintDlg('import'); },
};
const stockMoved = () => { $$('#grid tr[data-sku]').forEach(tr => updateRow(SKU[tr.dataset.sku])); paintTotals(); save(); };
function rfqSubmit() {
  const f = S.rfqForm, q = +latin(f.qty).replace(/[^\d]/g, ''), raw = parseFloat(latin(f.target).replace(/[٫]/g, '.').replace(/[,٬\s]/g, '')), k = cur(), c = !(raw > 0) ? 0 : k === 'IRT' ? Math.round(raw * 100 / CUR.IRT.perUsd) : Math.round(raw * 100 * 10000 / CUR[k].fx), v = SKU[f.sku];
  const er = { 'rfq-qty': q < 500 ? L('Enter 500 units or more.', '۵۰۰ عدد یا بیشتر بنویسید.') : q > 9999999 ? L('That is more than we can quote.', 'این مقدار بیش از حد استعلام است.') : '', 'rfq-target': !c ? L('Enter a price above zero.', 'قیمتی بالاتر از صفر بنویسید.') : c > v.list ? L('Your target is above the list price.', 'هدف شما از قیمت مصرف‌کننده بالاتر است.') : '' };
  for (const id in er) { $('#e-' + id).textContent = er[id]; $('#' + id).setAttribute('aria-invalid', !!er[id]); }
  const bad = Object.keys(er).find(x => er[x]); if (bad) return $('#' + bad).focus();
  Server.rfq({ sku: f.sku, qty: q, target: c, note: f.note.trim() }); S.rfqForm = { ...f, target: '', note: '' }; paintView(); $('.rfq .btn')?.focus(); toast(L('Request sent. The offer is on the right.', 'درخواست ارسال شد؛ پیشنهاد کنار فرم است.')); save();
}

/* ───────────── EVENTS ───────────── */
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) A[b.dataset.a](b); else if (e.target.tagName === 'DIALOG' && !['tour'].includes(e.target.id.slice(2))) e.target.close(); });
document.addEventListener('input', e => { const k = e.target.dataset?.i; if (k) I[k](e.target); });
document.addEventListener('change', e => { const k = e.target.dataset?.c; if (k) C[k](e.target); });
document.addEventListener('focusout', e => { if (e.target.dataset?.i === 'qty') { clearTimeout(qT); updateRow(SKU[skuOf(e.target)]); } });
document.addEventListener('focusin', e => { if (e.target.dataset?.i === 'qty') e.target.select(); });
document.addEventListener('submit', e => {
  e.preventDefault(); if (e.target.id === 'rfqf') rfqSubmit();
  if (e.target.id === 'namef') { const n = UI.tname.trim(), m = UI.dlg.name; if (!n) { UI.nErr = true; paintDlg('name'); return $('#tname').focus(); } if (m.mode === 'new') saveTpl(n, S.cart); else S.tpl.find(x => x.id === m.id).n = n; close_('name'); if (view() === 'templates') paintView(); save(); toast(L('Template saved.', 'قالب ذخیره شد.')); }
});
const mark = () => { $$('#plist [role=option]').forEach((l, i) => l.setAttribute('aria-selected', i === sel)); const l = $('#p-' + sel); l?.scrollIntoView({ block: 'nearest' }); $('#pq').setAttribute('aria-activedescendant', l ? 'p-' + sel : ''); };
document.addEventListener('keydown', e => {
  const t = e.target, typing = /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName), anyOpen = $('dialog[open]');
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (isOpen('palette')) close_('palette'); else if (!anyOpen) A.palette(); return; }
  if (e.key === '/' && !typing && !anyOpen) { e.preventDefault(); if (view() !== 'matrix') { UI.after = () => $('#q').focus(); location.hash = 'matrix'; } else $('#q').focus(); return; }
  if (t.id === 'pq') { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % (found.length || 1); mark(); } else if (e.key === 'Enter' && found[sel]) { e.preventDefault(); const c = found[sel]; close_('palette'); c.run(); } return; }
  if (isOpen('tour') && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); const d = (e.key === 'ArrowRight') === !fa() ? 1 : -1; if (UI.tour + d >= 0) A['tour-go']({ dataset: { v: d } }); return; }
  if (t.getAttribute('role') === 'tab' && /^Arrow(Left|Right)$/.test(e.key)) { const k = Object.keys(TABS), d = (e.key === 'ArrowRight') === !fa() ? 1 : -1; A.itab({ dataset: { v: k[(k.indexOf(UI.tab) + d + k.length) % k.length] } }); return; }
  if (t.dataset?.i === 'qty') {
    const all = $$('.qi'), i = all.indexOf(t), go = n => { e.preventDefault(); all[n]?.focus(); }, whole = t.selectionStart === 0 && t.selectionEnd === t.value.length, end = whole || t.selectionStart === t.value.length, start = whole || t.selectionEnd === 0;
    if (e.shiftKey && /^Arrow(Up|Down)$/.test(e.key)) { e.preventDefault(); t.parentElement.querySelector(`[data-a=step][data-v="${e.key === 'ArrowUp' ? 1 : -1}"]`).click(); t.select(); return; }
    if (e.key === 'ArrowDown' || (e.key === 'Enter' && !e.shiftKey)) go(i + 1); else if (e.key === 'ArrowUp' || e.key === 'Enter') go(i - 1);
    else if (e.key === 'ArrowRight' && end) go(i + (fa() ? -1 : 1)); else if (e.key === 'ArrowLeft' && start) go(i + (fa() ? 1 : -1));
  }
});
addEventListener('hashchange', () => { $$('dialog[open]').forEach(d => d.close()); paintShell(); paintView(); scrollTo(0, 0); if (UI.after) { const f = UI.after; UI.after = null; f(); } else $('#main').focus({ preventScroll: true }); });
addEventListener('pagehide', flush);
addEventListener('resize', () => { if (isOpen('tour')) placeTour(); });

/* ───────────── START ───────────── */
/** The trail starts with the seed orders, oldest first, so the hash chain covers them too. */
function seedAudit() {
  audit('demo.start', {}, 'vip', Math.min(...S.orders.map(o => o.at)) - DAY);
  [...S.orders].reverse().forEach(o => audit('order.submit', { id: o.id, status: o.st === 'pending' ? 'pending' : 'confirmed', total: orderUsd(o) }, o.role, o.at));
}
/* Seed orders are priced through the price book, which reads S, so S gets a minimal shape before load(). */
S = { quotes: {}, sold: {}, race: null, role: 'gold', cart: {}, lang: 'en', cur: { en: 'USD', fa: 'IRT' }, orders: [], audit: [] };
S = load();
for (const n of Object.keys(BODY)) { const d = document.createElement('dialog'); d.id = 'd-' + n; d.className = { cart: 'side', insp: 'side wide', whatif: 'side', invoice: 'doc', palette: 'pal-d', import: 'mid', reorder: 'mid', tour: 'tour' }[n] || 'small'; d.addEventListener('close', () => onClosed(n)); document.body.append(d); }
if (!S.audit.length) seedAudit();
Server.trace('GET', '/api/v1/b2b/catalog?price_book=' + S.role, 200, { req: { session: S.role }, res: { skus: SKUS.length, price_book: S.role } });
paintShell(); paintView(); paintChip(); evaluate();
let lastW = innerWidth; const ro = new ResizeObserver(() => { if (innerWidth !== lastW) { lastW = innerWidth; drawCharts(); } }); ro.observe(document.documentElement);

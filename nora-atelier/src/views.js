/* ───────────── Dialogs and messages ───────────── */
function dialog(id, title, body, { cls = '', foot, onClose, sub } = {}) {
  $('#' + id)?.close(); const from = document.activeElement?.closest?.('dialog') ? null : document.activeElement;
  const d = h('dialog' + (cls ? '.' + cls : ''), { id, 'aria-labelledby': id + '-t', tabindex: '-1' }, h('header.dh', null, h('div', null, h('h2', { id: id + '-t' }, title), sub && h('p', null, sub)), iconBtn('بستن', 'close', 'x')), h('div.db', { id: id + '-b' }, body), foot && h('footer.df', { id: id + '-f' }, foot));
  document.body.append(d); d.addEventListener('close', () => { d.remove(); onClose?.(); if (from?.isConnected) from.focus({ preventScroll: true }); else if (from?.dataset.k) $(`[data-k="${CSS.escape(from.dataset.k)}"]`)?.focus({ preventScroll: true }); });
  d.addEventListener('pointerdown', e => { if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); } });
  $$('.toast').forEach(t => t.remove()); d.showModal(); d.focus({ preventScroll: true }); return d;
}
let toastTimer;
function toast(text, { undo, bad } = {}) {
  $$('.toast').forEach(t => t.remove()); clearTimeout(toastTimer); const host = $$('dialog[open]').pop() || document.body;
  const box = h('div.toast' + (bad ? '.bad' : ''), { role: 'status', 'aria-live': 'polite' }); host.append(box);
  requestAnimationFrame(() => add(box, [ic(bad ? 'warn' : 'check'), h('span', null, text), undo && btn('بازگردانی', 'toast-undo', { class: 'undo' }, 'undo')]));
  toast.undo = undo; toastTimer = setTimeout(() => box.remove(), undo ? 9000 : 4200);
}
function ask(title, text, yes, fn) { dialog('ask', title, h('p', null, text), { cls: 'small', foot: [btn(yes, 'ask-yes', { class: 'pri danger' }), btn('انصراف', 'close', { class: 'sec' })] }); ask.fn = fn; }
const field = (id, label, input, { hint, opt } = {}) => h('div.field', null, h('label', { for: id }, label, opt && h('small', null, ' (دلخواه)')), input, hint && h('p.hint', { id: id + '-h' }, hint), h('p.err', { id: id + '-e', hidden: true }));
function fieldError(id, msg) { const i = $('#' + id), e = $(`#${id}-e`); if (!i || !e) return; e.hidden = !msg; e.textContent = msg || ''; if (msg) { i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', id + '-e'); } else { i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); } }

/* ───────────── Shop ───────────── */
const F = { q: '', cat: 'all', stock: false, sort: 'pick' };
const CATS = () => [['all', 'همه'], ...SEED.cats.map(c => [c, c]), ['pick', 'منتخب امروز'], ['sale', 'تخفیف‌دار']];
const inCat = (p, c) => c === 'all' || (c === 'pick' ? p.tag === 'pick' : c === 'sale' ? off(p) > 0 : p.cat === c);
function matches(p, q) { const t = norm([p.name, p.cat, p.id, p.colors.join(' '), p.desc].join(' ')), tight = t.replace(/ /g, ''); return norm(q).split(' ').every(w => t.includes(w) || tight.includes(w)) || tight.includes(norm(q).replace(/ /g, '')); }
function found() {
  const l = DB.products.filter(p => inCat(p, F.cat) && (!F.stock || live(p)) && matches(p, F.q));
  const by = { pick: () => 0, new: (a, b) => b.made - a.made, low: (a, b) => a.price - b.price, high: (a, b) => b.price - a.price, sale: (a, b) => off(b) - off(a) }[F.sort];
  return l.sort((a, b) => live(b) - live(a) || by(a, b));
}
const badge = p => !live(p) ? h('span.badge.out', null, 'ناموجود') : off(p) ? h('span.badge.sale', null, fa(off(p)) + '٪ تخفیف') : p.tag ? h('span.badge.' + p.tag, null, TAGS[p.tag]) : null;
const priceTag = p => h('p.price', null, off(p) > 0 && h('s', null, h('span.sr', null, 'قیمت قبلی '), num(p.was)), h('b', null, num(p.price)), h('small', null, 'تومان'));
const stockNote = p => !live(p) ? h('p.st.no', null, 'فعلاً ناموجود') : p.stock <= 3 ? h('p.st.few', null, `فقط ${num(p.stock)} عدد مانده`) : h('p.st.yes', null, 'موجود، آمادهٔ ارسال');
function card(p, preview) {
  const choose = p.colors.length > 1 || p.opts.length > 1;
  return h('article.card' + (live(p) ? '' : '.off'), { 'data-id': p.id },
    h(preview ? 'div.ph' : 'button.ph', preview ? null : { type: 'button', 'data-a': 'view', 'data-id': p.id, tabindex: '-1', 'aria-hidden': 'true' }, pic(p, preview ? p.name : ''), badge(p)),
    h('div.cb', null, h('h3', null, p.name), priceTag(p), h('p.at', null, ic('clock'), 'به‌روزرسانی ' + when(p.at).split('،')[0]), stockNote(p),
      !preview && h('div.ca', null,
        live(p) ? btn('افزودن به سبد', 'add', { class: 'pri', 'data-id': p.id, 'data-k': 'add' + p.id, 'aria-label': 'افزودن به سبد: ' + p.name }, 'bag') : btn('ناموجود', '', { class: 'pri', disabled: true, 'aria-label': 'ناموجود: ' + p.name }),
        btn(choose ? 'جزئیات و سایز'.replace('سایز', p.optLabel || 'رنگ') : 'جزئیات', 'view', { class: 'lnk', 'data-id': p.id, 'data-k': 'view' + p.id, 'aria-label': 'جزئیات ' + p.name }))));
}
function slip() {
  const [a, b] = DB.products.filter(live).slice(0, 2); if (!b) return null;
  return h('aside.slip', { 'aria-label': 'نمونهٔ رسید' }, h('div.paper', null, h('p.sh', null, mark(), h('b', null, 'رسید سفارش'), h('small', null, 'نمونه')), h('dl', null, [a, b].map(p => h('div', null, h('dt', null, p.name), h('dd', null, num(p.price)))), h('div.t', null, h('dt', null, 'مبلغ کل'), h('dd', null, toman(a.price + b.price)))), h('p.sq', null, qr(verifyUrl({ id: 'NR-1405-4821', total: a.price + b.price, items: [a, b], at: SEED.products[0].at }), 'کد نمونه'), h('span', null, 'کد پیگیری', h('bdi.mono', null, 'NR-1405-4821')))));
}
const STEPS = [['image', 'عکس و قیمت را ببینید', 'کالا را انتخاب کنید و در سبد بگذارید.'], ['receipt', 'رسید فوری بگیرید', 'نام و موبایل را بنویسید تا کد پیگیری بگیرید.'], ['send', 'به تلگرام بفرستید', 'رسید آماده است؛ با یک دکمه ارسال می‌شود.']];
function heroImg() { const i = h('img', { alt: SEED.hero[1], width: 900, height: 1000, id: 'heroimg', 'data-key': SEED.hero[0] }), p = { ...DB.products[0], img: '' }; const base = p.name ? poster({ colors: [], cat: SEED.cats[0], ...p }) : poster({ img: '', colors: [], cat: SEED.cats[0] }); i.src = PHOTO[SEED.hero[0]] || base; return i; }
function shopView() {
  return [
    h('section.hero', { 'aria-labelledby': 'h1' },
      h('div.ht', null, h('h1', { id: 'h1' }, 'انتخاب راحت، ', h('br'), 'قیمت به‌روز ', h('br'), 'و رسید فوری'), h('p.lead', null, 'عکس و قیمت امروز هر کالا جلوی شماست. انتخاب کنید، رسید رسمی بگیرید و بقیهٔ کار را در تلگرام با ما هماهنگ کنید.'),
        h('div.hb', null, h('a.pri', { href: '#shop', 'data-a': 'goto-shop' }, h('span', null, 'دیدن محصولات')), btn('راهنمای سریع خرید', 'tour', { class: 'sec' }, 'help'))),
      h('div.hi', null, h('div.frame', null, heroImg()), slip())),
    h('ol.steps', { 'aria-label': 'مراحل خرید' }, STEPS.map(([i, t, d], n) => h('li', null, h('span.n', null, fa(n + 1)), h('div', null, h('h2', null, t), h('p', null, d)), ic(i)))),
    h('section.shop', { id: 'shop', 'aria-labelledby': 'shop-t', tabindex: '-1' },
      h('div.sth', null, h('h2', { id: 'shop-t' }, 'محصولات'), h('p', { id: 'fresh' })),
      h('div.tools', { id: 'tools' },
        h('div.find', null, ic('search'), h('input', { id: 'q', type: 'search', placeholder: SEED.ask, 'aria-label': 'جستجوی نام، کد یا دستهٔ کالا', autocomplete: 'off', enterkeyhint: 'search', value: F.q })),
        h('label.sel', null, h('span', null, 'ترتیب'), h('select', { id: 'sort' }, [['pick', 'پیشنهاد ما'], ['new', 'جدیدترین'], ['low', 'ارزان‌ترین'], ['high', 'گران‌ترین'], ['sale', 'بیشترین تخفیف']].map(([v, t]) => h('option', { value: v, selected: F.sort === v }, t)))),
        h('label.sw', null, h('input', { id: 'only', type: 'checkbox', role: 'switch', checked: F.stock }), h('i'), h('span', null, 'فقط موجودها'))),
      h('div.pills', { id: 'pills', role: 'group', 'aria-label': 'دسته‌بندی' }), h('p.count', { id: 'count', 'aria-live': 'polite' }), h('div.grid', { id: 'grid' }))];
}
function paintGrid(flash = []) {
  if (!$('#grid')) return; const l = found();
  swap($('#pills'), CATS().map(([c, t]) => h('button.pill', { type: 'button', 'data-a': 'cat', 'data-c': c, 'data-k': 'cat' + c, 'aria-pressed': String(F.cat === c) }, t, h('small', null, num(DB.products.filter(p => inCat(p, c)).length)))));
  swap($('#grid'), l.length ? l.map(p => card(p)) : h('div.empty', null, ic('search'), h('h3', null, 'کالایی با این مشخصات پیدا نشد'), h('p', null, 'نام کوتاه‌تری بنویسید یا همهٔ کالاها را ببینید.'), btn('نمایش همهٔ کالاها', 'clear', { class: 'sec' })));
  $('#count').textContent = l.length === DB.products.length ? '' : `${num(l.length)} کالا از ${num(DB.products.length)} کالا`;
  const last = Math.max(0, ...DB.products.map(p => p.at)); $('#fresh').textContent = last ? 'آخرین به‌روزرسانی قیمت: ' + when(last) : '';
  flash.forEach(id => $(`.card[data-id="${CSS.escape(id)}"] .price`)?.classList.add('flash'));
}

/* ───────────── Quick view ───────────── */
let V = null;
function openView(id, need) {
  const p = byId(id); if (!p) return toast('این کالا دیگر در فروشگاه نیست.', { bad: true });
  V = { id, color: p.colors.length === 1 ? p.colors[0] : '', opt: p.opts.length === 1 ? p.opts[0] : '', qty: 1, need: !!need }; api('GET', '/api/v1/products/' + id, { quick: true });
  dialog('view', p.name, h('div.qv'), { cls: 'wide', onClose: () => { V = null; if (/^#p-/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search); } }); paintView();
  if (need) $('#view .miss')?.scrollIntoView({ block: 'nearest' });
}
function paintView() {
  const p = V && byId(V.id); if (!p) return $('#view')?.close(); const left = room(p.id); V.qty = Math.max(1, Math.min(V.qty, left || 1));
  const miss = [p.colors.length && !V.color && 'رنگ', p.opts.length && !V.opt && p.optLabel].filter(Boolean);
  const group = (name, label, vals, cur, k) => vals.length > 0 && h('fieldset.opt' + (V.need && !cur ? '.miss' : ''), null, h('legend', null, label, h('b', null, cur ? ': ' + cur : ''), V.need && !cur && h('em', null, `${label} را انتخاب کنید`)), h('div', null, vals.map(v => h('label' + (k === 'color' ? '.sw2' : '.chip'), null, h('input', { type: 'radio', name, value: v, checked: cur === v, 'data-i': 'v-' + k, 'data-k': k + v }), k === 'color' ? h('i', { style: { '--c': COLORS[v] } }) : null, h('span', null, v)))));
  const mates = DB.products.filter(x => x.id !== p.id && live(x) && x.cat !== p.cat).slice(0, 3);
  swap($('#view .qv'),
    h('div.qi', null, pic(p), badge(p)),
    h('div.qd', null, priceTag(p), off(p) > 0 && h('p.gain', null, `${toman(p.was - p.price)} کمتر از قیمت قبلی`), h('p.at', null, ic('clock'), 'به‌روزرسانی قیمت: ' + when(p.at)), h('p.desc', null, p.desc),
      group('vc', 'رنگ', p.colors, V.color, 'color'), group('vo', p.optLabel || 'سایز', p.opts, V.opt, 'opt'),
      h('div.qrow', null, stockNote(p), live(p) && stepper(V.qty, 'v-qty', '', left || 1, p.name)),
      live(p) ? left ? btn(miss.length ? `انتخاب ${miss.join(' و ')}` : 'افزودن به سبد، ' + toman(p.price * V.qty), 'v-add', { class: 'pri big', 'data-k': 'vadd' }, 'bag') : btn('همهٔ موجودی در سبد شماست', 'cart', { class: 'sec big' }, 'bag') : h('p.gone', null, 'این کالا فعلاً تمام شده است. برای خبر گرفتن از موجودی در تلگرام پیام بدهید.'),
      h('div.qm', null, h('span', null, 'کد کالا: ', h('b', null, fa(p.id))), btn('کپی لینک محصول', 'v-link', { class: 'lnk', 'data-k': 'vlink' }, 'link'))),
    mates.length > 0 && h('div.mates', null, h('h3', null, 'شاید این‌ها را هم بپسندید'), h('div', null, mates.map(m => h('button', { type: 'button', 'data-a': 'view', 'data-id': m.id }, pic(m, ''), h('span', null, m.name, h('small', null, toman(m.price))))))));
}
const stepper = (n, a, k, max, name) => h('div.step', { role: 'group', 'aria-label': 'تعداد ' + name }, iconBtn('یکی بیشتر', a, 'plus', { 'data-d': 1, 'data-key': k, 'data-k': a + k + '+', disabled: n >= max }), h('output', null, num(n)), iconBtn('یکی کمتر', a, 'minus', { 'data-d': -1, 'data-key': k, 'data-k': a + k + '-', disabled: n <= 1 }));
function addLine(id, color, opt, qty) {
  const p = byId(id); if (!p || room(id) < qty) { toast(live(p || {}) ? `از این کالا فقط ${num(p.stock)} عدد موجود است.` : 'این کالا همین الان ناموجود شد.', { bad: true }); return false; }
  const k = lineKey({ id, color, opt }), l = cart.find(x => lineKey(x) === k); if (l) l.qty += qty; else cart.push({ id, color, opt, qty, seen: p.price });
  saveCart(); paintBars(); api('POST', '/api/v1/cart/items', { quick: true, body: { id, color, option: opt, qty } }); return true;
}

/* ───────────── Cart drawer: basket, then a short form ───────────── */
const C = { step: 1, name: '', mobile: '', city: '', ship: 'post', note: '', msg: '', key: '', busy: false };
function openCart(step = 1) { C.step = cart.length ? step : 1; C.msg = ''; $('#view')?.close(); dialog('cart', 'سبد خرید', null, { cls: 'drawer', foot: h('div') }); paintCart(); api('GET', '/api/v1/cart', { quick: true }); }
const sumRow = (t, v, cls = '') => h('div' + cls, null, h('dt', null, t), h('dd', null, v));
const feeText = (ship, fee) => fee == null ? 'تأیید نهایی در تلگرام' : fee ? toman(fee) : 'رایگان';
function sums(t, ship) { return h('dl.sums', null, sumRow('جمع کالاها', toman(t.sub)), t.off > 0 && sumRow('تخفیف', '− ' + toman(t.off), '.cut'), ship && sumRow('ارسال', feeText(ship, t.fee)), sumRow('مبلغ کل', toman(t.total), '.t')); }
function paintCart() {
  if (!$('#cart')) return; const ls = lines(), bad = ls.some(l => l.bad), t = totals(ls, coupon, C.step === 2 ? C.ship : ''); if (!ls.length) C.step = 1;
  $('#cart-t').textContent = !ls.length ? 'سبد خرید' : C.step === 1 ? `سبد خرید (${plural(ls.reduce((s, l) => s + l.qty, 0))})` : 'مشخصات برای رسید';
  const body = $('#cart-b'), foot = $('#cart-f'); foot.hidden = !ls.length;
  const alert = C.msg && h('p.alert', { role: 'alert' }, ic('warn'), h('span', null, C.msg));
  if (!ls.length) { swap(body, h('div.empty', null, ic('bag'), h('h3', null, 'سبد شما خالی است'), h('p', null, 'کالایی را که دوست دارید انتخاب کنید تا اینجا بیاید.'), btn('دیدن محصولات', 'to-shop', { class: 'pri' }))); return; }
  if (C.step === 1) {
    swap(body, alert, h('ul.lines', null, ls.map(l => h('li' + (l.bad ? '.bad' : ''), null, l.p && pic(l.p, ''), h('div', null, h('h3', null, l.p?.name || 'کالای حذف‌شده'), h('p', null, [l.color && 'رنگ ' + l.color, l.opt && `${l.p?.optLabel || 'سایز'} ${l.opt}`].filter(Boolean).join('، ')),
      l.bad ? h('p.warn', null, l.bad === 'gone' ? 'این کالا تمام شده است. آن را حذف کنید.' : `فقط ${num(l.p.stock)} عدد موجود است. تعداد را کم کنید.`) : l.p.price !== l.seen ? h('p.warn.soft', null, `قیمت از ${num(l.seen)} به ${toman(l.p.price)} تغییر کرد.`) : null,
      h('div.lr', null, l.bad !== 'gone' && stepper(l.qty, 'qty', l.k, l.qty + room(l.id), l.p.name), l.p && h('b', null, toman(l.sum)))), iconBtn('حذف ' + (l.p?.name || 'کالا'), 'rm', 'trash', { 'data-key': l.k, 'data-k': 'rm' + l.k })))),
      coupon ? h('p.cok', null, ic('tag'), h('span', null, `کد تخفیف ${fa(COUPONS[coupon])}٪ فعال است.`), btn('برداشتن', 'coupon-off', { class: 'lnk' })) : h('form.coupon', { 'data-f': 'coupon', novalidate: true }, field('cp', 'کد تخفیف دارید؟', h('div.join', null, h('input', { id: 'cp', autocomplete: 'off', placeholder: 'خوشامد' }), h('button.sec', { type: 'submit' }, 'اعمال')))));
    swap(foot, sums(t), btn('ادامه و دریافت رسید', 'to-form', { class: 'pri big', disabled: bad, 'data-k': 'next' }, 'receipt'), bad && h('p.hint', null, 'اول کالای مشخص‌شده را اصلاح کنید.'));
  } else {
    const inp = (id, k, p) => h('input', { id, value: C[k], 'data-c': k, ...p });
    swap(body, alert, h('form.cform', { id: 'cform', 'data-f': 'order', novalidate: true },
      field('c-name', 'نام و نام خانوادگی', inp('c-name', 'name', { autocomplete: 'name', maxlength: 60 })),
      field('c-mobile', 'شماره موبایل', inp('c-mobile', 'mobile', { type: 'tel', inputmode: 'numeric', autocomplete: 'tel-national', placeholder: '۰۹۱۲۳۴۵۶۷۸۹', dir: 'ltr', maxlength: 20 })),
      h('fieldset.ship', null, h('legend', null, 'روش دریافت'), Object.entries(SHIP).map(([k, [n, d]]) => h('label', null, h('input', { type: 'radio', name: 'ship', value: k, checked: C.ship === k, 'data-k': 'ship' + k }), h('i'), h('span', null, h('b', null, n), h('small', null, d)), h('em', null, feeText(k, feeOf(k)).replace('تأیید نهایی در تلگرام', 'هماهنگی')))), h('p.err', { id: 'c-ship-e', hidden: true })),
      ['post', 'courier'].includes(C.ship) && field('c-city', 'شهر', [inp('c-city', 'city', { list: 'cities', autocomplete: 'address-level2', maxlength: 40 }), h('datalist', { id: 'cities' }, CITIES.map(c => h('option', { value: c })))]),
      field('c-note', 'یادداشت', h('textarea', { id: 'c-note', rows: 2, maxlength: 300, 'data-c': 'note', placeholder: 'مثلاً ساعت مناسب تماس', value: C.note }), { opt: true })));
    swap(foot, sums(t, C.ship), h('div.two', null, h('button.pri.big', { type: 'submit', form: 'cform', disabled: C.busy, 'data-k': 'go' }, ic('receipt'), h('span', null, C.busy ? 'در حال صدور رسید…' : 'صدور رسید')), btn('بازگشت به سبد', 'to-cart', { class: 'sec big' })));
  }
}
async function submitOrder() {
  if (C.busy) return; const c = { name: str(C.name, 60), mobile: mobileOf(C.mobile), city: ['post', 'courier'].includes(C.ship) ? str(C.city, 40) : '', ship: C.ship, note: str(C.note, 300) };
  const show = f => { ['name', 'mobile', 'city'].forEach(k => fieldError('c-' + k, f[k])); const first = ['name', 'mobile', 'city'].find(k => f[k]); if (first) $('#c-' + first)?.focus(); };
  const f = checkCustomer(c); if (Object.keys(f).length) return show(f);
  C.busy = true; C.msg = ''; C.key ||= 'ord-' + rid(12); paintCart();
  const r = await placeOrder(c, cart.map(({ id, color, opt, qty }) => ({ id, color, opt, qty })), coupon, C.key); C.busy = false;
  if (r.ok) { cart = []; coupon = ''; C.key = ''; C.step = 1; C.note = ''; saveCart(); paintAll(); $('#cart')?.close(); openReceipt(r.order.id, true); return; }
  if (r.status === 409) C.step = 1; C.msg = r.status === 429 ? `${MSG[429]} (${fa(r.secs)} ثانیه)` : MSG[r.status]; paintCart(); paintGrid(); if (r.fields) show(r.fields); $('#cart-b').scrollTop = 0;
}

/* ───────────── Receipt ───────────── */
const PUBLIC = 'https://adelehshafi.github.io/nora-atelier/';
function sumcheck(s) { let x = 0x811c9dc5; for (const c of 'nora:' + s) x = Math.imul(x ^ c.charCodeAt(0), 0x01000193) >>> 0; return x.toString(36); }
/* The QR carries the code, total, item count and time. It never carries the customer's name or number. */
function verifyUrl(o) { const s = [o.id.slice(3), o.total, o.items.reduce((n, i) => n + (i.qty || 1), 0), Math.floor(o.at / 6e4).toString(36)].join('.'); return (/^http/.test(location.protocol) && !/^(localhost|127\.)/.test(location.hostname) ? location.origin + location.pathname : PUBLIC) + (SAMPLE === 'game' ? '?sample=game' : '') + `#v=${s}.${sumcheck(s)}`; }
const variant = i => [i.color && 'رنگ ' + i.color, i.opt && `${i.optLabel || 'سایز'} ${i.opt}`].filter(Boolean).join('، ');
const getBy = o => SHIP[o.ship][0] + (o.city ? '، ' + o.city : '');
function receiptText(o) {
  return [`رسید سفارش ${DB.settings.name}`, `کد پیگیری: ${o.id}`, `تاریخ: ${dLong.format(o.at)}، ساعت ${dTime.format(o.at)}`, '', `نام: ${o.name}`, `موبایل: ${fa(o.mobile)}`, `دریافت: ${getBy(o)}`, '', 'اقلام سفارش:', ...o.items.map((i, n) => `${num(n + 1)}) ${i.name}${variant(i) ? ` (${variant(i)})` : ''}، ${num(i.qty)} عدد، ${toman(i.price * i.qty)}`), '', `جمع کالاها: ${toman(o.sub)}`, o.off && `تخفیف: ${toman(o.off)}`, `ارسال: ${feeText(o.ship, o.fee)}`, `مبلغ کل: ${toman(o.total)}`, o.note && `یادداشت: ${o.note}`].filter(x => x !== 0 && x !== '' || x === '').filter((x, i, a) => !(x === '' && a[i - 1] === '')).join('\n');
}
function telegram(o) {
  const u = DB.settings.tg, e = encodeURIComponent; let t = receiptText(o); if (t.length > 3000) t = t.slice(0, 2950) + '\n…';
  return u ? { web: `https://t.me/${u}?text=${e(t)}`, app: `tg://resolve?domain=${u}&text=${e(t)}`, to: '@' + u } : { web: `https://t.me/share/url?url=${e(verifyUrl(o))}&text=${e(t)}`, app: `tg://msg_url?url=${e(verifyUrl(o))}&text=${e(t)}`, to: '' };
}
function paper(o) {
  return h('article.paper.rc', { 'aria-label': 'رسید ' + o.id }, h('header', null, mark(), h('div', null, h('b', null, DB.settings.name), h('small', null, DB.settings.tag)), h('p', null, 'رسید سفارش', h('bdi.mono', null, o.id))),
    h('dl.meta', null, [['تاریخ', dLong.format(o.at)], ['ساعت', dTime.format(o.at)], ['نام', o.name], ['موبایل', h('bdi', { dir: 'ltr' }, fa(o.mobile))], ['دریافت', getBy(o)]].map(([a, b]) => h('div', null, h('dt', null, a), h('dd', null, b)))),
    h('table', null, h('thead', null, h('tr', null, ['کالا', 'تعداد', 'قیمت واحد', 'جمع'].map(x => h('th', { scope: 'col' }, x)))), h('tbody', null, o.items.map(i => h('tr', null, h('td', null, i.name, variant(i) && h('small', null, variant(i))), h('td', null, num(i.qty)), h('td', null, num(i.price)), h('td', null, num(i.price * i.qty)))))),
    h('div.end', null, h('div.qb', null, qr(verifyUrl(o), 'کد بررسی رسید ' + o.id), h('small', null, 'برای بررسی رسید اسکن کنید')), h('dl.sums', null, sumRow('جمع کالاها', toman(o.sub)), o.off > 0 && sumRow('تخفیف', '− ' + toman(o.off), '.cut'), sumRow('ارسال', feeText(o.ship, o.fee)), sumRow('مبلغ کل', toman(o.total), '.t'))),
    h('p.wd', null, words(o.total) + ' تومان'), o.note && h('p.nt', null, 'یادداشت: ' + o.note), h('p.ft', null, DB.settings.phone ? 'تلفن: ' + fa(DB.settings.phone) : '', h('span', null, 'رسید نمایشی؛ پرداختی انجام نشده است.')));
}
let R = '';
function openReceipt(id, fresh) {
  const o = DB.orders.find(x => x.id === id); if (!o) return; R = id;
  dialog('rcpt', fresh ? 'رسید شما آماده است' : 'رسید سفارش', h('div.rwrap'), { cls: 'wide', sub: fresh ? 'یک قدم مانده: رسید را به تلگرام بفرستید تا سفارش هماهنگ شود.' : '', onClose: () => { R = ''; } }); paintReceipt(); api('GET', '/api/v1/orders/' + id, { quick: true });
}
function paintReceipt() {
  const o = DB.orders.find(x => x.id === R); if (!o || !$('#rcpt')) return; const t = telegram(o);
  swap($('#rcpt .rwrap'), paper(o), h('div.acts', null,
    h('a.tgb', { href: t.web, target: '_blank', rel: 'noopener noreferrer', 'data-a': 'tg-sent', id: 'tgb' }, ic('send'), h('span', null, 'ارسال این رسید در تلگرام')),
    h('p.hint', null, t.to ? ['به ', h('bdi', { dir: 'ltr' }, t.to), ' فرستاده می‌شود. متن آماده است، فقط دکمهٔ ارسال را بزنید.'] : 'در تلگرام مخاطب را انتخاب کنید؛ متن از قبل آماده است.'),
    h('a.lnk.cen', { href: t.app, 'data-a': 'tg-app' }, 'صفحه باز نشد؟ مستقیم در برنامهٔ تلگرام باز کنید'),
    h('div.three', null, btn('کپی متن رسید', 'r-copy', { class: 'sec', 'data-k': 'rcopy' }, 'copy'), btn('دانلود عکس رسید', 'r-png', { class: 'sec', 'data-k': 'rpng' }, 'image'), btn('چاپ یا ذخیرهٔ پی‌دی‌اف', 'r-print', { class: 'sec', 'data-k': 'rprint' }, 'print'), canShare() && btn('اشتراک عکس رسید', 'r-share', { class: 'sec', 'data-k': 'rshare' }, 'share')),
    h('section.tgp', null, h('h3', null, 'پیش‌نمایش پیام'), h('div.bub', { tabindex: '0', role: 'region', 'aria-label': 'متن پیام تلگرام' }, receiptText(o))),
    !t.to && h('form.tgset', { 'data-f': 'tgset', novalidate: true }, field('r-tg', 'آیدی تلگرام فروشگاه', h('div.join', null, h('input', { id: 'r-tg', dir: 'ltr', autocomplete: 'off', placeholder: '@yourshop' }), h('button.sec', { type: 'submit' }, 'ثبت')), { hint: 'آیدی خودتان را بنویسید تا رسید مستقیم به همان گفتگو برود.' }))));
}
const canShare = () => { try { return !!navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] }) && matchMedia('(pointer: coarse)').matches; } catch { return false; } };

/* The PNG is drawn line by line on a canvas, at twice the size, so it stays sharp when Telegram compresses it. */
async function receiptPng(o) {
  await Promise.all(['400 20px Vazirmatn', '700 20px Vazirmatn', '900 20px Vazirmatn'].map(f => document.fonts.load(f, 'رسید ۱۲'))); await document.fonts.load('600 20px "JetBrains Mono"', 'NR-12');
  const W = 760, P = 48, S = 2, cv = document.createElement('canvas'); let x = cv.getContext('2d');
  const font = (w, s, mono) => { x.font = `${w} ${s}px ${mono ? '"JetBrains Mono"' : 'Vazirmatn'}, Tahoma, sans-serif`; };
  const wrap = (t, w) => { const out = []; let l = ''; for (const a of String(t).split(/\s+/)) { let part = a; while (x.measureText(part).width > w) { let n = part.length; while (n > 1 && x.measureText(part.slice(0, n)).width > w) n--; if (l) { out.push(l); l = ''; } out.push(part.slice(0, n)); part = part.slice(n); } const n = l ? l + ' ' + part : part; if (l && x.measureText(n).width > w) { out.push(l); l = part; } else l = n; } if (l) out.push(l); return out; };
  function draw(H) {
    let y = P; x.textBaseline = 'alphabetic'; x.direction = 'rtl';
    const put = (t, px, py, { w = 400, s = 17, c = '#18181B', a = 'right', mono, ltr } = {}) => { font(w, s, mono); x.fillStyle = c; x.textAlign = a; x.direction = ltr ? 'ltr' : 'rtl'; x.fillText(t, px, py); x.direction = 'rtl'; };
    const rule = (yy, dash, end = W - P) => { x.strokeStyle = '#D9D2C5'; x.lineWidth = 1; x.setLineDash(dash ? [5, 5] : []); x.beginPath(); x.moveTo(P, yy); x.lineTo(end, yy); x.stroke(); x.setLineDash([]); };
    if (H) { x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, W, H); x.fillStyle = '#0F5C4D'; x.fillRect(0, 0, W, 8); }
    x.save(); x.translate(W - P - 52, y - 4); x.scale(1.3, 1.3); x.fillStyle = '#0F5C4D'; x.fill(new Path2D('M4 37V19a16 16 0 0 1 32 0v18z')); x.strokeStyle = '#FFFFFF'; x.lineWidth = 3; x.lineCap = x.lineJoin = 'round'; x.stroke(new Path2D('M13 30V16l14 14V16')); x.restore();
    put(DB.settings.name, W - P - 66, y + 22, { w: 900, s: 26 }); put(DB.settings.tag, W - P - 66, y + 46, { s: 14, c: '#57534E' }); put('رسید سفارش', P, y + 18, { w: 700, s: 17, a: 'left' }); put(o.id, P, y + 46, { w: 600, s: 19, a: 'left', mono: true, ltr: true, c: '#0F5C4D' });
    y += 78; rule(y); y += 34;
    const meta = [['تاریخ', `${dLong.format(o.at)}، ساعت ${dTime.format(o.at)}`], ['نام', o.name], ['موبایل', fa(o.mobile)], ['دریافت', getBy(o)]];
    for (const [k, v] of meta) { put(k, W - P, y, { s: 15, c: '#57534E' }); font(700, 17); for (const l of wrap(v, W - 2 * P - 90)) { put(l, W - P - 80, y, { w: 700, ltr: k === 'موبایل' }); y += 30; } }
    y += 2; x.fillStyle = '#F4F0E8'; if (H) x.fillRect(P, y - 8, W - 2 * P, 40);
    const X = { q: 330, u: 296, t: P + 8 }; put('کالا', W - P - 12, y + 18, { w: 700, s: 14 }); put('تعداد', X.q + 22, y + 18, { w: 700, s: 14, a: 'center' }); put('قیمت واحد', X.u - 46, y + 18, { w: 700, s: 14, a: 'center' }); put('جمع', X.t, y + 18, { w: 700, s: 14, a: 'left' }); y += 62;
    for (const i of o.items) { let yy = y; font(700, 16); for (const l of wrap(i.name, 320)) { put(l, W - P - 12, yy, { w: 700, s: 16 }); yy += 25; } if (variant(i)) { font(400, 14); for (const l of wrap(variant(i), 320)) { put(l, W - P - 12, yy - 1, { s: 14, c: '#57534E' }); yy += 23; } } put(num(i.qty), X.q + 22, y, { s: 16, a: 'center' }); put(num(i.price), X.u - 46, y, { s: 16, a: 'center' }); put(num(i.price * i.qty), X.t, y, { w: 700, s: 16, a: 'left' }); y = yy + 6; rule(y - 6); y += 24; }
    const y0 = y; for (const [k, v, c] of [['جمع کالاها', toman(o.sub)], o.off && ['تخفیف', '− ' + toman(o.off), '#15803D'], ['ارسال', feeText(o.ship, o.fee)]].filter(Boolean)) { put(k, W - P - 180, y + 6, { s: 15, c: '#57534E' }); put(v, P, y + 6, { s: 16, w: 700, a: 'left', c }); y += 32; }
    rule(y - 8, true, W - P - 180); put('مبلغ کل', W - P - 180, y + 26, { w: 900, s: 18 }); put(toman(o.total), P, y + 28, { w: 900, s: 25, a: 'left', c: '#0F5C4D' }); y += 58; font(400, 14); for (const l of wrap(words(o.total) + ' تومان', W - 2 * P - 180)) { put(l, P, y, { s: 14, a: 'left', c: '#57534E' }); y += 23; }
    if (H) { const M = qrMatrix(verifyUrl(o)), z = 140 / M.length, qx = W - P - 146; x.fillStyle = '#18181B'; M.forEach((r, a) => r.forEach((v, b) => { if (v) x.fillRect(qx + b * z, y0 - 8 + a * z, z + .3, z + .3); })); } put('برای بررسی اسکن کنید', W - P - 76, y0 + 156, { s: 12.5, a: 'center', c: '#57534E' }); y = Math.max(y, y0 + 172);
    if (o.note) { font(400, 15); y += 14; for (const l of wrap('یادداشت: ' + o.note, W - 2 * P)) { put(l, W - P, y, { s: 15 }); y += 25; } }
    y += 14; rule(y, true); y += 28; put('رسید نمایشی؛ پرداختی انجام نشده است.', W - P, y, { s: 13, c: '#57534E' }); if (DB.settings.phone) put('تلفن: ' + fa(DB.settings.phone), P, y, { s: 13, a: 'left', c: '#57534E' }); return y + 34;
  }
  const H = Math.ceil(draw(0)); cv.width = W * S; cv.height = H * S; x = cv.getContext('2d'); x.scale(S, S); draw(H);
  return new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error('png')), 'image/png'));
}

/* ───────────── My orders, and the page a scanned QR opens ───────────── */
function ordersView() {
  const l = DB.orders.filter(o => o.mine);
  return h('section.page', null, h('h1', null, 'سفارش‌های من'), h('p.lead', null, 'رسیدهایی که با همین مرورگر گرفته‌اید اینجا می‌ماند.'), l.length ? h('ul.ol', null, l.map(o => h('li', null, h('div.oh', null, h('bdi.mono', null, o.id), h('span.stt.' + o.status, null, STATUS[o.status])), h('div.oi', null, o.items.slice(0, 4).map(i => pic(byId(i.id) || { ...i, img: '', colors: [], cat: '' }, i.name))), h('p', null, `${when(o.at)}، ${plural(o.items.reduce((s, i) => s + i.qty, 0))}`), h('b', null, toman(o.total)),
    h('div.oa', null, btn('دیدن رسید', 'rcpt', { class: 'pri', 'data-id': o.id }, 'receipt'), h('a.sec', { href: telegram(o).web, target: '_blank', rel: 'noopener noreferrer', 'data-a': 'tg-sent', 'data-id': o.id }, ic('send'), h('span', null, 'تلگرام')), btn('کپی متن', 'o-copy', { class: 'sec', 'data-id': o.id }, 'copy'), btn('سفارش دوباره', 'again', { class: 'sec', 'data-id': o.id }, 'repeat'))))) : h('div.empty', null, ic('receipt'), h('h3', null, 'هنوز رسیدی نگرفته‌اید'), h('p', null, 'بعد از اولین خرید، رسید و کد پیگیری اینجا دیده می‌شود.'), btn('دیدن محصولات', 'to-shop', { class: 'pri' })));
}
function verifyView(raw) {
  const p = raw.split('.'), good = p.length === 5 && sumcheck(p.slice(0, 4).join('.')) === p[4], here = good && DB.orders.find(o => o.id === 'NR-' + p[0]);
  api('GET', '/api/v1/receipts/verify', { quick: true, run: () => ({ status: good ? 200 : 422, data: { valid: good } }) });
  return h('section.page.vf', null, h('div.vic' + (good ? '' : '.no'), null, ic(good ? 'check' : 'warn')), h('h1', null, good ? 'مشخصات این رسید با کد آن می‌خواند' : 'این کد رسید درست نیست'), good ? h('dl.sums', null, sumRow('کد پیگیری', h('bdi.mono', null, 'NR-' + p[0])), sumRow('تاریخ صدور', dLong.format(parseInt(p[3], 36) * 6e4)), sumRow('تعداد کالا', num(p[2])), sumRow('مبلغ کل', toman(p[1]), '.t')) : h('p.lead', null, 'شاید لینک ناقص کپی شده یا عددی در آن تغییر کرده است. کد را دوباره از روی رسید اسکن کنید.'),
    h('p.hint', null, 'این بررسی فقط تغییر عددها را نشان می‌دهد. در نسخهٔ واقعی، سرور فروشگاه هر رسید را از روی سفارش ثبت‌شده تأیید می‌کند.'), h('div.hb', null, here && btn('دیدن کامل رسید', 'rcpt', { class: 'pri', 'data-id': here.id }, 'receipt'), btn('رفتن به فروشگاه', 'to-shop', { class: here ? 'sec' : 'pri' })));
}

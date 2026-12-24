/* ───────────── Admin: made for someone who only wants to add a photo and change a price ───────────── */
const PIN = '1234', UNLOCK = KEY + ':open';
const A = { tab: 'up', q: '', pct: null, was: true, undo: null, st: 'all', oq: '', queue: [] };
const TABS = { up: ['آپلود محصول', 'up'], price: ['قیمت و موجودی', 'edit'], ord: ['سفارش‌ها', 'receipt'], set: ['تنظیمات', 'gear'] };
const PRESET = [['کوچک، متوسط، بزرگ', 'سایز لباس'], ['۳۷، ۳۸، ۳۹، ۴۰، ۴۱', 'کفش زنانه'], ['۴۰، ۴۱، ۴۲، ۴۳، ۴۴', 'کفش مردانه']];
const blank = () => ({ id: '', name: '', cat: SEED.cats[0], price: 0, was: 0, stock: 1, on: true, colors: [], optLabel: 'سایز', opts: [], img: '', tag: 'new', desc: '', at: Date.now(), made: Date.now() });
let N = blank(), nInfo = '';
let openNow = false; try { openNow = sessionStorage.getItem(UNLOCK) === '1'; } catch { openNow = false; }
function adminView() {
  if (!openNow) return h('section.page.pin', null, h('div.vic', null, ic('lock')), h('h1', null, 'پنل مدیریت'), h('p.lead', null, 'برای دیدن پنل، رمز نمایشی را وارد کنید.'), h('p.demo', null, 'رمز نمایشی: ', h('b', null, '۱۲۳۴')), h('form', { 'data-f': 'pin', novalidate: true }, field('pin', 'رمز چهاررقمی', h('input', { id: 'pin', inputmode: 'numeric', autocomplete: 'off', maxlength: 4, dir: 'ltr' })), h('button.pri.big', { type: 'submit' }, 'ورود به پنل')), h('p.hint', null, 'این قفل فقط برای نمایش است. در سایت واقعی، ورود مدیر در سرور بررسی می‌شود.'));
  const today = dDay.format(Date.now()), td = DB.orders.filter(o => dDay.format(o.at) === today), out = DB.products.filter(p => !live(p)).length, few = DB.products.filter(p => live(p) && p.stock <= 3).length;
  return h('section.page.adm', null, h('div.ah', null, h('h1', null, 'پنل مدیریت'), btn('خروج', 'lock', { class: 'lnk' }, 'lock')),
    h('dl.kpi', null, [['سفارش امروز', num(td.length)], ['فروش امروز', toman(td.reduce((s, o) => s + o.total, 0))], ['رو به اتمام', plural(few)], ['ناموجود', plural(out)]].map(([a, b]) => h('div', null, h('dt', null, a), h('dd', null, b)))),
    h('div.tabs', { role: 'tablist', 'aria-label': 'بخش‌های پنل' }, Object.entries(TABS).map(([k, [t, i]]) => h('button', { type: 'button', role: 'tab', id: 'at-' + k, 'data-a': 'atab', 'data-t': k, 'aria-selected': String(A.tab === k), 'aria-controls': 'apanel', tabindex: A.tab === k ? 0 : -1 }, ic(i), h('span', null, t)))),
    h('div', { id: 'apanel', role: 'tabpanel', 'aria-labelledby': 'at-' + A.tab }, { up: upTab, price: priceTab, ord: ordTab, set: setTab }[A.tab]()));
}
const paintAdmin = () => { if (route().v === 'admin') { swap($('#view-root'), adminView()); if (openNow && A.tab === 'up') syncForm(); } };
const moneyInput = (id, v, p = {}) => h('input', { id, inputmode: 'numeric', autocomplete: 'off', 'data-money': '', value: v ? num(v) : '', ...p });

function upTab() {
  return h('form.up', { 'data-f': 'product', novalidate: true, id: 'upform' },
    h('div.uf', null,
      h('div.dz' + (N.img ? '.has' : ''), { id: 'dz' }, h('input', { id: 'file', type: 'file', accept: 'image/*', multiple: true, class: 'sr', 'aria-describedby': 'dzh' }), h('label', { for: 'file' }, ic('image'), h('b', null, N.img ? 'عوض کردن عکس' : 'عکس محصول را اینجا بیندازید'), h('span', null, N.img ? '' : 'یا بزنید تا از گالری یا دوربین انتخاب کنید')), h('p.hint', { id: 'dzh', 'aria-live': 'polite' }, nInfo || 'هر عکسی تا ۱۲ مگابایت. خودش سبک و آمادهٔ سایت می‌شود.')),
      A.queue.length > 0 && h('p.queue', null, ic('image'), `${num(A.queue.length)} عکس دیگر در صف است و بعد از انتشار این محصول باز می‌شود.`),
      field('n-name', 'نام محصول', h('input', { id: 'n-name', 'data-n': 'name', value: N.name, maxlength: 80, placeholder: 'مثلاً کیف دوشی چرم' })),
      h('div.g2', null, field('n-price', 'قیمت امروز (تومان)', moneyInput('n-price', N.price, { 'data-n': 'price' }), { hint: ' ' }), field('n-was', 'قیمت قبل از تخفیف', moneyInput('n-was', N.was, { 'data-n': 'was' }), { opt: true, hint: ' ' })),
      h('div.g2', null, field('n-cat', 'دسته', h('select', { id: 'n-cat', 'data-n': 'cat' }, SEED.cats.map(c => h('option', { value: c, selected: N.cat === c }, c)))), field('n-stock', 'تعداد موجود', h('input', { id: 'n-stock', 'data-n': 'stock', inputmode: 'numeric', autocomplete: 'off', value: fa(N.stock) }))),
      h('fieldset.opt', null, h('legend', null, 'رنگ‌ها ', h('small', null, '(دلخواه)')), h('div', null, Object.entries(COLORS).map(([c, x]) => h('label.sw2', null, h('input', { type: 'checkbox', value: c, checked: N.colors.includes(c), 'data-i': 'n-color', 'data-k': 'nc' + c }), h('i', { style: { '--c': x } }), h('span', null, c))))),
      field('n-opts', 'سایز یا مدل', h('input', { id: 'n-opts', 'data-n': 'opts', value: N.opts.join('، '), placeholder: 'با ویرگول جدا کنید' }), { opt: true }), h('div.quick', null, PRESET.map(([v, t]) => btn(t, 'preset', { class: 'chipb', 'data-v': v }))),
      h('div.g2', null, field('n-tag', 'برچسب', h('select', { id: 'n-tag', 'data-n': 'tag' }, Object.entries(TAGS).map(([k, t]) => h('option', { value: k, selected: N.tag === k }, t)))), h('div')),
      field('n-desc', 'توضیح کوتاه', h('textarea', { id: 'n-desc', 'data-n': 'desc', rows: 3, maxlength: 400, value: N.desc }), { opt: true })),
    h('div.pv', null, h('h2', null, 'مشتری این را می‌بیند'), h('div', { id: 'pv' }), h('button.pri.big', { type: 'submit' }, ic('check'), h('span', null, N.id ? 'ذخیرهٔ تغییرات' : 'انتشار فوری در فروشگاه')), (N.id || N.name || N.img) && btn(N.id ? 'انصراف از ویرایش' : 'پاک کردن فرم', 'n-clear', { class: 'lnk' })));
}
function syncForm() {
  if (!$('#pv')) return; $('#pv').replaceChildren(card({ ...N, name: N.name || 'نام محصول', at: Date.now() }, true));
  $('#n-price-h').textContent = N.price ? words(N.price) + ' تومان' : 'عدد را بنویسید؛ به حروف هم نشان داده می‌شود.'; $('#n-was-h').textContent = N.was ? N.was > N.price ? `${fa(off(N))}٪ تخفیف نشان داده می‌شود.` : 'باید بیشتر از قیمت امروز باشد.' : 'اگر تخفیف ندارد خالی بگذارید.';
}
async function usePhotos(files) {
  const all = [...files]; if (!all.length) return; const [first, ...rest] = all; const hint = $('#dzh'); $('#dz')?.classList.add('busy'); if (hint) hint.textContent = 'در حال آماده‌سازی عکس…';
  const r = await takePhoto(first); $('#dz')?.classList.remove('busy');
  if (!r.ok) { nInfo = r.msg; paintAdmin(); $('#dz')?.classList.add('bad'); toast(r.msg, { bad: true }); if (rest.length) A.queue.push(...rest); return; }
  A.queue.push(...rest.slice(0, 30)); N.img = r.url; nInfo = `حجم عکس از ${bytes(r.before)} به ${bytes(r.after)} رسید (${num(r.w)} در ${num(r.h)} نقطه).`; if (!N.name) N.name = '';
  if (route().v !== 'admin' || A.tab !== 'up') { A.tab = 'up'; location.hash = 'admin'; } paintAdmin(); if (!N.name) $('#n-name')?.focus();
}
async function publish() {
  const e = {}; if (norm(N.name).length < 2) e.name = 'نام محصول را بنویسید.'; if (N.price < 1000) e.price = 'قیمت را به تومان بنویسید (حداقل هزار تومان).'; if (N.was && N.was <= N.price) e.was = 'قیمت قبلی باید از قیمت امروز بیشتر باشد.';
  ['name', 'price', 'was'].forEach(k => fieldError('n-' + k, e[k])); const first = Object.keys(e)[0]; if (first) return $('#n-' + first).focus();
  const edit = !!N.id, before = clone(DB), id = N.id || String(Math.max(100, ...DB.products.map(p => +p.id)) + 1), old = byId(id), p = cleanProduct({ ...N, id, on: N.stock > 0, at: old && old.price === N.price ? old.at : Date.now(), made: old ? old.made : Date.now(), optLabel: N.opts.length ? N.optLabel || 'سایز' : '' });
  const r = await api(edit ? 'PATCH' : 'POST', '/api/v1/admin/products' + (edit ? '/' + id : ''), { key: 'prd-' + rid(8), body: { ...p, image: p.img, img: undefined }, run() { if (edit) DB.products[DB.products.findIndex(x => x.id === id)] = p; else DB.products.unshift(p); if (save()) return { status: edit ? 200 : 201, data: { id } }; DB = before; save(); return { status: 507, data: { error: 'storage_full' } }; } });
  if (!r.ok) return toast(MSG[507], { bad: true });
  N = blank(); nInfo = ''; if (edit) A.tab = 'price'; paintAll(); toast(edit ? `«${p.name}» ذخیره شد.` : `«${p.name}» همین حالا در فروشگاه است.`, { undo: () => { DB = before; save(); paintAll(); } });
  if (A.queue.length) usePhotos(A.queue.splice(0));
}
const round10 = n => Math.max(10000, Math.round(n / 10000) * 10000);
const bulk = (p, pct) => round10(p.price * (100 + pct) / 100);
function priceTab() {
  const l = DB.products.filter(p => matches(p, A.q)), d = A.pct;
  return h('div.pt', null,
    h('div.tools', null, h('div.find', null, ic('search'), h('input', { id: 'aq', type: 'search', value: A.q, 'aria-label': 'جستجو در محصولات', placeholder: 'نام یا کد کالا', autocomplete: 'off' })), btn('کپی لیست قیمت امروز', 'list-copy', { class: 'sec' }, 'copy')),
    h('div.bulk' + (d ? '.on' : ''), null, h('b', null, 'تغییر گروهی قیمت'), h('div.quick', null, [5, 10, -5].map(n => h('button.chipb', { type: 'button', 'data-a': 'pct', 'data-v': n, 'data-k': 'pct' + n, 'aria-pressed': String(d === n) }, h('bdi', null, `${n > 0 ? '+' : '−'}${fa(Math.abs(n))}٪`))), h('label.pin2', null, h('span.sr', null, 'درصد دلخواه، بین منفی ۵۰ و ۱۰۰'), h('input', { id: 'pctx', dir: 'ltr', autocomplete: 'off', placeholder: 'درصد دلخواه', value: d && ![5, 10, -5].includes(d) ? fa(d).replace('-', '−') : '' }))),
      d ? h('div.bc', null, h('p', null, `قیمت جدید هر کالا کنار قیمت فعلی نوشته شده و به ۱۰٬۰۰۰ تومان گرد شده است.`), d < 0 && h('label.sw', null, h('input', { type: 'checkbox', role: 'switch', checked: A.was, id: 'keepwas' }), h('i'), h('span', null, 'قیمت فعلی را خط‌خورده نشان بده')), btn(`تأیید و اعمال روی همه (${plural(DB.products.length)})`, 'bulk-go', { class: 'pri', 'data-k': 'bgo' }, 'check'), btn('انصراف', 'pct', { class: 'sec', 'data-v': 0, 'data-k': 'bno' })) : A.undo ? btn('بازگردانی آخرین تغییر گروهی', 'bulk-undo', { class: 'sec', 'data-k': 'bundo' }, 'undo') : h('p.hint', null, 'اول پیش‌نمایش می‌بینید، بعد تأیید می‌کنید.')),
    h('p.hint', null, 'روی هر قیمت بزنید، عدد تازه را بنویسید و کلید ورود را بزنید. همان لحظه در فروشگاه عوض می‌شود.'),
    h('table.pl', null, h('thead', null, h('tr', null, ['کالا', 'قیمت (تومان)', 'تعداد', 'وضعیت', 'کارها'].map(t => h('th', { scope: 'col' }, t)))), h('tbody', null, l.map(p => h('tr', { 'data-id': p.id }, h('td.pn', null, h('div', null, pic(p, ''), h('div', null, h('b', null, p.name), h('small', null, `کد ${fa(p.id)}، ${when(p.at)}`)))),
      h('td.pp', null, moneyInput('p-' + p.id, p.price, { 'data-price': p.id, 'aria-label': 'قیمت ' + p.name }), d ? h('p.nw', null, ic(d > 0 ? 'up' : 'down'), h('b', null, num(bulk(p, d)))) : off(p) > 0 && h('p.ow', null, h('s', null, num(p.was)), ` ${fa(off(p))}٪ تخفیف`)),
      h('td.ps', null, h('input', { id: 's-' + p.id, inputmode: 'numeric', autocomplete: 'off', 'data-stock': p.id, value: fa(p.stock), 'aria-label': 'تعداد موجود ' + p.name })), h('td.pw', null, h('label.sw', null, h('input', { type: 'checkbox', role: 'switch', checked: live(p), 'data-on': p.id, 'data-k': 'on' + p.id, 'aria-label': 'موجود بودن ' + p.name }), h('i'), h('span', null, live(p) ? 'موجود' : 'ناموجود'))),
      h('td.pa', null, iconBtn('کپی متن پست تلگرام برای ' + p.name, 'post-copy', 'send', { 'data-id': p.id, 'data-k': 'pc' + p.id }), iconBtn('ویرایش ' + p.name, 'p-edit', 'edit', { 'data-id': p.id, 'data-k': 'pe' + p.id }), iconBtn('حذف ' + p.name, 'p-del', 'trash', { 'data-id': p.id, 'data-k': 'pd' + p.id })))))),
    !l.length && h('p.empty', null, 'کالایی با این نام پیدا نشد.'));
}
async function patch(id, change, what) {
  const p = byId(id), old = clone(p); if (!p) return; if (Object.keys(change).every(k => p[k] === change[k])) return paintAdmin();
  const r = await api('PATCH', `/api/v1/admin/products/${id}/${what}`, { key: `${what}-${id}-${rid(6)}`, body: change, run() { if ('price' in change && change.price < 1000) return { status: 422, data: { error: 'validation', fields: ['price'] } }; const q = byId(id); if (!q) return { status: 404 }; Object.assign(q, change); if ('price' in change) { q.at = Date.now(); if (q.was <= q.price) q.was = 0; } save(); return { status: 200, data: { id, ...change } }; } });
  if (!r.ok) { paintAdmin(); return toast('قیمت باید بیشتر از هزار تومان باشد. قیمت قبلی سر جایش ماند.', { bad: true }); }
  paintAll(); $(`tr[data-id="${id}"]`)?.classList.add('flash'); toast(what === 'price' ? `قیمت «${p.name}» شد ${toman(change.price)}.` : `«${p.name}»: ${live(p) ? num(p.stock) + ' عدد موجود' : 'ناموجود'}`, { undo: () => { Object.assign(byId(id) || {}, old); save(); paintAll(); } });
}
const listText = () => [`لیست قیمت ${DB.settings.name}`, dLong.format(Date.now()), ...SEED.cats.flatMap(c => { const l = DB.products.filter(p => p.cat === c && live(p)); return l.length ? ['', c + ':', ...l.map(p => `• ${p.name}: ${toman(p.price)}${off(p) ? ` (${fa(off(p))}٪ تخفیف)` : ''}`)] : []; })].join('\n');
const productUrl = p => (/^http/.test(location.protocol) ? location.origin + location.pathname + location.search : PUBLIC) + '#p-' + p.id;
const postText = p => [p.name, '', p.desc, '', p.colors.length && 'رنگ: ' + p.colors.join('، '), p.opts.length && `${p.optLabel}: ${p.opts.join('، ')}`, `قیمت امروز: ${toman(p.price)}`, off(p) && `قیمت قبلی: ${toman(p.was)} (${fa(off(p))}٪ تخفیف)`, `کد کالا: ${fa(p.id)}`, '', 'سفارش و رسید فوری:', productUrl(p)].filter(x => x !== 0 && x !== false).join('\n');

const shownOrders = () => DB.orders.filter(o => (A.st === 'all' || o.status === A.st) && norm([o.id, o.name, o.mobile].join(' ')).includes(norm(A.oq)));
function ordTab() {
  const l = shownOrders();
  return h('div', null, h('div.tools', null, h('div.find', null, ic('search'), h('input', { id: 'oq', type: 'search', value: A.oq, 'aria-label': 'جستجو در سفارش‌ها', placeholder: 'کد، نام یا موبایل', autocomplete: 'off' })), btn('خروجی اکسل', 'csv', { class: 'sec' }, 'down')),
    h('div.pills', { role: 'group', 'aria-label': 'وضعیت سفارش' }, [['all', 'همه'], ...Object.entries(STATUS)].map(([k, t]) => h('button.pill', { type: 'button', 'data-a': 'ost', 'data-v': k, 'data-k': 'ost' + k, 'aria-pressed': String(A.st === k) }, t, h('small', null, num(k === 'all' ? DB.orders.length : DB.orders.filter(o => o.status === k).length))))),
    l.length ? h('ul.ol.adl', null, l.map(o => h('li', null, h('div.oh', null, h('bdi.mono', null, o.id), o.sample && h('span.stt.smp', null, 'نمونه')), h('p', null, h('b', null, o.name), h('bdi', { dir: 'ltr' }, fa(o.mobile))), h('p', null, `${when(o.at)}، ${getBy(o)}`), h('b', null, toman(o.total)), h('div.oa', null, h('label.sel', null, h('span.sr', null, 'وضعیت ' + o.id), h('select.' + o.status, { 'data-ost': o.id, 'data-k': 'sel' + o.id }, Object.entries(STATUS).map(([k, t]) => h('option', { value: k, selected: k === o.status }, t)))), btn('رسید', 'rcpt', { class: 'sec', 'data-id': o.id, 'data-k': 'or' + o.id }, 'receipt'))))) : h('div.empty', null, ic('receipt'), h('h3', null, 'سفارشی در این بخش نیست')));
}
const csvOrders = () => csvText([['کد پیگیری', 'تاریخ', 'ساعت', 'نام', 'موبایل', 'شهر', 'روش دریافت', 'اقلام', 'جمع کالاها', 'تخفیف', 'ارسال', 'مبلغ کل', 'وضعیت', 'یادداشت'], ...shownOrders().map(o => [o.id, dLong.format(o.at), dTime.format(o.at), o.name, o.mobile.replace(/^(\d{4})(\d{3})/, '$1 $2 '), o.city, SHIP[o.ship][0], o.items.map(i => `${i.name}${variant(i) ? ` (${variant(i)})` : ''} × ${i.qty}`).join(' | '), o.sub, o.off, o.fee ?? 'هماهنگی در تلگرام', o.total, STATUS[o.status], o.note])]);
function setTab() {
  const s = DB.settings, used = store.size(), pct = Math.min(100, Math.round(used / 5e6 * 100));
  return h('div.sets', null, h('form.panel', { 'data-f': 'settings', novalidate: true }, h('h2', null, 'مشخصات فروشگاه'), field('s-name', 'نام فروشگاه', h('input', { id: 's-name', value: s.name, maxlength: 40 })), field('s-tg', 'آیدی تلگرام', h('input', { id: 's-tg', value: s.tg && '@' + s.tg, dir: 'ltr', autocomplete: 'off', placeholder: '@yourshop' }), { hint: 'رسید مشتری مستقیم به این آیدی می‌رود. اگر خالی باشد، مشتری خودش مخاطب را انتخاب می‌کند.' }), field('s-phone', 'شماره تماس', h('input', { id: 's-phone', value: fa(s.phone), inputmode: 'tel', dir: 'ltr', autocomplete: 'off' }), { opt: true }),
    h('div.g2', null, field('s-post', 'هزینهٔ پست (تومان)', moneyInput('s-post', s.post), { hint: 'خالی یعنی هماهنگی در تلگرام' }), field('s-courier', 'هزینهٔ پیک (تومان)', moneyInput('s-courier', s.courier), { hint: 'خالی یعنی هماهنگی در تلگرام' })), field('s-ann', 'نوشتهٔ بالای سایت', h('input', { id: 's-ann', value: s.announce, maxlength: 140 })), h('button.pri', { type: 'submit' }, 'ذخیرهٔ تنظیمات')),
    h('div.panel', null, h('h2', null, 'پشتیبان'), h('p.hint', null, 'همهٔ محصولات، عکس‌ها، سفارش‌ها و تنظیمات در یک فایل.'), h('div.bk', null, btn('دانلود فایل پشتیبان', 'json', { class: 'sec' }, 'down'), h('label.sec', { for: 'jf' }, ic('up'), h('span', null, 'بازیابی از فایل')), h('input.sr', { id: 'jf', type: 'file', accept: '.json,application/json' }), btn('بازنشانی داده‌های نمونه', 'reset', { class: 'sec danger' }, 'repeat')),
      h('div.meter', null, h('p', null, 'حافظهٔ مصرف‌شده در مرورگر: ', h('b', null, bytes(used))), h('div', { role: 'progressbar', 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': 'حافظهٔ مصرف‌شده' }, h('i', { style: { width: Math.max(1, pct) + '%' } }))),
      h('h2', null, 'نوع فروشگاه نمونه'), h('p.hint', null, 'همین سایت با کالای دیگر. داده‌های هر نمونه جدا می‌ماند.'), h('div.bk', null, [['', 'پوشاک و کیف'], ['game', 'کنسول و بازی']].map(([k, t]) => h('a.sec' + ((SAMPLE === 'game') === (k === 'game') ? '.cur' : ''), { href: location.pathname + (k ? '?sample=' + k : ''), 'aria-current': (SAMPLE === 'game') === (k === 'game') ? 'true' : null }, t)))));
}
async function restore(file) {
  const before = clone(DB); let d = null; if (file.size < 12e6) try { d = readDb(JSON.parse(await file.text())); } catch { d = null; }
  const r = await api('POST', '/api/v1/admin/restore', { body: { filename: str(file.name, 60), size: file.size }, run() { if (!d || !d.products.length) return { status: 422, data: { error: 'invalid_backup' } }; DB = d; if (save()) return { status: 200, data: { products: d.products.length, orders: d.orders.length } }; DB = before; save(); return { status: 507 }; } });
  if (!r.ok) return toast(r.status === 507 ? MSG[507] : 'این فایل پشتیبان معتبر نیست. چیزی تغییر نکرد.', { bad: true }); paintAll(); toast(`${plural(d.products.length)} و ${num(d.orders.length)} سفارش بازیابی شد.`, { undo: () => { DB = before; save(); paintAll(); } });
}

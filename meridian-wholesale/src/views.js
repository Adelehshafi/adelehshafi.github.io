/* ───────────── SHELL ───────────── */
const VIEWS = {
  matrix: ['Order matrix', 'جدول سفارش'], analytics: ['Analytics', 'تحلیل خرید'], approvals: ['Approvals', 'تأییدها'], orders: ['Orders', 'سفارش‌ها'],
  templates: ['Templates', 'قالب‌ها'], rfq: ['RFQ desk', 'استعلام قیمت'], credit: ['Credit & audit', 'اعتبار و گزارش'],
};
const view = () => VIEWS[location.hash.slice(1)] ? location.hash.slice(1) : 'matrix';
const ST = { pending: ['Pending approval', 'در انتظار تأیید', 'warn'], confirmed: ['Confirmed', 'تأییدشده', 'pos'], shipped: ['Shipped', 'ارسال‌شده', 'acc'], delivered: ['Delivered', 'تحویل‌شده', 'mut'], rejected: ['Rejected', 'ردشده', 'neg'] };
const TERMS = { net: r => L(`Net-${ROLES[r].net || 30} credit line`, `خط اعتباری ${toFa(ROLES[r].net || 30)} روزه`), wire: () => L('Bank wire, official invoice', 'حوالهٔ بانکی با فاکتور رسمی'), instant: () => L('Instant demo settlement', 'تسویهٔ فوری نمایشی') };
const pill = st => h`<span class="pill ${ST[st][2]}">${L(ST[st])}</span>`;
const opts = (list, on) => list.map(([v, n]) => h`<option value="${v}"${v === String(on) ? new Raw(' selected') : ''}>${n}</option>`);
const btn = (a, label, x = {}) => h`<button type="button" class="btn ${x.c || ''}" data-a="${a}"${new Raw(Object.entries(x.d || {}).map(([k, v]) => ` data-${k}="${escapeHtml(v)}"`).join(''))}${x.id ? h` id="${x.id}"` : ''}${x.aria ? h` aria-label="${x.aria}" title="${x.aria}"` : ''}${x.off ? new Raw(' disabled') : ''}>${x.i ? ic(x.i) : ''}${label ? h`<span>${label}</span>` : ''}</button>`;
const SEP = () => L(', ', '، ');
const orgName = r => L(ORG[r]);

function paintShell() {
  document.documentElement.lang = S.lang; document.documentElement.dir = fa() ? 'rtl' : 'ltr'; document.documentElement.dataset.theme = S.theme;
  $('meta[name=theme-color]').content = S.theme === 'dark' ? '#0E1013' : '#F6F5F1';
  $('meta[name=description]').content = L('Interactive B2B wholesale demo: tabular ordering, tiered pricing, approvals, credit and freight, in English and Persian.', 'نمونهٔ تعاملی فروش عمده: سفارش جدولی، قیمت پلکانی، تأیید سفارش، اعتبار و حمل، به فارسی و انگلیسی.');
  $('#skip').textContent = L('Skip to content', 'رفتن به محتوا');
  paint($('#banner'), S.banner ? h`<p><b>${L('Client-side interactive demo.', 'نمونهٔ تعاملی سمت مرورگر.')}</b> ${L('Orders, approvals, prices and logs are saved in this browser only. No payment, ERP or server is connected, and every company here is fictional.', 'سفارش‌ها، تأییدها، قیمت‌ها و گزارش‌ها فقط در همین مرورگر ذخیره می‌شوند. هیچ پرداخت، نرم‌افزار حسابداری یا سروری وصل نیست و همهٔ شرکت‌ها فرضی‌اند.')}</p>${btn('banner', '', { c: 'icon', i: 'x', aria: L('Dismiss notice', 'بستن پیام') })}` : h``);
  $('#banner').hidden = !S.banner; $('#banner').setAttribute('aria-label', L('About this demo', 'دربارهٔ این نمونه')); $('#dock').setAttribute('aria-label', L('Status', 'وضعیت'));
  const wait = S.orders.filter(o => o.st === 'pending').length;
  paint($('#top'), h`<a class="brand" href="#matrix" aria-label="${L('Meridian Wholesale, order matrix', 'مریدین هولسِیل، جدول سفارش')}"><svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="14.500"/><path d="M16 1.500v29M16 1.500c-9 7-9 22 0 29M16 1.500c9 7 9 22 0 29"/><path class="m" d="M7 23V10l9 9 9-9v13"/></svg><span><b>${L('Meridian', 'مریدین')}</b> <i>${L('Wholesale', 'هولسِیل')}</i></span></a>
    <button type="button" class="find" data-a="palette" aria-label="${L('Open command palette', 'باز کردن پالت فرمان')}">${ic('search')}<span>${L('Search products, orders, actions', 'جستجوی کالا، سفارش و فرمان')}</span><kbd>${/Mac|iP/.test(navigator.platform) ? '⌘K' : 'Ctrl K'}</kbd></button>
    <div class="tools">
      ${btn('tour', L('Quick tour', 'تور سریع'), { c: 'ghost', i: 'play', id: 'tourbtn' })}
      <label class="sel"><span class="sr">${L('Currency', 'واحد پول')}</span><select id="cur" data-c="cur">${opts(fa() ? [['IRT', 'تومان'], ['USD', 'دلار']] : [['USD', 'USD $'], ['EUR', 'EUR €'], ['GBP', 'GBP £']], cur())}</select></label>
      <div class="seg lang" role="group" aria-label="${L('Language', 'زبان')}"><button type="button" data-a="lang" data-v="en" lang="en" aria-label="English" aria-pressed="${on(!fa())}">EN</button><button type="button" data-a="lang" data-v="fa" aria-label="${L('Persian', 'فارسی')}" aria-pressed="${on(fa())}">FA</button></div>
      ${btn('theme', '', { c: 'icon', i: S.theme === 'dark' ? 'sun' : 'moon', id: 'theme', aria: S.theme === 'dark' ? L('Switch to light theme', 'تم روشن') : L('Switch to dark theme', 'تم تیره') })}
      <button type="button" class="btn pri" id="cartbtn" data-a="cart">${ic('box')}<span>${L('Review order', 'بررسی سفارش')}</span><b class="cnt" data-t="lines"></b></button>
    </div>`);
  paint($('#nav'), h`${Object.entries(VIEWS).map(([k, n]) => h`<a href="#${k}"${k === view() ? new Raw(' aria-current="page"') : ''}>${L(n)}${k === 'approvals' && wait ? h`<b class="cnt" aria-label="${L(`${wait} pending`, `${toFa(wait)} مورد در انتظار`)}">${num(wait)}</b>` : ''}</a>`)}`);
  $('#nav').setAttribute('aria-label', L('Workspace', 'بخش‌ها'));
  paint($('#foot'), h`<p><b>${L('Meridian Wholesale', 'مریدین هولسِیل')}</b> ${L('is a portfolio concept. Companies, products, prices and rates are samples.', 'یک طرح نمونه‌کار است. شرکت‌ها، کالاها، قیمت‌ها و نرخ‌ها نمونه‌اند.')}</p><p><a href="https://adelehshafi.github.io/${L('', '?lang=fa')}">${L('Designed and built by Mohammad Rahimi', 'طراحی و ساخت: محمد رحیمی')}</a></p>`);
  paintDock();
}
function paintDock() {
  paint($('#dock'), h`<div class="strip"><span class="hint"><i class="dot"></i><span data-t="saved">${saveOk ? L('Saved in this browser', 'در همین مرورگر ذخیره شد') : L('Storage is off, changes last until you close the tab', 'ذخیره‌سازی خاموش است؛ تغییرات تا بستن صفحه می‌مانند')}</span><span class="keys"><kbd>/</kbd> ${L('search', 'جستجو')} <kbd>↑↓←→</kbd> ${L('move between quantities', 'جابه‌جایی بین تعدادها')} <kbd>${/Mac|iP/.test(navigator.platform) ? '⌘K' : 'Ctrl K'}</kbd> ${L('commands', 'فرمان‌ها')}</span></span>
    <button type="button" id="insp" data-a="insp" aria-label="${L('System and security inspector', 'بازرسی سیستم و امنیت')}"><bdi class="mono">&gt;_</bdi> ${L('Inspector', 'بازرسی')}<b class="cnt" data-t="trace">${num(Server.log.length)}</b></button></div>
    <div class="mbar"><span><small>${L('Estimated total', 'جمع تخمینی')}</small><b data-t="total"></b></span><button type="button" class="btn pri" data-a="cart">${ic('box')}<span>${L('Review order', 'بررسی سفارش')}</span><b class="cnt" data-t="lines"></b></button></div>`);
}

/* Partner context: role, credit and headline figures. */
function paintCtx() {
  const c = credit(S.role, conv), g = S.role === 'guest', w = x => c.limit ? Math.min(100, x / c.limit * 100).toFixed(2) + '%' : '0%', over = c.free < 0;
  const u = Math.min(c.used, c.limit), p = Math.min(c.pending, c.limit - u), d = Math.min(c.draft, c.limit - u - p);
  paint($('#ctx'), h`<fieldset class="roles"><legend>${L('Sign in as', 'ورود با نقش')}</legend><div>${Object.entries(ROLES).map(([k, r]) => h`<label><input type="radio" name="role" id="role-${k}" data-c="role" value="${k}"${k === S.role ? new Raw(' checked') : ''}><span><b>${L(r.n)}</b><small>${L(r.s)}</small></span></label>`)}</div></fieldset>
    <section class="credit" aria-label="${L('Credit line', 'خط اعتباری')}">${g ? h`<div class="row"><h2>${L('No credit line', 'بدون خط اعتباری')}</h2></div><p class="mut">${L('Guests see list prices. Choose a partner role to unlock wholesale tiers and ordering.', 'مهمان فقط قیمت مصرف‌کننده را می‌بیند. برای قیمت عمده و ثبت سفارش یک نقش همکار انتخاب کنید.')}</p>` : h`
      <div class="row"><h2>${orgName(S.role)}</h2><span class="${over ? 'neg' : ''}">${over ? L('Over the limit by', 'بیش از سقف:') : L('Available', 'مانده')} <b class="n">${money(Math.abs(c.free))}</b> <span class="mut">${L('of', 'از')} ${money(c.limit)}</span></span></div>
      <div class="bar" role="img" aria-label="${L(`Invoiced ${money(c.used)}, pending ${money(c.pending)}, this draft ${money(c.draft)}, limit ${money(c.limit)}`, `فاکتورشده ${money(c.used)}، در انتظار ${money(c.pending)}، این سفارش ${money(c.draft)}، سقف ${money(c.limit)}`)}"><i class="u" style="width:${w(u)}"></i><i class="p" style="width:${w(p)}"></i><i class="d${over ? ' over' : ''}" style="width:${w(d)}"></i></div>
      <ul class="key"><li class="u">${L('Invoiced', 'فاکتورشده')} <b class="n">${money(c.used)}</b></li><li class="p">${L('Pending', 'در انتظار')} <b class="n">${money(c.pending)}</b></li><li class="d">${L('This draft', 'این سفارش')} <b class="n">${money(c.draft)}</b></li></ul>
      ${over ? h`<p class="alert neg">${ic('warn')}<span>${L('Credit checkout is blocked until the draft fits the line.', 'تا وقتی سفارش در سقف جا نشود، خرید اعتباری بسته است.')}</span>${btn('terms', L('Pay by wire instead', 'پرداخت با حواله'), { c: 'sm', d: { v: 'wire' } })}</p>` : ''}`}</section>`);
}
function paintKpi() {
  const l = linesOf(), t = totals(l, S.draft), k = (a, b, c = '') => h`<div><dt>${a}</dt><dd>${b}</dd>${c ? h`<dd class="s">${c}</dd>` : ''}</div>`;
  paint($('#kpi'), h`${k(L('Active SKUs', 'کالای فعال'), num(SKUS.length), L(`${P.length} products`, `${toFa(P.length)} محصول`))}${k(L('Draft lines', 'ردیف سفارش'), num(l.length), L(`${num(t.units)} units`, `${num(t.units)} عدد`))}${k(L('Net wholesale total', 'جمع خالص عمده'), moneyK(t.net), L('before freight', 'بدون حمل'))}${k(L('Volume savings', 'صرفه‌جویی پلکانی'), h`<span class="pos">${moneyK(t.saved)}</span>`, t.base ? pct(Math.round(t.saved * 10000 / t.base), 1) : pct(0))}${k(L('Retail gross margin', 'حاشیهٔ سود خرده‌فروشی'), pct(t.margin, 1), L('at list price', 'با قیمت مصرف‌کننده'))}${k(L('Gross weight', 'وزن ناخالص'), h`${num(t.g / 1000, 1)} <span class="u">${L('kg', 'کیلوگرم')}</span>`)}${k(L('Cube', 'حجم'), h`${num(t.cc / 1e6, 3)} <span class="u">${L('m³', 'مترمکعب')}</span>`)}`);
}

/* ───────────── MATRIX ───────────── */
const productName = v => L(v.p.n) + (v.p.v.length > 1 ? L(', ', '، ') + L(v.n) : '');
function visible() {
  const f = S.f, q = latin(f.q).trim().toLowerCase().replace(/ي/g, 'ی').replace(/ك/g, 'ک');
  const hit = v => (!q || q.split(/\s+/).every(w => [v.sku, v.ean, ...v.p.n, ...v.n, ...BRANDS[v.p.br], ...CATS[v.p.cat]].some(s => latin(s).toLowerCase().includes(w)))) && (f.stock === 'all' || stockState(v) === f.stock) && (!f.ordered || S.cart[v.sku]);
  const narrow = q || f.stock !== 'all' || f.ordered, out = [];
  for (const p of P) { if (f.cat >= 0 && p.cat !== f.cat) continue; const m = p.v.filter(hit); if (m.length) out.push({ p, rows: narrow ? m : S.open.includes(p.id) ? p.v : p.v.filter((v, j) => !j || S.cart[v.sku]) }); }
  const by = { sku: r => r.p.id, price: r => priceFor(r.rows[0], 0, 0, S.role).unit, margin: r => -margin(lineOf(r.rows[0].sku)), stock: r => -r.rows.reduce((n, v) => n + stockAll(v), 0) }[f.sort];
  return by ? out.sort((a, b) => by(a) < by(b) ? -1 : by(a) > by(b) ? 1 : 0) : out;
}
const margin = l => Math.round((l.list - l.unit) * 10000 / l.list);
const colMoney = () => fa() ? h` <small>(${curName()})</small>` : '';
function viewMatrix() {
  const f = S.f;
  return h`<div class="mx"><section class="sheet" aria-labelledby="h-matrix">
    <div class="head"><h1 id="h-matrix">${L('Order matrix', 'جدول سفارش')}</h1><div class="acts">${btn('import', L('Paste from Excel', 'چسباندن از اکسل'), { i: 'paste', id: 'b-import' })}${btn('csv-draft', L('Export CSV', 'خروجی CSV'), { i: 'dl' })}${btn('tpl-save', L('Save as template', 'ذخیرهٔ قالب'), { i: 'save' })}</div></div>
    <div class="filters"><label class="q">${ic('search')}<span class="sr">${L('Search the matrix', 'جستجو در جدول')}</span><input id="q" type="search" data-i="q" value="${f.q}" placeholder="${L('SKU, name, brand or barcode', 'کد، نام، برند یا بارکد')}" autocomplete="off"></label>
      <label class="sel"><span class="sr">${L('Stock', 'موجودی')}</span><select id="f-stock" data-c="stock">${opts([['all', L('Any stock', 'همهٔ موجودی‌ها')], ['in', L('In stock', 'موجود')], ['low', L('Low stock', 'رو به اتمام')], ['pre', L('Pre-order', 'پیش‌خرید')]], f.stock)}</select></label>
      <label class="sel"><span class="sr">${L('Sort by', 'مرتب‌سازی')}</span><select id="f-sort" data-c="sort">${opts([['cat', L('By category', 'بر اساس دسته')], ['sku', L('SKU', 'کد کالا')], ['price', L('Unit price, low first', 'ارزان‌ترین')], ['margin', L('Margin, high first', 'بیشترین حاشیهٔ سود')], ['stock', L('Stock, high first', 'بیشترین موجودی')]], f.sort)}</select></label>
      <label class="tog"><input type="checkbox" id="f-ord" data-c="ordered"${f.ordered ? new Raw(' checked') : ''}><i></i><span>${L('Ordered only', 'فقط سفارش‌داده‌ها')}</span></label></div>
    <div class="chips" role="group" aria-label="${L('Category', 'دسته')}">${[L('All', 'همه'), ...CATS.map(c => L(c))].map((n, i) => h`<button type="button" data-a="cat" data-v="${i - 1}" aria-pressed="${on(f.cat === i - 1)}">${n}</button>`)}</div>
    <div id="grid"></div></section>
    <aside id="rail" aria-label="${L('Freight and totals', 'حمل و جمع سفارش')}"></aside></div>`;
}
function paintGrid() {
  if (!$('#grid')) return;
  const list = visible(), bands = S.f.sort === 'cat'; let c = -1;
  if (!list.length) { paint($('#grid'), h`<div class="empty"><h2>${S.f.ordered ? L('Nothing ordered yet', 'هنوز چیزی سفارش داده نشده') : L('No product matches these filters', 'کالایی با این فیلترها پیدا نشد')}</h2><p>${L('Clear the filters to see the full catalogue again.', 'فیلترها را پاک کنید تا همهٔ کالاها را ببینید.')}</p>${btn('clear', L('Clear filters', 'پاک کردن فیلترها'), { c: 'pri' })}</div>`); return; }
  const keep = $('#grid .tw')?.scrollLeft || 0;
  paint($('#grid'), h`<div class="tw" tabindex="0" role="region" aria-label="${L('Order table, scrolls sideways', 'جدول سفارش، پیمایش افقی')}"><table class="om"><thead><tr><th scope="col">${L('Product', 'کالا')}</th><th scope="col">${L('Stock', 'موجودی')}</th><th scope="col">${L('Quantity', 'تعداد')}</th><th scope="col" class="r">${L('Unit price', 'قیمت واحد')}${colMoney()}</th><th scope="col">${L('Volume breaks', 'پله‌های قیمت')}</th><th scope="col" class="r">${L('Line total', 'جمع ردیف')}${colMoney()}</th><th scope="col"><span class="sr">${L('What-if', 'شبیه‌سازی')}</span></th></tr></thead><tbody>${list.map(r => [bands && r.p.cat !== c ? (c = r.p.cat, h`<tr class="band"><th colspan="7" scope="colgroup"><span>${L(CATS[c])}</span></th></tr>`) : '', r.rows.map((v, i) => rowHtml(v, i === 0, r.rows.length))])}</tbody></table></div>`);
  $('#grid .tw').scrollLeft = keep;
  list.forEach(r => r.rows.forEach(v => updateRow(v)));
}
function rowHtml(v, first, shown) {
  const p = v.p, more = p.v.length > 1, open = S.open.includes(p.id);
  return h`<tr id="r-${v.sku}" data-sku="${v.sku}" class="${first ? 'first' : 'sub'}"><th scope="row"><div class="prod"><img src="${thumb(v)}" alt="" width="44" height="44"><div><b>${first ? L(p.n) : L(v.n)}</b><span class="meta"><bdi class="mono">${v.sku}</bdi>${first && more ? h` <span>${L(v.n)}</span>` : ''}</span>
    ${first && more ? h`<button type="button" class="link" data-a="expand" data-v="${p.id}" aria-expanded="${on(open)}">${ic('down')}${open ? L('Hide options', 'بستن گزینه‌ها') : L(`${p.v.length - 1} more ${p.v.length > 2 ? 'options' : 'option'}`, `${toFa(p.v.length - 1)} گزینهٔ دیگر`)}</button>` : ''}<span class="mini-st" data-f="mini"></span><span class="tag" data-f="tag" hidden></span></div></div></th>
    <td data-f="stock"></td>
    <td class="qty"><div class="step"><button type="button" data-a="step" data-v="-1" aria-label="${L(`Remove one carton of ${productName(v)}`, `کم کردن یک کارتن ${productName(v)}`)}">${ic('minus')}</button><input id="q-${v.sku}" class="qi n" data-i="qty" inputmode="numeric" autocomplete="off" maxlength="7" aria-label="${L('Quantity, ', 'تعداد، ')}${productName(v)}" aria-describedby="m-${v.sku}" value="${S.cart[v.sku] ? (fa() ? toFa : String)(S.cart[v.sku]) : ''}" placeholder="${num(0)}"><button type="button" data-a="step" data-v="1" aria-label="${L(`Add one carton of ${productName(v)}`, `افزودن یک کارتن ${productName(v)}`)}">${ic('plus')}</button></div><div class="msg" id="m-${v.sku}" data-f="msg"></div></td>
    <td class="r" data-f="unit"></td><td data-f="tiers"></td><td class="r" data-f="line"></td>
    <td><button type="button" class="btn icon" data-a="whatif" aria-label="${L(`What-if volume for ${productName(v)}`, `شبیه‌سازی حجم برای ${productName(v)}`)}" title="${L('What-if volume', 'شبیه‌سازی حجم')}">${ic('sliders')}</button></td></tr>`;
}
/** Only cells whose content changed are written. The input is never touched, so typing keeps its focus and caret. */
const cache = new WeakMap();
const cell = (tr, f, raw) => { const el = tr.querySelector(`[data-f="${f}"]`); if (cache.get(el) !== raw.s) { cache.set(el, raw.s); paint(el, raw); return true; } };
const lastTier = {};
function updateRow(v, settled = true) {
  const tr = document.getElementById('r-' + v.sku); if (!tr) return;
  const l = lineOf(v.sku), q = l.qty, g = S.role === 'guest', need = snap(v, q), p = v.p, st = stockState(v), have = S.draft.split ? stockAll(v) : atp(v, S.draft.hub), al = q ? allocate(v, q, S.draft.hub, S.draft.split) : null;
  cell(tr, 'stock', h`<span class="st ${st}"><i></i>${{ in: L('In stock', 'موجود'), low: L('Low stock', 'رو به اتمام'), pre: L('Pre-order', 'پیش‌خرید') }[st]}</span><span class="hubs">${st === 'pre' ? L('Ships ', 'ارسال ') + date(Date.now() + p.pre * DAY, { day: 'numeric', month: 'short' }) : HUBS.map((b, i) => h`<span class="${i === S.draft.hub ? 'on' : ''}">${L(b.c)} <b class="n">${num(atp(v, i))}</b></span>`)}</span>`);
  cell(tr, 'mini', h`<span class="st ${st}"><i></i><b class="n">${num(stockAll(v))}</b> ${st === 'pre' ? L('Pre-order', 'پیش‌خرید') : L('in stock', 'موجودی')}</span>`); // stands in for the stock column on phones
  tr.classList.toggle('has', q > 0); tr.classList.toggle('race', S.race?.sku === v.sku && S.race.hot);
  const input = tr.querySelector('.qi'), bad = q !== need;
  if (S.race?.sku === v.sku && S.race.hot) {
    const left = Math.floor(stockAll(v) / p.ctn) * p.ctn;
    cell(tr, 'msg', h`<span class="neg">${L(`Another buyer took stock. ${num(left)} left.`, `خریدار دیگری موجودی را برداشت. ${num(left)} عدد مانده.`)}</span><button type="button" class="link" data-a="race-fix" data-v="${left}">${L(`Take ${num(left)}`, `برداشتن ${num(left)} عدد`)}</button><button type="button" class="link" data-a="race-back">${L('Back-order the rest', 'بقیه پیش‌سفارش')}</button>`);
    input.setAttribute('aria-invalid', 'true');
  } else if (bad && settled) {
    cell(tr, 'msg', h`<span class="neg">${q < p.moq ? L(`Minimum is ${num(p.moq)}.`, `حداقل ${num(p.moq)} عدد.`) : L(`Sold in cartons of ${num(p.ctn)}.`, `فروش در کارتن ${num(p.ctn)} تایی.`)}</span><button type="button" class="link" data-a="snap">${L(`Snap to ${num(need)}`, `تنظیم روی ${num(need)}`)}</button>`);
    input.setAttribute('aria-invalid', 'true');
  } else if (!bad) {
    cell(tr, 'msg', al?.back && !p.pre ? h`<span class="warn">${L(`${num(al.back)} on back-order, ${date(Date.now() + al.backDays * DAY, { day: 'numeric', month: 'short' })}`, `${num(al.back)} عدد پیش‌سفارش، ${date(Date.now() + al.backDays * DAY, { day: 'numeric', month: 'short' })}`)}</span>` : h`<span>${L(`Min ${num(p.moq)}, cartons of ${num(p.ctn)}`, `حداقل ${num(p.moq)}، کارتن ${num(p.ctn)} تایی`)}</span>`);
    input.removeAttribute('aria-invalid');
  }
  cell(tr, 'unit', h`<b class="n">${money(conv(l.unit), true)}</b>${l.unit < l.list ? h`<s class="n"><span class="sr">${L('List price ', 'قیمت مصرف‌کننده ')}</span>${money(conv(l.list), true)}</s>` : ''}${g ? '' : h`<small>${L('Margin', 'حاشیه')} ${pct(margin(l))}</small>`}`);
  const tag = tr.querySelector('[data-f=tag]'), tx = l.tag === 'contract' ? L('Contract price', 'قیمت قراردادی') : l.tag === 'rfq' ? L('RFQ price', 'قیمت استعلامی') : ''; tag.hidden = !tx; tag.textContent = tx;
  if (g) cell(tr, 'tiers', h`<span class="locked">${ic('lock')}${L('Partner prices', 'قیمت ویژهٔ همکار')}</span>`);
  else {
    const n = q && !bad ? nudge(v) : null, th = [p.moq, ...p.tr];
    cell(tr, 'tiers', h`<div class="lad" role="img" aria-label="${L(`Tier ${l.tier + 1} of 4 active. `, `پلهٔ ${toFa(l.tier + 1)} از ۴ فعال است. `)}${th.map((x, i) => L(`${num(x)} units: ${pct(tierPct(i))} off`, `${num(x)} عدد: ${pct(tierPct(i))} تخفیف`)).join(L('; ', '؛ '))}">${th.map((x, i) => h`<span class="${famQty(p) && i === l.tier ? 'on' : famQty(p) && i < l.tier ? 'past' : ''}"><i style="height:${6 + i * 5}px"></i><b class="n">${num(x)}+</b><small class="n">${i ? minus(pct(tierPct(i))) : L('T1', 'پایه')}</small></span>`)}</div>
      ${n ? h`<div class="nudge"><span>${L(`Add ${num(n.add)} for T${n.tier + 1}, save ${money(n.saves)}`, `با ${num(n.add)} عدد بیشتر، ${money(n.saves)} صرفه‌جویی`)}</span><button type="button" data-a="nudge" data-v="${n.target}" aria-label="${L(`Add ${num(n.add)} units to unlock tier ${n.tier + 1}, minus ${pct(tierPct(n.tier))}, and save ${money(n.saves)}`, `افزودن ${num(n.add)} عدد برای پلهٔ ${toFa(n.tier + 1)} با ${pct(tierPct(n.tier))} تخفیف و ${money(n.saves)} صرفه‌جویی`)}">${signed(true, num(n.add))}</button></div>` : q && l.tier === 3 ? h`<div class="nudge best">${ic('check')}${L('Best volume price', 'بهترین قیمت پلکانی')}</div>` : ''}`);
  }
  const save_ = (conv(l.base) - conv(l.unit)) * q;
  cell(tr, 'line', q ? h`<b class="n">${money(conv(l.unit) * q, true)}</b>${save_ > 0 ? h`<small class="pos">${L('Saves', 'صرفه‌جویی')} <span class="n">${money(save_, true)}</span></small>` : ''}` : h`<span class="mut">–</span>`);
  if (q && lastTier[v.sku] !== undefined && l.tier > lastTier[v.sku]) { tr.classList.remove('up'); void tr.offsetWidth; tr.classList.add('up'); }
  lastTier[v.sku] = l.tier;
}
function paintRail() {
  if (!$('#rail')) return;
  const l = linesOf(), d = S.draft, t = totals(l, d), full = Math.floor(t.fill), part = l.length && t.fill === full ? 1 : t.fill - full, need = Math.max(0, PALLET.ltl - t.cc), wh = {};
  let back = 0, late = 0; l.forEach(x => { const a = allocate(SKU[x.sku], x.qty, d.hub, d.split); a.parts.forEach(p => { wh[p.hub] = (wh[p.hub] || 0) + p.qty; }); if (a.back) { back += a.back; late = Math.max(late, a.backDays); } });
  paint($('#rail'), h`<section id="freight"><h2>${L('Freight', 'حمل')}</h2>
    <label class="fld"><span>${L('Ship from', 'ارسال از')}</span><select id="hub" data-c="hub">${opts(HUBS.map((x, i) => [String(i), L(x.n)]), d.hub)}</select></label>
    <fieldset class="inco"><legend>${L('Incoterm', 'شرایط تحویل')}</legend><div class="seg">${Object.keys(INCO).map(k => h`<label><input type="radio" name="inc" id="inc-${k}" data-c="inc" value="${k}"${k === d.inc ? new Raw(' checked') : ''}><span class="mono">${k}</span></label>`)}</div></fieldset>
    <p class="mut">${L(INCO[d.inc].n)}. ${L(`About ${INCO[d.inc].days} days.`, `حدود ${toFa(INCO[d.inc].days)} روز.`)}</p>
    <div id="pallet"><div class="row"><b>${L('Pallet fill', 'پرشدگی پالت')}</b><span class="n">${full && l.length ? L(`${full} full + `, `${toFa(full)} کامل + `) : ''}${pct(Math.round(part * 10000))}</span></div>
      <div class="pal" role="img" aria-label="${L(`Euro pallet ${pct(Math.round(part * 10000))} full`, `پالت اروپایی ${pct(Math.round(part * 10000))} پر است`)}"><i style="width:${(part * 100).toFixed(1)}%"></i><u style="inset-inline-start:${(PALLET.ltl / PALLET.cc * 100).toFixed(1)}%"${t.fill >= 1 ? new Raw(' hidden') : ''}></u></div>
      <p class="mut"><span class="n">${num(t.g / 1000, 1)}</span> ${L('kg', 'کیلوگرم')}${SEP()}<span class="n">${num(t.cc / 1e6, 3)}</span> ${L('m³ on 1.2 × 0.8 m', 'مترمکعب روی پالت ۱٫۲ در ۰٫۸ متر')}</p>
      ${d.inc === 'EXW' ? '' : t.ltl ? h`<p class="pos ok">${ic('check')}${L('Pallet rate active, freight −22%', 'نرخ پالتی فعال شد؛ ۲۲٪ تخفیف حمل')}</p>` : h`<p class="warn">${L(`Add ${num(need / 1e6, 2)} m³ for the pallet rate, freight −22%`, `با ${num(need / 1e6, 2)} مترمکعب بیشتر، ۲۲٪ تخفیف حمل بگیرید`)}</p>`}</div>
    <label class="tog"><input type="checkbox" id="split" data-c="split"${d.split ? new Raw(' checked') : ''}><i></i><span>${L('Split across warehouses', 'تقسیم بین انبارها')}</span></label>
    ${l.length ? h`<ul class="wh">${Object.entries(wh).map(([i, n]) => h`<li><span>${L(HUBS[i].n)}</span><b class="n">${num(n)}</b><small>${+i === d.hub ? L('today', 'امروز') : date(Date.now() + 2 * DAY, { day: 'numeric', month: 'short' })}</small></li>`)}${back ? h`<li class="warn"><span>${L('Back-order', 'پیش‌سفارش')}</span><b class="n">${num(back)}</b><small>${date(Date.now() + late * DAY, { day: 'numeric', month: 'short' })}</small></li>` : ''}</ul>` : ''}</section>
    <section class="sum"><h2>${L('Draft total', 'جمع سفارش')}</h2>${sumHtml(t, d)}${btn('cart', L('Review order', 'بررسی سفارش'), { c: 'pri wide', off: !l.length })}<p class="mut fx">${fxNote()}</p></section>`);
}
const fxNote = () => cur() === 'USD' ? L('Simulated rates. Prices held in US cents.', 'نرخ‌ها نمایشی است. مبنای قیمت سنت دلار است.') : cur() === 'IRT' ? `نرخ نمایشی: هر دلار ${num(CUR.IRT.perUsd)} تومان` : `Simulated FX: $1 = ${SYM[cur()]}${(CUR[cur()].fx / 10000).toFixed(2)}`;
const sumHtml = (t, d) => h`<dl class="tot"><div><dt>${L('Goods', 'کالاها')}</dt><dd class="n">${money(t.goods)}</dd></div>${t.promo ? h`<div class="pos"><dt>${L('Promo ', 'کد ')}<bdi class="mono">${d.promo}</bdi></dt><dd class="n">${money(-t.promo)}</dd></div>` : ''}<div><dt>${L('Freight', 'حمل')} <bdi class="mono">${d.inc}</bdi></dt><dd class="n">${d.inc === 'EXW' ? L('Collected', 'با خریدار') : money(t.freight)}</dd></div>${t.ins ? h`<div><dt>${L('Insurance', 'بیمه')}</dt><dd class="n">${money(t.ins)}</dd></div>` : ''}${t.duty ? h`<div><dt>${L('Duty, simulated 4.5%', 'گمرک، نمایشی ۴٫۵٪')}</dt><dd class="n">${money(t.duty)}</dd></div>` : ''}<div><dt>${t.vat ? L('VAT, simulated 10%', 'مالیات، نمایشی ۱۰٪') : L('VAT, export', 'مالیات، صادرات')}</dt><dd class="n">${money(t.vat)}</dd></div><div class="big"><dt>${L('Total', 'جمع کل')}</dt><dd class="n">${money(t.total)}</dd></div></dl>`;
/** Every figure that depends on the draft, except the table itself. */
function paintTotals() {
  const l = linesOf(), t = totals(l, S.draft); $$('[data-t=lines]').forEach(e => { e.textContent = num(l.length); }); $$('[data-t=total]').forEach(e => { e.textContent = money(t.total); });
  paintCtx_(); paintKpi(); paintRail_();
}
/* Repainting the controls being used would drop focus, so focus is put back on the same id. */
const holdFocus = f => () => { const id = document.activeElement?.id; f(); if (id && document.activeElement?.id !== id) document.getElementById(id)?.focus({ preventScroll: true }); };
const paintCtx_ = holdFocus(paintCtx), paintRail_ = holdFocus(paintRail);

/* ───────────── OTHER VIEWS ───────────── */
const guard = (title, body) => S.role === 'guest' ? h`<h1>${title}</h1><div class="empty">${ic('lock')}<h2>${L('Partner accounts only', 'فقط برای حساب همکار')}</h2><p>${L('Guests can browse list prices. Sign in with a partner role to open this area.', 'مهمان فقط قیمت مصرف‌کننده را می‌بیند. برای این بخش با یک نقش همکار وارد شوید.')}</p>${btn('role', L('Continue as gold distributor', 'ورود با نقش توزیع‌کنندهٔ طلایی'), { c: 'pri', d: { v: 'gold' } })}</div>` : h`<h1>${title}</h1>${body()}`;
const lineTotals = o => totals(o.lines, o);
const mineOrAll = () => S.orders.filter(o => S.role === 'vip' || o.role === S.role);

function monthsAgo(at) { const a = new Date(), b = new Date(at); return (a.getFullYear() - b.getFullYear()) * 12 + a.getMonth() - b.getMonth(); }
function analytics() {
  const n = S.range, from = 12 - n, sp = HIST.spend.slice(), sv = HIST.save.slice(), ct = CATS.map((_, i) => HIST.spend.slice(from).reduce((s, x) => s + bp(x, HIST.cat[i]), 0));
  for (const o of S.orders) if (live(o)) { const k = 11 - monthsAgo(o.at); if (k < from) continue; const t = totals(o.lines, o, usd); sp[k] += t.net; sv[k] += t.saved; o.lines.forEach(l => { ct[SKU[l.sku].p.cat] += l.unit * l.qty; }); }
  return { m: Array.from({ length: n }, (_, i) => month(from + i)), sp: sp.slice(from), sv: sv.slice(from), bu: HIST.budget.slice(from), ot: HIST.ontime.slice(from), ct };
}
function viewAnalytics() {
  return guard(L('Procurement analytics', 'تحلیل خرید'), () => {
    const a = analytics(), sum = x => x.reduce((s, y) => s + y, 0), sp = sum(a.sp), bu = sum(a.bu), top = a.ct.indexOf(Math.max(...a.ct));
    const fig = (id, t, sub, cols, rows) => h`<figure class="ch"><figcaption><h2>${t}</h2><p>${sub}</p></figcaption><div class="plot" id="${id}"></div><details><summary>${L('View as table', 'نمایش جدول')}</summary><div class="tw"><table class="lst"><thead><tr>${cols.map((c, i) => h`<th scope="col" class="${i ? 'r' : ''}">${c}</th>`)}</tr></thead><tbody>${rows.map(r => h`<tr>${r.map((c, i) => h`<td class="${i ? 'r n' : ''}">${c}</td>`)}</tr>`)}</tbody></table></div></details></figure>`;
    return h`<div class="bar2"><p>${L('All roles together. Sample history plus every live order in this demo.', 'همهٔ نقش‌ها با هم؛ سابقهٔ نمونه به‌علاوهٔ سفارش‌های همین نسخه.')}</p><div class="seg" role="group" aria-label="${L('Period', 'بازه')}">${[6, 12].map(x => h`<button type="button" data-a="range" data-v="${x}" aria-pressed="${on(S.range === x)}">${L(`${x} months`, `${toFa(x)} ماه`)}</button>`)}</div></div>
    <dl class="kpi k4"><div><dt>${L('Spend', 'خرید')}</dt><dd>${moneyK(conv(sp))}</dd><dd class="s">${L(`${pct(Math.round(sp * 10000 / bu))} of budget`, `${pct(Math.round(sp * 10000 / bu))} بودجه`)}</dd></div><div><dt>${L('Volume savings', 'صرفه‌جویی پلکانی')}</dt><dd class="pos">${moneyK(conv(sum(a.sv)))}</dd><dd class="s">${L(`${pct(Math.round(sum(a.sv) * 10000 / sp), 1)} of spend`, `${pct(Math.round(sum(a.sv) * 10000 / sp), 1)} خرید`)}</dd></div><div><dt>${L('Largest category', 'بزرگ‌ترین دسته')}</dt><dd class="tx">${L(CATS[top])}</dd><dd class="s">${pct(Math.round(a.ct[top] * 10000 / sum(a.ct)))}</dd></div><div><dt>${L('On-time fulfilment', 'تحویل به‌موقع')}</dt><dd>${pct(Math.round(sum(a.ot) * 100 / a.ot.length), 1)}</dd><dd class="s">${L('target 95%', 'هدف ۹۵٪')}</dd></div></dl>
    <div class="charts">${fig('c-spend', L('Monthly spend against budget', 'خرید ماهانه در برابر بودجه'), L('Goods after discounts, before freight. This month is still open.', 'کالا پس از تخفیف و بدون حمل. ماه جاری هنوز باز است.'), [L('Month', 'ماه'), L('Spend', 'خرید'), L('Budget', 'بودجه')], a.m.map((m, i) => [m, money(conv(a.sp[i])), money(conv(a.bu[i]))]))}
    ${fig('c-cat', L('Spend by category', 'خرید به تفکیک دسته'), L('Same period, goods only.', 'همین بازه، فقط کالا.'), [L('Category', 'دسته'), L('Spend', 'خرید')], a.ct.map((x, i) => [L(CATS[i]), money(conv(x))]))}
    ${fig('c-save', L('Volume savings unlocked', 'صرفه‌جویی از پله‌های قیمت'), L('Tier discount compared with the first break.', 'تخفیف پله نسبت به قیمت پایه.'), [L('Month', 'ماه'), L('Savings', 'صرفه‌جویی')], a.m.map((m, i) => [m, money(conv(a.sv[i]))]))}
    ${fig('c-time', L('On-time fulfilment', 'تحویل به‌موقع'), L('Share of lines shipped by the promised date.', 'سهم ردیف‌هایی که تا تاریخ وعده ارسال شدند.'), [L('Month', 'ماه'), L('On time', 'به‌موقع')], a.m.map((m, i) => [m, pct(a.ot[i] * 100)]))}</div>`;
  });
}
/* Charts are plain SVG drawn at the width of their box. One hue carries the data, the reference line is neutral and dashed. */
function drawCharts() {
  if (view() !== 'analytics' || !$('#c-spend')) return;
  const a = analytics(), K = x => moneyK(x), C = x => x.map(y => conv(y)); // charts work in display units, so ticks are round in every currency
  const step = m => { const p = 10 ** Math.floor(Math.log10(m)); return [1, 2, 2.5, 5, 10].map(x => x * p).find(x => m / x <= 4.5); };
  const frame = (id, vals, { max, min = 0, f, kind, ref, refName, name }) => {
    const box = document.getElementById(id), W = Math.max(240, box.clientWidth), H = 220, n = vals.length, st = kind === 'pc' ? 5 : step(max), hi = kind === 'pc' ? 100 : Math.ceil(max / st) * st;
    const ticks = []; for (let y = min; y <= hi + 1e-6; y += st) ticks.push(y);
    const T = ticks.map(f), lw = Math.max(...T.map(s => s.length)) * 6.6 + 10, x0 = lw, x1 = W - 12, y0 = H - 26, y1 = 14, bw = (x1 - x0) / n, X = i => x0 + bw * (i + .5), Y = v => y0 - (v - min) / (hi - min) * (y0 - y1);
    const every = Math.ceil(n * 34 / (x1 - x0)), line = vs => vs.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
    const cap = i => { const w = Math.min(24, bw * .62), x = X(i) - w / 2, y = Y(vals[i]), r = Math.min(4, y0 - y); return `M${x} ${y0}V${y + r}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}V${y0}z`; };
    const refs = ref && (Array.isArray(ref) ? ref : vals.map(() => ref)), tip = i => `${a.m[i]}: ${name} ${f(vals[i])}` + (refs ? `${L(', ', '، ')}${refName} ${f(refs[i])}` : '');
    paint(box, h`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" direction="ltr" role="img" aria-label="${name}${L('. Full numbers are in the table below.', '. عددهای کامل در جدول پایین است.')}">${ticks.map((y, i) => h`<path class="gl" d="M${x0} ${Y(y)}H${x1}"/><text x="${x0 - 8}" y="${Y(y) + 4}" text-anchor="end">${T[i]}</text>`)}${a.m.map((m, i) => (n - 1 - i) % every ? '' : h`<text x="${X(i)}" y="${H - 7}" text-anchor="middle">${m}</text>`)}
      ${kind === 'bar' ? vals.map((_, i) => h`<path class="mk" d="${cap(i)}"/>`) : h`${kind === 'area' ? h`<path class="ar" d="${line(vals)}L${X(n - 1)} ${y0}L${X(0)} ${y0}z"/>` : ''}`}${refs ? h`<path class="rf" d="${line(refs)}"/>` : ''}${kind === 'bar' ? '' : h`<path class="ln" d="${line(vals)}"/><circle class="pt" cx="${X(n - 1)}" cy="${Y(vals[n - 1])}" r="4.500"/>`}
      <g class="hv" visibility="hidden"><path d=""/><circle r="4.500"/></g>${vals.map((_, i) => h`<rect class="hit" data-n="${i}" x="${x0 + bw * i}" y="0" width="${bw}" height="${H}"/>`)}</svg><div class="tip" hidden></div>${refs ? h`<ul class="lg"><li><i class="s1"></i>${name}</li><li><i class="s2"></i>${refName}</li></ul>` : ''}`);
    const svg = $('svg', box), hv = $('.hv', svg), tp = $('.tip', box);
    svg.onpointermove = e => { const i = e.target.dataset?.n; if (i === undefined) return; hv.setAttribute('visibility', 'visible'); hv.firstElementChild.setAttribute('d', `M${X(+i)} ${y1}V${y0}`); hv.lastElementChild.setAttribute('cx', X(+i)); hv.lastElementChild.setAttribute('cy', Y(vals[i])); tp.hidden = false; tp.textContent = tip(+i); const w = tp.offsetWidth; tp.style.left = Math.max(0, Math.min(W - w, X(+i) - w / 2)) + 'px'; };
    svg.onpointerleave = () => { hv.setAttribute('visibility', 'hidden'); tp.hidden = true; };
  };
  frame('c-spend', C(a.sp), { max: conv(Math.max(...a.sp, ...a.bu)), f: K, kind: 'area', ref: C(a.bu), refName: L('Budget', 'بودجه'), name: L('Spend', 'خرید') });
  frame('c-save', C(a.sv), { max: conv(Math.max(...a.sv)), f: K, kind: 'bar', name: L('Savings', 'صرفه‌جویی') });
  frame('c-time', a.ot, { max: 100, min: 80, f: v => pct(v * 100), kind: 'pc', ref: 95, refName: L('Target', 'هدف'), name: L('On time', 'به‌موقع') });
  const hi = Math.max(...a.ct); paint($('#c-cat'), h`<ul class="hb">${a.ct.map((x, i) => h`<li title="${L(CATS[i])}: ${money(conv(x))}"><span>${L(CATS[i])}</span><b class="n">${K(conv(x))}</b><i><u style="width:${(x / hi * 100).toFixed(1)}%"></u></i></li>`)}</ul>`);
}

function viewApprovals() {
  return guard(L('Approval queue', 'صف تأیید'), () => {
    const wait = S.orders.filter(o => o.st === 'pending'), done = S.orders.filter(o => o.dec), admin = ROLES[S.role].admin;
    return h`<div class="bar2"><p>${L('Buyer orders above $5,000 wait here for a VP admin.', 'سفارش‌های خریدار که بالای ۵٬۰۰۰ دلارند اینجا منتظر مدیر ارشد می‌مانند.')}</p>${admin ? '' : btn('role', L('Switch to VP admin to decide', 'ورود با نقش مدیر ارشد'), { i: 'lock', d: { v: 'vip' } })}</div>
    ${wait.length ? h`<div class="cards">${wait.map(o => { const t = lineTotals(o); return h`<article class="card" id="ap-${o.id}"><header><h2><bdi class="mono">${o.id}</bdi></h2><span class="pill">${L(ROLES[o.role].n)}</span></header><p class="big n">${money(t.total)}</p><p class="why">${ic('flag')}${L(`Policy: over the $5,000 buyer limit by ${usdM(orderUsd(o) - ROLES.buyer.cap)}`, `قاعده: ${usdM(orderUsd(o) - ROLES.buyer.cap)} بیشتر از سقف خریدار`)}</p><ul class="mini">${o.lines.map(l => h`<li><img src="${thumb(SKU[l.sku])}" alt="" width="28" height="28"><span>${productName(SKU[l.sku])}</span><b class="n">${num(l.qty)}</b></li>`)}</ul><p class="mut">${orgName(o.role)}${SEP()}${date(o.at)}${SEP()}${TERMS[o.terms](o.role)}${SEP()}<bdi class="mono">${o.inc}</bdi></p><footer>${btn('decide', L('Approve', 'تأیید'), { c: 'pri', i: 'check', off: !admin, d: { id: o.id, v: 1 } })}${btn('decide', L('Reject', 'رد'), { i: 'x', off: !admin, d: { id: o.id, v: 0 } })}${btn('invoice', L('View', 'مشاهده'), { c: 'ghost', d: { id: o.id } })}</footer></article>`; })}</div>` : h`<div class="empty">${ic('check')}<h2>${L('The queue is clear', 'صف خالی است')}</h2><p>${L('Submit a buyer order above $5,000 to see the approval route.', 'برای دیدن مسیر تأیید، با نقش خریدار سفارشی بالای ۵٬۰۰۰ دلار ثبت کنید.')}</p></div>`}
    ${done.length ? h`<h2 class="sec">${L('Decided', 'تصمیم‌گرفته‌شده')}</h2><div class="tw"><table class="lst"><thead><tr><th>${L('Order', 'سفارش')}</th><th>${L('Decision', 'تصمیم')}</th><th>${L('Note', 'یادداشت')}</th><th>${L('Date', 'تاریخ')}</th><th class="r">${L('Total', 'جمع')}</th></tr></thead><tbody>${done.map(o => h`<tr><td><bdi class="mono">${o.id}</bdi></td><td>${o.st === 'rejected' ? pill('rejected') : h`<span class="pill pos">${L('Approved', 'تأییدشده')}</span>`}</td><td class="wrap">${o.dec.note || L('No note', 'بدون یادداشت')}</td><td>${date(o.dec.at)}</td><td class="r n">${money(lineTotals(o).total)}</td></tr>`)}</tbody></table></div>` : ''}`;
  });
}
function viewOrders() {
  return guard(L('Order history', 'سابقهٔ سفارش‌ها'), () => h`<div class="bar2"><p>${S.role === 'vip' ? L('Orders from every account.', 'سفارش‌های همهٔ حساب‌ها.') : L(`Orders placed by ${orgName(S.role)}.`, `سفارش‌های ${orgName(S.role)}.`)}</p></div>
    <div class="tw"><table class="lst"><thead><tr><th>${L('Order', 'سفارش')}</th><th>${L('Date', 'تاریخ')}</th>${S.role === 'vip' ? h`<th>${L('Account', 'حساب')}</th>` : ''}<th>${L('Lines', 'ردیف‌ها')}</th><th>${L('Terms', 'شرایط')}</th><th>${L('Status', 'وضعیت')}</th><th class="r">${L('Total', 'جمع')}</th><th><span class="sr">${L('Actions', 'کارها')}</span></th></tr></thead><tbody>${mineOrAll().map(o => h`<tr id="o-${o.id}"><td><bdi class="mono">${o.id}</bdi>${o.ref ? h`<small><bdi>${o.ref}</bdi></small>` : ''}</td><td>${date(o.at)}</td>${S.role === 'vip' ? h`<td>${orgName(o.role)}</td>` : ''}<td><span class="stack3">${o.lines.slice(0, 4).map(l => h`<img src="${thumb(SKU[l.sku])}" alt="" width="30" height="30">`)}</span><small>${L(`${o.lines.length} ${o.lines.length > 1 ? 'lines' : 'line'}, ${num(o.lines.reduce((s, l) => s + l.qty, 0))} units`, `${toFa(o.lines.length)} ردیف، ${num(o.lines.reduce((s, l) => s + l.qty, 0))} عدد`)}</small></td><td><bdi class="mono">${o.inc}</bdi><small>${TERMS[o.terms](o.role)}</small></td><td>${pill(o.st)}</td><td class="r n">${money(lineTotals(o).total)}</td><td class="ra">${btn('reorder', L('Reorder', 'سفارش دوباره'), { c: 'sm', i: 'redo', d: { id: o.id } })}${btn('invoice', '', { c: 'icon', i: 'print', aria: L(`Proforma for ${o.id}`, `پیش‌فاکتور ${o.id}`), d: { id: o.id } })}${btn('csv-order', '', { c: 'icon', i: 'dl', aria: L(`CSV of ${o.id}`, `فایل CSV ‏${o.id}`), d: { id: o.id } })}</td></tr>`)}</tbody></table></div>`);
}
function viewTemplates() {
  return guard(L('Order templates', 'قالب‌های سفارش'), () => h`<div class="bar2"><p>${L('Save the orders you repeat, then load them at today’s prices.', 'سفارش‌های تکراری را ذخیره کنید و بعد با قیمت امروز بارگذاری کنید.')}</p>${btn('tpl-save', L('Save current draft', 'ذخیرهٔ سفارش فعلی'), { c: 'pri', i: 'save' })}</div>
    ${S.tpl.length ? h`<div class="cards">${S.tpl.map(x => { const l = linesOf(x.cart), t = totals(l, { inc: 'EXW', promo: '' }), n = Array.isArray(x.n) ? L(x.n) : x.n; return h`<article class="card"><header><h2>${n}</h2></header><p class="big n">${money(t.goods)}</p><ul class="mini">${l.slice(0, 5).map(y => h`<li><img src="${thumb(SKU[y.sku])}" alt="" width="28" height="28"><span>${productName(SKU[y.sku])}</span><b class="n">${num(y.qty)}</b></li>`)}${l.length > 5 ? h`<li class="mut">${L(`and ${l.length - 5} more`, `و ${toFa(l.length - 5)} ردیف دیگر`)}</li>` : ''}</ul><p class="mut">${L('Saved', 'ذخیره')} ${date(x.at)}</p><footer>${btn('tpl-load', L('Load', 'بارگذاری'), { c: 'pri', d: { id: x.id } })}${btn('tpl-ren', '', { c: 'icon', i: 'edit', aria: L(`Rename ${n}`, `تغییر نام ${n}`), d: { id: x.id } })}${btn('tpl-dup', '', { c: 'icon', i: 'copy', aria: L(`Duplicate ${n}`, `کپی ${n}`), d: { id: x.id } })}${btn('tpl-del', '', { c: 'icon', i: 'trash', aria: L(`Delete ${n}`, `حذف ${n}`), d: { id: x.id } })}</footer></article>`; })}</div>` : h`<div class="empty">${ic('save')}<h2>${L('No templates yet', 'هنوز قالبی ندارید')}</h2><p>${L('Fill the matrix and save the draft here.', 'جدول را پر کنید و سفارش را اینجا ذخیره کنید.')}</p></div>`}`);
}
const RST = { countered: ['Counter-offer', 'پیشنهاد متقابل', 'warn'], matched: ['Target accepted', 'قیمت پذیرفته شد', 'pos'], converted: ['In draft', 'در سفارش', 'acc'], declined: ['Declined', 'ردشده', 'mut'] };
function viewRfq() {
  return guard(L('Bulk RFQ desk', 'استعلام قیمت عمده'), () => {
    const f = S.rfqForm, v = SKU[f.sku], t4 = priceFor(v, 1e6, 0, S.role, {});
    return h`<div class="two"><form class="card" id="rfqf" novalidate><h2>${L('Ask for a target price', 'درخواست قیمت هدف')}</h2><p class="mut">${L('For 500 units or more. Sales answers here with a simulated counter-offer.', 'برای ۵۰۰ عدد به بالا. پاسخ نمایشی فروش همین‌جا می‌آید.')}</p>
      <label class="fld"><span>${L('Product', 'کالا')}</span><select id="rfq-sku" data-c="rfq">${opts(SKUS.map(x => [x.sku, x.sku + '  ' + productName(x)]), f.sku)}</select></label>
      <div class="pair"><label class="fld"><span>${L('Quantity', 'تعداد')}</span><input id="rfq-qty" data-i="rfq" inputmode="numeric" value="${f.qty}" aria-describedby="e-rfq-qty"><em id="e-rfq-qty"></em></label><label class="fld"><span>${L(`Target unit price, ${curName()}`, `قیمت هدف هر عدد، ${curName()}`)}</span><input id="rfq-target" data-i="rfq" inputmode="decimal" value="${f.target}" aria-describedby="e-rfq-target"><em id="e-rfq-target"></em></label></div>
      <p class="mut">${L('Your best volume price is', 'بهترین قیمت پلکانی شما')} <b class="n">${usdM(t4.unit)}</b></p>
      <label class="fld"><span>${L('Note for sales', 'توضیح برای فروش')}</span><textarea id="rfq-note" data-i="rfq" rows="2" maxlength="300">${f.note}</textarea></label><button class="btn pri" type="submit">${L('Send request', 'ارسال درخواست')}</button></form>
    <div class="stackv">${S.rfq.filter(r => r.role === S.role).map(r => { const x = SKU[r.sku], b = priceFor(x, 1e6, 0, S.role, {}).unit; return h`<article class="card rfq"><header><h2><bdi class="mono">${r.id}</bdi></h2><span class="pill ${RST[r.st][2]}">${L(RST[r.st])}</span></header><div class="rl"><img src="${thumb(x)}" alt="" width="52" height="52"><div><b>${productName(x)}</b><small>${num(r.qty)} ${L('units', 'عدد')}${SEP()}${date(r.at)}</small></div></div><dl class="cmp"><div><dt>${L('Best tier', 'بهترین پله')}</dt><dd class="n">${usdM(b)}</dd></div><div><dt>${L('Your target', 'هدف شما')}</dt><dd class="n">${usdM(r.target)}</dd></div><div class="on"><dt>${L('Our offer', 'پیشنهاد ما')}</dt><dd class="n">${usdM(r.counter)}</dd></div></dl>${r.note ? h`<p class="mut wrap">${r.note}</p>` : ''}${['countered', 'matched'].includes(r.st) ? h`<footer>${btn('rfq-take', L('Accept and add to draft', 'پذیرش و افزودن به سفارش'), { c: 'pri', d: { id: r.id } })}${btn('rfq-no', L('Decline', 'رد'), { d: { id: r.id } })}</footer>` : ''}</article>`; })}${S.rfq.some(r => r.role === S.role) ? '' : h`<div class="empty"><h2>${L('No requests from this account', 'این حساب درخواستی ندارد')}</h2><p>${L('Send one with the form.', 'با فرم یک درخواست بفرستید.')}</p></div>`}</div></div>`;
  });
}
const ACT = { 'order.submit': ['Order submitted', 'ثبت سفارش'], 'order.approve': ['Order approved', 'تأیید سفارش'], 'order.reject': ['Order rejected', 'رد سفارش'], 'role.switch': ['Role changed', 'تغییر نقش'], 'rfq.submit': ['RFQ sent', 'ارسال استعلام'], 'rfq.convert': ['RFQ accepted', 'پذیرش استعلام'], 'template.save': ['Template saved', 'ذخیرهٔ قالب'], 'import.apply': ['Bulk import applied', 'ورود گروهی'], 'invoice.paid': ['Invoice settled', 'تسویهٔ فاکتور'], 'security.tamper': ['Price tampering blocked', 'جلوگیری از دستکاری قیمت'], 'demo.start': ['Demo data created', 'ساخت دادهٔ نمونه'] };
function invoices(role = S.role) {
  return S.orders.filter(o => (role === 'vip' || o.role === role) && o.terms === 'net' && live(o)).map(o => { const due = o.at + ROLES[o.role].net * DAY, left = Math.ceil((due - Date.now()) / DAY); return { id: 'INV-' + o.id.slice(3), o, due, st: o.paid ? 'paid' : left < 0 ? 'late' : left <= 15 ? 'soon' : 'current', amt: lineTotals(o).total }; });
}
const IST = { current: ['Current', 'سررسید نشده', 'acc'], soon: ['Due within 15 days', 'سررسید تا ۱۵ روز', 'warn'], late: ['Overdue', 'سررسید گذشته', 'neg'], paid: ['Paid', 'پرداخت‌شده', 'pos'] };
function viewCredit() {
  return guard(L('Credit and audit', 'اعتبار و گزارش'), () => {
    const inv = invoices(), sum = st => inv.filter(i => i.st === st).reduce((s, i) => s + i.amt, 0);
    return h`<dl class="kpi k4">${Object.keys(IST).map(k => h`<div><dt>${L(IST[k])}</dt><dd>${moneyK(sum(k))}</dd><dd class="s">${L(`${inv.filter(i => i.st === k).length} invoices`, `${toFa(inv.filter(i => i.st === k).length)} فاکتور`)}</dd></div>`)}</dl>
    <div class="bar2"><h2 class="sec">${L('Invoices', 'فاکتورها')}</h2>${btn('csv-ledger', L('Download statement', 'دریافت صورت‌حساب'), { i: 'dl' })}</div>
    <div class="tw"><table class="lst"><thead><tr><th>${L('Invoice', 'فاکتور')}</th><th>${L('Order', 'سفارش')}</th><th>${L('Account', 'حساب')}</th><th>${L('Due', 'سررسید')}</th><th>${L('Status', 'وضعیت')}</th><th class="r">${L('Amount', 'مبلغ')}</th><th><span class="sr">${L('Actions', 'کارها')}</span></th></tr></thead><tbody>${inv.map(i => h`<tr><td><bdi class="mono">${i.id}</bdi></td><td><bdi class="mono">${i.o.id}</bdi></td><td>${orgName(i.o.role)}</td><td>${date(i.due)}</td><td><span class="pill ${IST[i.st][2]}">${L(IST[i.st])}</span></td><td class="r n">${money(i.amt)}</td><td class="ra">${i.st === 'paid' ? '' : btn('pay', L('Settle (demo)', 'تسویهٔ نمایشی'), { c: 'sm', d: { id: i.o.id } })}</td></tr>`)}</tbody></table></div>
    <div class="bar2"><div><h2 class="sec">${L('Activity and audit trail', 'گزارش فعالیت')}</h2><p class="mut">${chainOk() ? L('Hash chain intact. Each entry signs the one before it.', 'زنجیرهٔ هش سالم است؛ هر ردیف به ردیف قبل وصل است.') : L('Hash chain broken: an entry was edited outside the app.', 'زنجیره شکسته است؛ ردیفی بیرون از برنامه تغییر کرده.')}</p></div><div class="acts">${btn('audit-json', 'JSON', { i: 'dl', aria: L('Export audit as JSON', 'خروجی JSON') })}${btn('audit-csv', 'CSV', { i: 'dl', aria: L('Export audit as CSV', 'خروجی CSV') })}</div></div>
    <div class="tw"><table class="lst"><thead><tr><th>${L('Time', 'زمان')}</th><th>${L('Role', 'نقش')}</th><th>${L('Action', 'رویداد')}</th><th>${L('Detail', 'جزئیات')}</th><th>${L('Hash', 'هش')}</th></tr></thead><tbody>${S.audit.map(e => h`<tr><td>${date(e.at, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}</td><td>${L(ROLES[e.role].n)}</td><td>${L(ACT[e.act] || [e.act, e.act])}</td><td><details><summary>${L('Show JSON', 'نمایش JSON')}</summary><pre class="mono" dir="ltr">${JSON.stringify(e.d, null, 1)}</pre></details></td><td><bdi class="mono mut">${e.h.slice(0, 8)}</bdi></td></tr>`)}</tbody></table></div>`;
  });
}
function paintView() {
  const v = view(), m = $('#main');
  paint($('#view'), { matrix: viewMatrix, analytics: viewAnalytics, approvals: viewApprovals, orders: viewOrders, templates: viewTemplates, rfq: viewRfq, credit: viewCredit }[v]());
  m.dataset.v = v; document.title = `${L(VIEWS[v])} · ${L('Meridian Wholesale demo', 'نمونهٔ مریدین هولسِیل')}`;
  $('#kpi').hidden = v !== 'matrix';
  if (v === 'matrix') paintGrid(); paintTotals(); drawCharts();
}

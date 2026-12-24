// Browser checks. Needs Playwright:  npm i -D playwright && npx playwright install chromium
//   node test/check.mjs            checks ../index.html
//   node test/check.mjs <url>      checks a published copy
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.argv[2] || pathToFileURL(fileURLToPath(new URL('../index.html', import.meta.url))).href;
const out = []; const ok = (n, v, d = '') => { out.push(!!v); if (!v) console.log('FAIL', n, d && JSON.stringify(d).slice(0, 700)); };
const browser = await chromium.launch(), VIEWS = ['matrix', 'analytics', 'approvals', 'orders', 'templates', 'rfq', 'credit'], KEY = 'meridian:v1';
async function open({ lang = '', theme, w = 1280, h = 900, hash = '', state } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', acceptDownloads: true }), p = await ctx.newPage(); p.bad = []; p.net = [];
  p.on('pageerror', e => p.bad.push(e.message)); p.on('console', m => m.type() === 'error' && p.bad.push(m.text())); p.on('dialog', d => { p.bad.push('dialog ' + d.message()); d.dismiss(); });
  p.on('request', r => { if (/^http/.test(r.url()) && r.resourceType() !== 'document') p.net.push(r.url()); });
  if (theme || state) await ctx.addInitScript(([k, s]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, s); }, [KEY, JSON.stringify({ ...(theme && { theme }), ...state })]);
  await p.goto(base + (lang ? '?lang=' + lang : '') + (hash ? '#' + hash : '')); await p.waitForSelector('#view h1'); return p;
}
const done = async (p, n) => { ok(n + ': no script errors', !p.bad.length, p.bad); ok(n + ': no network requests', !p.net.length, p.net); await p.context().close(); };
const state = p => p.evaluate(k => { dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem(k)); }, KEY);
const only = process.argv[3]; // optional group name
const group = async (n, f) => { if (only && !only.split(',').includes(n)) return; try { await f(); } catch (e) { ok(n + ' finished', false, e.message.split('\n').slice(0, 3).join(' ')); } };
const role = (p, r) => p.locator(`#role-${r}`).check({ force: true });
const qty = (p, s) => p.locator(`[id="q-${s}"]`);

/* Text visible to people: nodes, labels, tooltips, placeholders. */
const words = p => p.evaluate(() => { const o = [document.title], root = document.body, w = document.createTreeWalker(root, 4); for (let n; (n = w.nextNode());) { const e = n.parentElement; if (n.data.trim() && !e.closest('script,style,noscript,pre,.mono,kbd,[hidden],textarea,#bulk-out bdi')) o.push(n.data.trim()); } root.querySelectorAll('[aria-label],[title],[placeholder]').forEach(e => { if (!e.closest('[hidden]')) ['aria-label', 'title', 'placeholder'].forEach(a => { if (e.hasAttribute(a) && !e.matches('[data-a=lang]')) o.push(e.getAttribute(a)); }); }); return o; });
const PERSIAN = /[\u0600-\u06ff]/, ALLOW = /\b(MRD-1042, 48|MRD-\d+(-[A-Z])?|PO-\d+|INV-\d+|RFQ-\d+|[A-Z]{2,3}-\d{4}|LED|USB-C|Thread|Zigbee|CSV|JSON|PDF|M8|EXW|FOB|CIF|DDP|EN|FA|VIP|AA|Ctrl K|B2B1405|WHOLESALE10|MERIDIAN-DEMO\S*|English|Idempotency-Key)\b|⌘K/g;
async function language(p, lang, tag) {
  const t = await words(p), bad = lang === 'en' ? t.filter(x => PERSIAN.test(x)) : t.filter(x => /[A-Za-z]{2,}/.test(x.replace(ALLOW, '')) || /(^|[^\w-])\d+([^\w-]|$)/.test(x.replace(ALLOW, '')));
  ok(`${tag}: ${lang} text only`, !bad.length, [...new Set(bad)].slice(0, 8));
}

await group('layout', async () => {
  for (const lang of ['en', 'fa']) for (const w of [320, 390, 768, 1280, 1440]) for (const theme of w === 390 || w === 1280 ? ['light', 'dark'] : ['light']) {
    const p = await open({ lang, theme, w, h: w < 700 ? 780 : 900 });
    for (const v of VIEWS) {
      await p.evaluate(x => { location.hash = x; }, v); await p.waitForFunction(x => document.querySelector('#main').dataset.v === x, v);
      const r = await p.evaluate(() => { const W = document.documentElement.clientWidth, over = [...document.querySelectorAll('body *')].filter(e => { if (!e.checkVisibility() || e.closest('.tw,.sr,#skip,#nav,#kpi,.chips,svg,dialog')) return false; const r = e.getBoundingClientRect(); return r.width && (r.right > W + 1 || r.left < -1); }).map(e => e.tagName + '.' + e.className); const clip = [...document.querySelectorAll('.btn,.pill,.kpi dd,.seg span')].filter(e => e.checkVisibility() && e.scrollWidth > e.clientWidth + 2).map(e => e.textContent.trim()); return { sw: document.documentElement.scrollWidth - W, over: over.slice(0, 5), clip: clip.slice(0, 5) }; });
      ok(`${lang} ${theme} ${w} ${v}: no sideways overflow`, r.sw <= 0 && !r.over.length, r); ok(`${lang} ${theme} ${w} ${v}: nothing clipped`, !r.clip.length, r.clip);
      if (w === 1280 && theme === 'light') await language(p, lang, v);
    }
    await p.evaluate(() => { location.hash = 'matrix'; }); await p.waitForSelector('.lad');
    ok(`${lang} ${theme} ${w}: volume break labels do not touch`, await p.evaluate(() => [...document.querySelectorAll('.lad b, .lad small')].every(e => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect().width <= e.parentElement.getBoundingClientRect().width + 1; })));
    const d = await p.evaluate(() => { scrollTo(0, 1e6); const f = document.querySelector('#foot').getBoundingClientRect(), k = document.querySelector('#dock').getBoundingClientRect(), i = document.querySelector('#insp').getBoundingClientRect(), b = document.querySelector('.mbar .btn').getBoundingClientRect(); return { end: f.bottom <= k.top + 1, sep: !b.width || i.bottom <= b.top, html: [document.documentElement.lang, document.documentElement.dir, getComputedStyle(document.body).fontFamily] }; });
    ok(`${lang} ${w}: inspector never covers the page or the order bar`, d.end && d.sep, d); ok(`${lang} ${w}: lang, dir, font`, d.html[0] === lang && d.html[1] === (lang === 'fa' ? 'rtl' : 'ltr') && d.html[2].startsWith(lang === 'fa' ? 'Vazirmatn' : '"Plus Jakarta Sans"'), d.html);
    await done(p, `${lang} ${theme} ${w}`);
  }
});
await group('dialogs', async () => {
  for (const lang of ['en', 'fa']) for (const w of [320, 1280]) {
    const p = await open({ lang, w }), see = async (n, sel, hash = 'matrix') => {
      await p.evaluate(x => { location.hash = x; }, hash); await p.waitForFunction(x => document.querySelector('#main').dataset.v === x, hash); await p.locator(sel).first().click(); await p.waitForTimeout(60);
      const r = await p.evaluate(() => { const d = document.querySelector('dialog[open]'), b = d?.getBoundingClientRect(), W = innerWidth; return d && { in: d.contains(document.activeElement), fit: b.left >= -1 && b.right <= W + 1 && b.bottom <= innerHeight + 1, over: [...d.querySelectorAll('*')].filter(e => e.checkVisibility() && !e.closest('.tw,.sr,pre,.tabs,svg,.spot,.pal') && (e.getBoundingClientRect().right > W + 1 || e.getBoundingClientRect().left < -1)).map(e => e.className || e.tagName).slice(0, 4) }; });
      ok(`${lang} ${w} ${n}: opens inside the screen with focus`, r?.in && r.fit && !r.over.length, r); await language(p, lang, n); await p.keyboard.press('Escape'); ok(`${lang} ${n}: Esc closes`, await p.locator('dialog[open]').count() === 0);
    };
    const cart = w < 700 ? '.mbar .btn' : '#cartbtn';
    await see('cart', cart); await see('what-if', '[data-a=whatif]'); await see('palette', '.find'); await see('tour', '#tourbtn'); await see('reorder', '[data-a=reorder]', 'orders'); await see('invoice', '[data-a=invoice]', 'orders'); await see('template name', '[data-a=tpl-save]');
    await p.locator('#b-import').click(); await p.locator('[data-a=sample]').click(); await p.waitForTimeout(50); ok(`${lang}: pasted HTML stays text`, await p.locator('#d-import img').count() === 0 && (await p.locator('#bulk-out').textContent()).includes('<img src=x onerror=alert(1)>')); await language(p, lang, 'import'); await p.keyboard.press('Escape');
    for (const t of ['api', 'drill', 'diff', 'audit']) { await p.locator('#insp').click(); await p.locator('#t-' + t).click(); await language(p, lang, 'inspector ' + t); if (t === 'audit') ok(`${lang} ${w}: self-audit has no failures`, await p.locator('#audit .neg').count() === 0, await p.locator('#audit .neg').allTextContents()); await p.keyboard.press('Escape'); }
    await done(p, `dialogs ${lang} ${w}`);
  }
});
await group('matrix', async () => {
  const p = await open(), q = qty(p, 'MRD-1042'), row = p.locator('[id="r-MRD-1042"]');
  ok('opens in English', await p.evaluate(() => document.documentElement.lang === 'en' && document.documentElement.dir === 'ltr'));
  await q.evaluate(e => { window.kept = e; }); await q.click(); await p.keyboard.type('72');
  ok('typing keeps the same input focused', await q.evaluate(e => e === window.kept && document.activeElement === e && e.value === '72'));
  // Gold contract price 13200 cents, tier 3 is 14% off: 11352 cents, times 72.
  ok('tier price is exact', (await row.locator('[data-f=line]').textContent()).includes('$8,173.44'), await row.textContent());
  await q.fill('7'); await p.waitForTimeout(700); ok('7 offers snap to 12', (await row.locator('[data-a=snap]').textContent()) === 'Snap to 12' && await q.getAttribute('aria-invalid') === 'true');
  await row.locator('[data-a=snap]').click(); ok('snap works', await q.inputValue() === '12');
  const label = await row.locator('[data-a=nudge]').textContent(); await row.locator('[data-a=nudge]').click(); ok('nudge unlocks the next tier', label === '+12' && await q.inputValue() === '24' && (await row.locator('.lad .on').textContent()).includes('24+'), label);
  await q.focus(); await p.keyboard.press('ArrowDown'); ok('arrow down moves on', await p.evaluate(() => document.activeElement.id) === 'q-MRD-1042-B'); await p.keyboard.press('ArrowUp'); await p.keyboard.press('Enter'); await p.keyboard.press('ArrowLeft'); ok('Enter and arrow left move', await p.evaluate(() => document.activeElement.id) === 'q-MRD-1042');
  await p.evaluate(() => document.activeElement.blur()); await p.keyboard.press('/'); ok('slash focuses search', await p.evaluate(() => document.activeElement.id) === 'q');
  await p.keyboard.type('4022'); await p.waitForTimeout(250); ok('search filters', await p.locator('.om .prod').count() === 1); await p.locator('#q').fill(''); await p.waitForTimeout(250);
  await p.locator('#f-ord').check({ force: true }); ok('ordered only', await p.locator('.om .has').count() === await p.locator('.om .prod').count()); await p.locator('#f-ord').uncheck({ force: true });
  await p.locator('#f-stock').selectOption('pre'); ok('pre-order filter', await p.locator('.om .prod').count() === 1); await p.locator('#f-stock').selectOption('all');
  const before = await state(p); await p.locator('[data-a=lang][data-v=fa]').click(); const f = await state(p); ok('language switch keeps cart, filters and orders', JSON.stringify([before.cart, before.f, before.orders]) === JSON.stringify([f.cart, f.f, f.orders]) && f.lang === 'fa'); ok('Persian digits', await q.inputValue() === '۲۴' && await p.title() === 'جدول سفارش · نمونهٔ مریدین هولسِیل');
  await q.fill('۳۰'); ok('Persian digits are read', (await state(p)).cart['MRD-1042'] === 30);
  await p.reload(); await p.waitForSelector('#view h1'); ok('reload keeps the draft', await q.inputValue() === '۳۰'); await p.locator('[data-a=lang][data-v=en]').click();
  await p.keyboard.press('Control+k'); await p.locator('#pq').fill('MRD-4016'); await p.keyboard.press('Enter'); ok('palette jumps to the row', await p.evaluate(() => document.activeElement.id) === 'q-MRD-4016');
  await p.keyboard.press('Control+k'); await p.locator('#pq').fill('Persian'); await p.keyboard.press('Enter'); ok('palette switches language', (await state(p)).lang === 'fa'); await p.locator('[data-a=lang][data-v=en]').click();
  for (const c of ['EUR', 'GBP', 'USD']) { await p.locator('#cur').selectOption(c); const s = await p.evaluate(() => { const n = e => Math.round(parseFloat(e.textContent.replace(/[^\d.]/g, '')) * 100), d = [...document.querySelectorAll('#rail .tot dd')].map(n), l = [...document.querySelectorAll('.om [data-f=line] b')].map(n); return { sum: d.slice(0, -1).reduce((a, b) => a + b, 0), total: d.at(-1), lines: l.reduce((a, b) => a + b, 0), goods: d[0] }; }); ok(`${c}: lines add up to goods, parts add up to total`, s.sum === s.total && s.lines === s.goods, s); }
  await role(p, 'guest'); ok('guest sees list price and locked tiers', (await row.locator('[data-f=unit]').textContent()).includes('$189.00') && await row.locator('.locked').count() === 1);
  await done(p, 'matrix');
});
await group('orders', async () => {
  const p = await open(), n0 = (await state(p)).orders.length;
  await p.locator('#cartbtn').click(); await p.locator('#promo').fill('nope'); await p.locator('[data-a=promo]').click(); ok('bad promo is refused', (await p.locator('#promo-m').textContent()).includes('not valid')); await p.locator('#promo').fill('wholesale10'); await p.locator('[data-a=promo]').click(); ok('promo applies', (await p.locator('#d-cart .tot').textContent()).includes('WHOLESALE10'));
  await p.locator('#ref').fill('"><b>x</b>'); await p.evaluate(() => { const b = document.querySelector('#submit'); b.click(); document.querySelector('#submit').click(); }); await p.waitForSelector('.done'); await p.waitForTimeout(450);
  let s = await state(p); ok('double click makes one order', s.orders.length === n0 + 1); ok('second click is a replay', (await p.locator('.replay').textContent()).includes('200 OK (Idempotent Replay), 1×')); await p.locator('[data-a=replay]').click(); await p.waitForTimeout(450); ok('replay makes no order', (await state(p)).orders.length === n0 + 1);
  await p.locator('.done [data-a=invoice]').click(); ok('invoice opens, reference is text', await p.locator('.a4 .meta4 b').count() === 0 && (await p.locator('.a4').textContent()).includes('"><b>x</b>'));
  const pdf = await p.pdf({ preferCSSPageSize: true }), pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length; ok('invoice prints on one A4 page', pages === 1, pages);
  await p.emulateMedia({ media: 'print' }); ok('print hides the interface', await p.evaluate(() => ['#top', '#dock', '#main', '#d-cart', '#d-invoice .foot'].every(x => !document.querySelector(x).checkVisibility()))); await p.emulateMedia({ media: 'screen' });
  const [dl] = await Promise.all([p.waitForEvent('download'), p.locator('#d-invoice [data-a=csv-order]').click()]); const t = readFileSync(await dl.path(), 'utf8'); ok('CSV has a header and five lines', t.trim().split('\r\n').length === 6 && t.includes('MRD-1042'), t);
  await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
  await role(p, 'buyer'); await p.locator('#b-import').click(); await p.locator('#bulk').fill('MRD-1042\t48\nMRD-2014,30\nMRD-9999,3'); ok('preview groups rows', /1 Valid.*1 Snapped.*1 Unknown/s.test(await p.locator('.tally').textContent())); await p.locator('[data-a=import-go]').click(); s = await state(p); ok('import applies valid rows', s.cart['MRD-1042'] === 48 && s.cart['MRD-2014'] === 36);
  await p.locator('#cartbtn').click(); await p.locator('#terms-wire').check(); await p.locator('#submit').click(); await p.waitForSelector('.done'); s = await state(p); const id = s.orders[0].id; ok('buyer over $5,000 waits for approval', s.orders[0].st === 'pending'); const held = s.sold['MRD-1042'][0];
  await p.locator('[data-a=goto]').click(); ok('buyer cannot approve', await p.locator(`#ap-${id} [data-a=decide]`).first().isDisabled()); await role(p, 'vip');
  await p.locator(`#ap-${id} [data-a=decide][data-v="0"]`).click(); await p.locator('[data-a=decide-go]').click(); ok('rejecting needs a reason', (await p.locator('#d-decide em').textContent()).length > 5); await p.locator('#dnote').fill('Over budget'); await p.locator('[data-a=decide-go]').click(); s = await state(p); ok('reject records the note and frees stock', s.orders[0].st === 'rejected' && s.orders[0].dec.note === 'Over budget' && s.sold['MRD-1042'][0] === held - 48);
  await p.locator('#ap-PO-24871 [data-a=decide][data-v="1"]').click(); await p.locator('[data-a=decide-go]').click(); s = await state(p); ok('approve works and is audited', s.orders.find(o => o.id === 'PO-24871').st === 'confirmed' && s.audit[0].act === 'order.approve');
  await p.evaluate(() => { location.hash = 'credit'; }); await p.waitForSelector('text=Hash chain intact'); const inv = await p.locator('[data-a=pay]').count(); await p.locator('[data-a=pay]').first().click(); ok('settling an invoice', await p.locator('[data-a=pay]').count() === inv - 1);
  await p.evaluate(() => { location.hash = 'orders'; }); await p.locator('[data-a=reorder]').last().click(); await p.locator('[data-a=reorder-go][data-v=set]').click(); await p.waitForSelector('#grid'); ok('reorder fills the matrix', Object.keys((await state(p)).cart).length === 3);
  await done(p, 'orders');
});
await group('credit', async () => {
  const p = await open({ state: { cart: { 'MRD-1042': 240, 'MRD-4003': 48 } } }); await p.locator('#cartbtn').click(); ok('over the limit blocks credit checkout', await p.locator('#submit').isDisabled() && (await p.locator('#over').textContent()).includes('403')); await p.locator('#over [data-a=terms]').click(); ok('wire unblocks it', await p.locator('#submit').isEnabled()); await done(p, 'credit');
});
await group('workspace', async () => {
  const p = await open(); await p.locator('[data-a=tpl-save]').click(); await p.locator('#tname').fill('<i>Mine</i>'); await p.keyboard.press('Enter'); await p.evaluate(() => { location.hash = 'templates'; }); await p.waitForSelector('.cards'); ok('template saved as text', (await p.locator('.card h2').first().textContent()) === '<i>Mine</i>');
  await p.locator('[data-a=tpl-dup]').first().click(); ok('duplicate', await p.locator('.card').count() === 4); await p.locator('[data-a=tpl-del]').first().click(); ok('delete', await p.locator('.card').count() === 3); await p.locator('[data-a=undo]').click(); ok('undo delete', await p.locator('.card').count() === 4);
  await p.locator('[data-a=tpl-ren]').first().click(); await p.locator('#tname').fill('Second'); await p.keyboard.press('Enter'); ok('rename', (await p.locator('.card h2').first().textContent()) === 'Second'); await p.locator('[data-a=tpl-load]').last().click(); await p.waitForSelector('#grid'); ok('load', (await state(p)).cart['MRD-3005'] === 200);
  await p.evaluate(() => { location.hash = 'rfq'; }); await p.locator('#rfq-qty').fill('20'); await p.locator('#rfqf [type=submit]').click(); ok('RFQ validates', (await p.locator('#e-rfq-qty').textContent()).includes('500')); await p.locator('#rfq-qty').fill('1008'); await p.locator('#rfq-target').fill('20'); await p.locator('#rfqf [type=submit]').click(); ok('counter-offer appears', (await p.locator('.rfq').count()) === 3 && (await p.locator('.rfq').first().textContent()).includes('Counter-offer'));
  await p.locator('[data-a=rfq-take]').first().click(); await p.waitForSelector('#grid'); const s = await state(p); ok('offer price reaches the draft', s.cart['MRD-2014'] === 1008 && (await p.locator('[id="r-MRD-2014"] .tag').textContent()) === 'RFQ price');
  await p.evaluate(() => { location.hash = 'analytics'; }); await p.waitForSelector('#c-spend svg'); await p.locator('#c-spend .hit').nth(3).hover(); ok('chart tooltip', (await p.locator('#c-spend .tip').textContent()).includes('Budget')); await p.locator('[data-a=range][data-v="6"]').click(); ok('six months', await p.locator('#c-save .mk').count() === 6); await done(p, 'workspace');
});
await group('drills', async () => {
  const p = await open(); const run = async c => { await p.locator('#insp').click(); await p.locator('#t-drill').click(); await p.locator('#dr-' + c).click(); };
  await run(422); ok('422 names the field and a suggestion', /HTTP 422[\s\S]*lines\[0\]\.qty[\s\S]*"suggested_qty": 12/.test(await p.locator('#d-insp').textContent())); await p.keyboard.press('Escape');
  await run(403); ok('403 on a forged price', /HTTP 403[\s\S]*price_tampering/.test(await p.locator('#d-insp').textContent()) && (await state(p)).audit[0].act === 'security.tamper'); await p.keyboard.press('Escape');
  await run(409); const row = p.locator('[id="r-MRD-1042"]'); ok('409 marks the row', await row.evaluate(e => e.classList.contains('race')) && await p.locator('dialog[open]').count() === 0); await row.locator('[data-a=race-fix]').click(); ok('409 one-click fix', await qty(p, 'MRD-1042').inputValue() === '12' && !(await row.evaluate(e => e.classList.contains('race'))));
  await run(429); ok('429 shows a countdown and locks', /HTTP 429/.test(await p.locator('#d-insp').textContent()) && await p.locator('#dr-429').isDisabled() && /Try again in \d+ s/.test(await p.locator('#d-insp [data-t=wait]').textContent())); await p.waitForFunction(() => !document.querySelector('#dr-429').disabled, null, { timeout: 12000 }); ok('429 unlocks', true);
  await p.locator('#t-audit').click(); await p.locator('[data-a=reset]').click(); await p.locator('[data-a=reset-go]').click(); ok('reset restores the sample', (await state(p)).cart['MRD-1042'] === 18); await done(p, 'drills');
});
await group('tour', async () => {
  for (const lang of ['en', 'fa']) { const p = await open({ lang, w: 390, h: 780 }); await p.locator('#tourbtn').click(); for (let i = 1; i <= 4; i++) { await p.waitForTimeout(60); const r = await p.evaluate(() => { const c = document.querySelector('.tcard').getBoundingClientRect(), s = document.querySelector('.spot').getBoundingClientRect(); return { n: document.querySelector('.tcard .n').textContent, fit: c.left >= 0 && c.right <= innerWidth && c.top >= 0 && c.bottom <= innerHeight, seen: s.top < innerHeight && s.bottom > 0 }; }); ok(`tour ${lang} step ${i}`, r.fit && r.seen, r); await p.keyboard.press(lang === 'fa' ? 'ArrowLeft' : 'ArrowRight'); } ok('tour ends', await p.locator('dialog[open]').count() === 0); await done(p, 'tour ' + lang); }
});
await browser.close(); console.log(`${out.filter(Boolean).length} of ${out.length} checks passed`); process.exit(out.every(Boolean) ? 0 : 1);

// Browser checks for index.html. The site itself needs nothing installed; this file needs Playwright:
//   npm i -D playwright && npx playwright install chromium
//   node test/check.mjs                 checks ../index.html
//   node test/check.mjs <url>           checks a published copy
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const page0 = process.argv[2] || pathToFileURL(fileURLToPath(new URL('../index.html', import.meta.url))).href;
const results = [];
const check = (name, ok, detail = '') => results.push({ name, ok: !!ok, detail: ok ? '' : typeof detail === 'string' ? detail : JSON.stringify(detail) });
const MINE = { en: 'My appointments', fa: 'نوبت‌های من' };

const browser = await chromium.launch();
async function open({ lang = 'en', theme = 'light', w = 1440, h = 900, block } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', acceptDownloads: true, timezoneId: 'America/New_York' });
  if (theme === 'dark') await ctx.addInitScript(() => { try { localStorage.setItem('aurelia:theme', '"dark"'); } catch { /* blocked */ } });
  const p = await ctx.newPage();
  p.problems = []; p.images = 0;
  p.on('pageerror', e => p.problems.push('script: ' + e.message));
  p.on('console', m => m.type() === 'error' && !block && p.problems.push('console: ' + m.text()));
  p.on('requestfailed', r => !block && r.failure()?.errorText !== 'net::ERR_ABORTED' && p.problems.push('request: ' + r.url().slice(0, 90)));
  p.on('request', r => { if (r.url().includes('images.unsplash.com')) p.images++; });
  if (block) await ctx.route('**/images.unsplash.com/**', r => r.abort());
  await p.goto(`${page0}${page0.includes('?') ? '&' : '?'}lang=${lang}`);
  await p.waitForSelector('#cards .card');
  return p;
}
const close = p => p.context().close();
const group = (name, f) => f().catch(e => check(`${name} ran to the end`, false, e.message.split('\n').slice(0, 4).join(' ')));

/* Layout: overflow, language, theme, and the inspector tab against every piece of text and every control. */
async function layout(lang, theme, w) {
  const tag = `${lang} ${theme} ${w}px`, p = await open({ lang, theme, w, h: w < 700 ? 780 : 900 });
  const r = await p.evaluate(() => {
    const root = document.documentElement, W = root.clientWidth, insp = document.querySelector('#insp');
    const boxes = [];
    const clipped = (el, r) => { for (let a = el; a && a !== document.body; a = a.parentElement) if (getComputedStyle(a).overflowX !== 'visible') { const c = a.getBoundingClientRect(); r = { left: Math.max(r.left, c.left), right: Math.min(r.right, c.right), top: r.top, bottom: r.bottom }; } return r; };
    const add = (el, r, label) => { if (r.width > 1 && r.height > 1) { const c = clipped(el, r); if (c.right > c.left) boxes.push({ l: c.left, r: c.right, t: c.top + scrollY, b: c.bottom + scrollY, label }); } };
    for (const area of document.querySelectorAll('main,footer')) {
      area.querySelectorAll('button,a[href],input,select,textarea,label').forEach(e => { if (e.checkVisibility() && !e.closest('.sr')) add(e, e.getBoundingClientRect(), e.id || e.textContent.trim().slice(0, 24)); });
      const walk = document.createTreeWalker(area, NodeFilter.SHOW_TEXT);
      for (let n; (n = walk.nextNode());) if (n.data.trim() && n.parentElement.checkVisibility() && !n.parentElement.closest('.sr')) { const g = document.createRange(); g.selectNodeContents(n); for (const q of g.getClientRects()) add(n.parentElement, q, n.data.trim().slice(0, 24)); }
    }
    const max = root.scrollHeight - innerHeight, hits = new Set(), bar = document.querySelector('.mbar'), sticky = getComputedStyle(bar).display !== 'none';
    const out = { lang: root.lang, dir: root.dir, theme: root.dataset.theme, over: root.scrollWidth - W, sticky };
    if (sticky) {
      const i = insp.getBoundingClientRect(), b = bar.getBoundingClientRect(), k = bar.querySelector('.btn').getBoundingClientRect();
      if (i.top < b.top || i.bottom > innerHeight || !(i.left >= k.right || i.right <= k.left)) hits.add('booking bar');
      scrollTo(0, max); if (document.querySelector('.legal').getBoundingClientRect().bottom > b.top) hits.add('footer end');
    } else for (let y = 0; y <= max; y += y < 320 ? 20 : 400) {
      scrollTo(0, y); dispatchEvent(new Event('scroll'));
      const i = insp.getBoundingClientRect(), far = y > 300;   // past the hero the tab no longer changes, so test every height at once
      for (const b of boxes) if (b.l < i.right - .5 && b.r > i.left + .5 && (far ? b.t > 1000 : b.t < y + i.bottom && b.b > y + i.top)) hits.add(b.label);
    }
    scrollTo(0, 0); dispatchEvent(new Event('scroll'));
    const i = insp.getBoundingClientRect(); out.tab = [Math.round(i.width), Math.round(i.height)];
    return { ...out, hits: [...hits] };
  });
  check(`${tag}: language, direction, theme`, r.lang === lang && r.dir === (lang === 'fa' ? 'rtl' : 'ltr') && r.theme === theme, r);
  check(`${tag}: no sideways scroll`, r.over <= 0, r);
  check(`${tag}: inspector covers no text or control`, !r.hits.length, r.hits);
  // The floating pieces together: compare tray, message, booking bar, inspector.
  await p.evaluate(() => { for (const id of ['veneers', 'whitening', 'aligners']) document.querySelector('#cmp-' + id).click(); document.querySelector('#cmp-laser').click(); });
  const clash = await p.evaluate(() => {
    const box = s => { const e = document.querySelector(s); return e && e.getClientRects().length ? e.getBoundingClientRect() : null; }, all = ['.tray', '#toast', '.mbar', '#insp'], bad = [];
    all.forEach((a, i) => all.slice(i + 1).forEach(b => { const x = box(a), y = box(b); if (x && y && !(a === '.mbar' && b === '#insp') && x.left < y.right && x.right > y.left && x.top < y.bottom && x.bottom > y.top) bad.push(a + ' ' + b); }));
    return bad;
  });
  check(`${tag}: floating pieces stay apart`, !clash.length, clash);
  check(`${tag}: no script errors or failed requests`, !p.problems.length, p.problems);
  await close(p);
}

/* Booking from start to calendar file, switching language on every step. */
async function booking(lang) {
  const other = lang === 'en' ? 'fa' : 'en', p = await open({ lang }), tag = `${lang} booking`;
  const swap = async () => { await p.click('#wiz .swap'); return p.evaluate(() => document.documentElement.lang); };
  const mine = () => p.evaluate(() => { const b = document.querySelector('#mine'); return { hidden: b.hidden, name: b.getAttribute('aria-label') }; });
  const named = async (what, l, hidden) => { const m = await mine(); check(`${tag}: appointments button, ${what}`, m.name === MINE[l] && m.hidden === hidden, m); };
  await named('before booking', lang, true);
  await p.click('#heroBook');
  await p.check('#wiz [data-k=wveneers]'); await p.check('#wiz [data-k=wlaser]'); await p.check('#wiz [data-k=wscan]');
  check(`${tag}: step 1 switches language`, await swap() === other);
  check(`${tag}: step 1 keeps choices`, await p.isChecked('#wiz [data-k=wveneers]') && await p.isChecked('#wiz [data-k=wlaser]') && await p.isChecked('#wiz [data-k=wscan]'));
  await p.uncheck('#wiz [data-k=wlaser]');
  await p.click('[data-k=nx]'); await p.check('#wiz [data-k=dmarchetti]'); await swap();
  check(`${tag}: step 2 keeps the doctor`, await p.isChecked('#wiz [data-k=dmarchetti]'));
  await p.click('[data-k=nx]'); await p.locator('.slots button:enabled').first().click();
  const slot = await p.getAttribute('.slots [aria-pressed=true]', 'data-k'); await swap();
  check(`${tag}: step 3 keeps the time`, await p.getAttribute('.slots [aria-pressed=true]', 'data-k') === slot);
  await p.click('[data-k=nx]');
  await p.fill('#w-name', 'Jane <b>Doe'); await p.fill('#w-email', 'jane@example.com'); await p.fill('#w-notes', 'Window seat');
  await swap();
  check(`${tag}: step 4 keeps the form`, await p.inputValue('#w-name') === 'Jane <b>Doe' && await p.inputValue('#w-email') === 'jane@example.com' && await p.inputValue('#w-notes') === 'Window seat');
  await p.keyboard.press('Escape');
  check(`${tag}: Escape closes and returns focus`, await p.evaluate(() => !document.querySelector('#wiz').open && document.activeElement.id === 'heroBook'));
  await p.click(`.lang [data-act=${lang}]`); await p.click('#heroBook');
  check(`${tag}: reopening resumes step 4`, await p.locator('#w-name').count() === 1 && await p.inputValue('#w-name') === 'Jane <b>Doe');
  await p.click('[data-k=nx]');
  check(`${tag}: missing fields are explained`, (await p.locator('#wiz .e').allInnerTexts()).filter(Boolean).length === 2);
  await p.fill('#w-phone', lang === 'fa' ? '۰۹۱۲۰۰۰۰۰۰۰' : '3105550100'); await p.check('#w-consent'); await p.click('[data-k=nx]');
  const ref = (await p.innerText('#wiz .ref')).trim();
  const [file] = await Promise.all([p.waitForEvent('download'), p.locator('#wiz .btn.line').first().click()]);
  const ics = readFileSync(await file.path(), 'utf8'), flat = ics.replace(/\r\n /g, '');
  const start = flat.match(/DTSTART:(\d{8}T\d{6}Z)/)?.[1], end = flat.match(/DTEND:(\d{8}T\d{6}Z)/)?.[1], at = z => Date.parse(z?.replace(/(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)/, '$1-$2-$3T$4:$5:$6'));
  check(`${tag}: calendar file is complete`, file.suggestedFilename() === ref + '.ics' && ics.startsWith('BEGIN:VCALENDAR\r\n') && ics.endsWith('END:VCALENDAR\r\n') && flat.includes('UID:' + ref) && at(end) - at(start) === 27e5 && ics.split('\r\n').every(l => Buffer.byteLength(l) <= 75), flat);
  check(`${tag}: calendar file is in the chosen language and marked as a demo`, flat.includes(lang === 'fa' ? 'SUMMARY:Aurelia Atelier (نمایشی): لمینت' : 'SUMMARY:Aurelia Atelier (demo): Porcelain'), flat);
  await p.click('#wiz .df .btn'); await named('after booking', lang, false);
  await p.click(`.lang [data-act=${other}]`); await named('after switching language', other, false);
  await p.click('#mine'); await p.locator('.apc .btn').first().click(); await p.locator('.slots button:enabled').last().click(); await p.click('[data-k=nx]');
  await named('after moving the visit', other, false);
  await p.locator('.apc .link').click(); await p.click('[data-k=y]'); await named('after cancelling', other, true);
  await p.keyboard.press('Escape'); await p.waitForTimeout(60);
  check(`${tag}: focus is not lost when the button hides`, await p.evaluate(() => document.activeElement !== document.body));
  await p.click(`.lang [data-act=${lang}]`); await named('after cancelling and switching', lang, true);
  check(`${tag}: no script errors`, !p.problems.length, p.problems);
  await close(p);
}

/* The panel's own report, compared with the accessibility tree the browser really builds. */
async function selfAudit(lang) {
  const p = await open({ lang }), tag = `${lang} self-audit`, digits = s => s.replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
  const cdp = await p.context().newCDPSession(p);
  const treeNameless = async () => (await cdp.send('Accessibility.getFullAXTree')).nodes.filter(n => !n.ignored && ['button', 'link', 'textbox', 'searchbox', 'combobox', 'checkbox', 'radio', 'slider', 'spinbutton'].includes(n.role?.value) && !n.name?.value?.trim()).length;
  const panel = async () => { await p.evaluate(() => document.querySelector('#insp').click()); await p.click('#it3'); const rows = await p.locator('.ck li').evaluateAll(l => l.map(e => ({ bad: e.classList.contains('bad'), text: e.querySelector('code').innerText }))); await p.keyboard.press('Escape'); return rows; };
  const base = await treeNameless(), rows = await panel(), names = rows.at(-2);
  check(`${tag}: browser tree has no nameless control`, base === 0, String(base));
  check(`${tag}: panel agrees on the untouched page`, !names.bad, names);
  check(`${tag}: other rows pass`, rows.every(r => !r.bad), rows.filter(r => r.bad));
  // Real faults must be caught, and valid or hidden controls must not be.
  await p.evaluate(() => {
    const d = document.createElement('div'); d.id = 'probe';
    d.append(...['bad-button', 'bad-input', 'bad-area', 'ok-wrap', 'ok-ref', 'ok-title', 'off-hidden', 'off-aria', 'off-vis'].map(id => {
      const e = document.createElement(id === 'bad-area' ? 'textarea' : id.includes('input') || id === 'ok-wrap' || id === 'ok-ref' ? 'input' : 'button'); e.id = id;
      if (id === 'bad-area') e.textContent = 'typed text is not a name';
      if (id === 'ok-title') e.title = 'Title';
      if (id === 'off-hidden') e.hidden = true;
      if (id === 'off-aria') e.setAttribute('aria-hidden', 'true');
      if (id === 'off-vis') e.style.visibility = 'hidden';
      if (id === 'ok-ref') { const s = document.createElement('span'); s.id = 'ref1'; s.hidden = true; s.textContent = 'By reference'; d.append(s); e.setAttribute('aria-labelledby', 'ref1'); }
      if (id === 'ok-wrap') { const l = document.createElement('label'); l.append('Wrapped ', e); return l; }
      return e;
    }));
    document.querySelector('main').append(d);
  });
  const found = (await panel()).at(-2);
  check(`${tag}: panel finds the three planted faults and nothing else`, found.bad && ['bad-button', 'bad-input', 'bad-area'].every(i => found.text.includes('#' + i)) && !/#(ok|off)-/.test(found.text) && /(^|\D)3 /.test(digits(found.text)), found);
  check(`${tag}: browser tree agrees`, await treeNameless() === 3, String(await treeNameless()));
  await close(p);
}

/* Every dialog: opens, takes focus, closes with Escape, gives focus back. Every open dialog follows the language. */
async function dialogs(lang) {
  const p = await open({ lang }), tag = `${lang} dialogs`, other = lang === 'en' ? 'fa' : 'en';
  const openers = { proto: '.card[data-id=laser] .link', doc: '#team .doc .link', ins: '#insp', cmdk: '[data-act=cmdk]', wiz: '#avail', cmp: '.tray .btn' };
  await p.check('#cmp-laser'); await p.check('#cmp-crown');
  for (const [id, sel] of Object.entries(openers)) {
    await p.locator(sel).first().focus(); await p.keyboard.press('Enter');
    const inside = await p.evaluate(i => document.querySelector('#' + i).open && document.querySelector('#' + i).contains(document.activeElement), id);
    await p.keyboard.press('Escape');
    const back = await p.evaluate(([i, s]) => !document.querySelector('#' + i).open && document.activeElement === document.querySelector(s), [id, sel]);
    check(`${tag}: ${id} takes focus and returns it`, inside && back, { inside, back });
  }
  for (const id of ['proto', 'doc', 'cmp', 'ins']) {
    await p.evaluate(s => document.querySelector(s).click(), openers[id]);
    await p.keyboard.press('Control+k'); await p.keyboard.type(await p.evaluate(() => document.documentElement.lang) === 'en' ? 'switch to persian' : 'تغییر زبان به انگلیسی'); await p.keyboard.press('Enter');
    const s = await p.evaluate(i => ({ open: document.querySelector('#' + i).open, title: document.querySelector('#' + i + 'T').textContent, lang: document.documentElement.lang }), id);
    check(`${tag}: ${id} follows a language change`, s.open && (/[\u0600-\u06ff]/.test(s.title) === (s.lang === 'fa')), s);
    await p.keyboard.press('Escape');
  }
  await p.evaluate(l => document.querySelector(`.lang [data-act=${l}]`).click(), other);
  check(`${tag}: compare choices survive`, await p.isChecked('#cmp-laser') && await p.isChecked('#cmp-crown'));
  await p.locator('.foot [data-act=tour]').click();
  for (let i = 1; i <= 4; i++) { check(`${tag}: tour step ${i}`, await p.locator('.tip').isVisible()); await p.click('.tip [data-k=tn]'); }
  check(`${tag}: tour ends`, await p.locator('.tip').count() === 0);
  check(`${tag}: no script errors`, !p.problems.length, p.problems);
  await close(p);
}

/* Tab through the page: focus is visible, on screen, and not under the header, booking bar, or inspector. */
async function keyboard(lang, w) {
  const p = await open({ lang, w, h: 780 }), bad = []; let n = 0;
  await p.evaluate(() => document.querySelector('#top .logo').focus());
  for (; n < 260; n++) {
    await p.keyboard.press('Tab');
    const s = await p.evaluate(() => {
      const e = document.activeElement; if (e === document.body || e.id === 'insp') return { end: true };
      const r = e.getBoundingClientRect(), css = getComputedStyle(e), near = [e, e.nextElementSibling, e.querySelector('i')].filter(Boolean).some(x => { const c = getComputedStyle(x); return c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) >= 2; });
      const x = Math.min(Math.max(r.left + r.width / 2, 1), innerWidth - 2), y = r.top + Math.min(r.height / 2, 200), top = document.elementFromPoint(x, y);
      return { id: e.id || e.textContent.trim().slice(0, 20) || e.name, ring: near || css.boxShadow !== 'none', seen: css.opacity === '0' || !!top && (e.contains(top) || top.contains(e) || !!top.closest('label')?.contains(e)), top: top?.className?.baseVal ?? top?.className };
    });
    if (s.end) break;
    if (!s.ring || !s.seen) bad.push(s);
  }
  check(`${lang} ${w}px keyboard: ${n} stops, all visible`, n > 60 && !bad.length, bad.slice(0, 6));
  await close(p);
}

/* Pictures: alternative text per language, loading after scroll, and a fallback that never loops. */
async function pictures(lang) {
  const p = await open({ lang }), tag = `${lang} images`, persian = /[\u0600-\u06ff]/;
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } });
  await p.waitForFunction(() => [...document.images].every(i => i.complete), null, { timeout: 20000 });
  const a = await p.evaluate(() => [...document.images].map(i => ({ alt: i.getAttribute('alt'), ok: i.naturalWidth > 0, box: !!(i.getAttribute('width') && i.getAttribute('height')), lazy: i.loading, hero: i.id === 'heroImg' })));
  check(`${tag}: all loaded after scrolling`, a.length >= 16 && a.every(i => i.ok), a.filter(i => !i.ok));
  check(`${tag}: sizes reserved, lazy below the hero`, a.every(i => i.box && (i.hero || i.lazy === 'lazy')), a);
  check(`${tag}: one decorative image, the rest described in ${lang}`, a.filter(i => i.alt === '').length === 1 && a.filter(i => i.alt).every(i => persian.test(i.alt) === (lang === 'fa')), a.map(i => i.alt));
  await p.click(`#top .lang [data-act=${lang === 'en' ? 'fa' : 'en'}]`);
  check(`${tag}: descriptions follow the language`, await p.evaluate(() => [...document.images].filter(i => i.alt).every(i => /[\u0600-\u06ff]/.test(i.alt) === (document.documentElement.lang === 'fa'))));
  await close(p);
  const q = await open({ lang, block: true });
  await q.evaluate(async () => { document.querySelectorAll('img').forEach(i => { i.loading = 'eager'; }); await new Promise(r => setTimeout(r, 900)); });
  const n = q.images; await q.waitForTimeout(700);
  const f = await q.evaluate(() => ({ img: document.images.length, art: document.querySelectorAll('.im svg.art').length, named: [...document.querySelectorAll('.im svg.art')].filter(s => s.getAttribute('aria-label')).length }));
  check(`${tag}: failed photos become labelled drawings`, f.img === 0 && f.art >= 17 && f.named === f.art - 1, f);
  check(`${tag}: a failed photo is not requested again`, q.images === n && n <= 20, `${n} then ${q.images}`);
  await close(q);
}

/* Text left in the wrong language. Brands, code, units, and contact details are expected in Latin script. */
async function wording(lang) {
  const p = await open({ lang }), known = /^(GET|POST)$|Aurelia|iTero|E-max|CBCT|LED|PicoSure|Unsplash|EN|FA|BL\d|[AB]\d|English|⌘K|Escape|esc|example|API|JSON|HTML|HTTP|WCAG|Open Graph|viewport|HMAC|appointment\.confirmed/;
  const read = () => p.evaluate(() => {
    const out = [], top = document.querySelector('dialog[open]') || document.body, w = document.createTreeWalker(top, NodeFilter.SHOW_TEXT);
    const skip = 'script,style,noscript,pre,code,.lanes,.ents,.log,.toks,[lang]:not(html),.ltr';
    for (let n; (n = w.nextNode());) if (!n.parentElement.closest(skip) && n.parentElement.checkVisibility()) out.push(n.data);
    top.querySelectorAll('[aria-label],[placeholder],[title],img[alt],[aria-valuetext]').forEach(e => { if (!e.closest('[lang]:not(html)')) for (const a of ['aria-label', 'placeholder', 'title', 'alt', 'aria-valuetext']) if (e.getAttribute(a)) out.push(e.getAttribute(a)); });
    return out;
  });
  const all = [...await read(), await p.title()];
  for (const s of ['#heroBook', '[data-act=cmdk]', '.card[data-id=implant] .link', '#team .doc .link']) { await p.evaluate(x => document.querySelector(x).click(), s); all.push(...await read()); await p.keyboard.press('Escape'); }
  await p.evaluate(() => document.querySelector('#insp').click());
  for (let i = 0; i < 4; i++) { await p.click('#it' + i); all.push(...await read()); }
  const odd = [...new Set(all.map(s => s.trim()).filter(s => s && (lang === 'en' ? /[\u0600-\u06ff]/.test(s) : /[A-Za-z]{2,}/.test(s) && !known.test(s))))];
  check(`${lang} wording: nothing left in the other language`, !odd.length, odd);
  await close(p);
}

/* What the file says to search engines and link previews. */
async function meta() {
  const p = await open({ lang: 'fa' });
  const m = await p.evaluate(() => ({ robots: document.querySelector('meta[name=robots]').content, ld: document.querySelector('script[type="application/ld+json"]').textContent, title: document.title, og: document.querySelector('meta[property="og:title"]').content, loc: document.querySelector('meta[property="og:locale"]').content }));
  check('meta: still noindex, nofollow', m.robots === 'noindex, nofollow', m.robots);
  check('meta: structured data claims no business, contact, or rating', !/Dentist|MedicalClinic|LocalBusiness|telephone|address|geo|openingHours|[rR]ating|medicalSpecialty/.test(m.ld) && JSON.parse(m.ld)['@type'] === 'WebPage', m.ld);
  check('meta: title says it is a concept, preview follows the language', m.title.includes('طرح مفهومی') && m.og === m.title && m.loc === 'fa_IR', m);
  await close(p);
  const q = await browser.newPage(); await q.goto(page0);
  check('meta: English and left to right by default', await q.evaluate(() => document.documentElement.lang + document.documentElement.dir) === 'enltr'); await q.close();
}

const jobs = [];
for (const lang of ['en', 'fa']) {
  for (const f of [booking, selfAudit, dialogs, pictures, wording]) jobs.push([`${lang} ${f.name}`, () => f(lang)]);
  for (const w of [390, 1280]) jobs.push([`${lang} keyboard ${w}`, () => keyboard(lang, w)]);
  for (const theme of ['light', 'dark']) for (const w of [320, 390, 768, 1280, 1440]) jobs.push([`${lang} ${theme} ${w}`, () => layout(lang, theme, w)]);
}
jobs.push(['meta', meta]);
await Promise.all([1, 2, 3, 4].map(async () => { for (let j; (j = jobs.shift());) await group(...j); }));
await browser.close();
const failed = results.filter(r => !r.ok);
failed.forEach(r => console.log(`FAIL  ${r.name}\n      ${r.detail.slice(0, 700)}`));
console.log(`${results.length - failed.length} of ${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);

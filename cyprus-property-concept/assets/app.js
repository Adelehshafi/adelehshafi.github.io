/* ---------- language: English text lives in the page, Persian in data-fa ---------- */
const LANG_KEY = 'nilsahel-lang', TITLES = {"en": "Nilsahel · North Cyprus Real Estate and Residency (Concept Site)", "fa": "نیل‌ساحل | طرح مفهومی سایت املاک و اقامت قبرس شمالی"};
let lang = document.documentElement.lang === 'fa' ? 'fa' : 'en';
const T = (en, fa) => (lang === 'fa' ? fa : en);
const LANG_ATTRS = ['aria-label', 'placeholder', 'title', 'alt'];
function applyText() {
  document.documentElement.lang = lang; document.documentElement.dir = T('ltr', 'rtl'); document.title = TITLES[lang];
  document.querySelectorAll('[data-fa]').forEach(el => { el._en ??= el.textContent; el.textContent = T(el._en, el.dataset.fa); });
  LANG_ATTRS.forEach(a => document.querySelectorAll(`[data-fa-${a}]`).forEach(el => {
    const k = '_en_' + a; el[k] ??= el.getAttribute(a); el.setAttribute(a, T(el[k], el.getAttribute('data-fa-' + a))); }));
  document.querySelector('#i-arrow path').setAttribute('d', T('M5 12h14M13 6l6 6-6 6', 'M19 12H5M11 6l-6 6 6 6'));
  const b = document.getElementById('langBtn'); b.textContent = T('فارسی', 'English'); b.lang = T('fa', 'en');
}
function switchLang() {
  lang = T('fa', 'en');
  try { localStorage.setItem(LANG_KEY, lang); } catch (e) { /* storage blocked */ }
  if (location.search) history.replaceState(null, '', location.pathname + location.hash);
}
applyText();
document.getElementById('langBtn').addEventListener('click', () => { switchLang(); location.reload(); });

(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const fa = (n, d = 0) => Number(n).toLocaleString(T('en-US', 'fa-IR'), { maximumFractionDigits: d, minimumFractionDigits: d });
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover:hover) and (pointer:fine)').matches;
const hasGsap = typeof window.gsap !== 'undefined';

/* ---------------- Smooth scroll ---------------- */
let lenis = null;
if (hasGsap) gsap.registerPlugin(ScrollTrigger);
if (!reduced && window.Lenis && hasGsap) {
  lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
  window.__lenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const scrollToEl = (el) => {
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { offset: -70, duration: 1.6 });
  else el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
};
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const id = a.getAttribute('href');
  if (id.length < 2) return;
  const el = id === '#top' ? document.body : $(id);
  if (!el) return;
  e.preventDefault();
  document.documentElement.classList.remove('menu-open');
  $('#burger')?.setAttribute('aria-expanded', 'false');
  if (lenis) lenis.start();
  scrollToEl(el);
}));

/* ---------------- Hero title split (by words: Persian letters must stay joined) ---------------- */
const title = $('#heroTitle');
$$('tr-text', title).forEach(t => t.replaceWith(...t.childNodes));
$$('.line', title).forEach(line => {
  const frag = document.createDocumentFragment();
  [...line.childNodes].forEach(node => {
    if (node.nodeType === 3) {
      node.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
        const s = document.createElement('span'); s.className = 'w'; s.textContent = part; frag.appendChild(s);
      });
    } else {
      const s = document.createElement('span'); s.className = 'w'; s.appendChild(node.cloneNode(true)); frag.appendChild(s);
    }
  });
  line.innerHTML = ''; line.appendChild(frag);
});

/* ---------------- Counters ---------------- */
function countUp(el, dur = 2) {
  const to = +el.dataset.count, suf = el.dataset.suffix || '';
  if (!hasGsap || reduced) { el.textContent = fa(to) + suf; return; }
  const o = { v: 0 };
  gsap.to(o, { v: to, duration: dur, ease: 'power3.out', onUpdate: () => { el.textContent = fa(Math.round(o.v)) + suf; } });
}

/* ---------------- Intro ---------------- */
const loader = $('#loader');
function intro() {
  if (!hasGsap || reduced) {
    loader.style.display = 'none';
    $$('.hero [data-count]').forEach(el => countUp(el));
    return;
  }
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.to(loader, { yPercent: -100, duration: 1.1, ease: 'expo.inOut' })
    .set(loader, { display: 'none' })
    .from('.hero__media video, .hero__media img', { scale: 1.35, duration: 2.4, ease: 'power3.out' }, '-=.9')
    .from('#heroTitle .w', { yPercent: 115, rotate: -4, duration: 1.4, stagger: .07 }, '-=2.1')
    .from('.hero-in', { y: 40, opacity: 0, duration: 1.2, stagger: .12 }, '-=1.1')
    .from('.header__row', { y: -40, opacity: 0, duration: 1 }, '-=1.2')
    .from('.hero__foot', { opacity: 0, y: 20, duration: 1 }, '-=.9')
    .add(() => $$('.hero [data-count]').forEach(el => countUp(el, 2.2)), '-=.9')
    .from('.hero__badge', { scale: 0, rotate: -90, opacity: 0, duration: 1.2 }, '-=1.4');
}
const minWait = new Promise(r => setTimeout(r, reduced ? 0 : 1500));
const loaded = new Promise(r => { if (document.readyState === 'complete') r(); else addEventListener('load', r, { once: true }); setTimeout(r, 3500); });
Promise.all([minWait, loaded]).then(intro);

const vid = $('#heroVideo');
if (vid) { vid.play?.().catch(() => {}); }

/* ---------------- Header / progress / mobile bar ---------------- */
const header = $('#header'), progress = $('#progress'), mbar = $('#mbar');
let lastY = 0;
function onScroll() {
  const y = window.scrollY, h = document.documentElement.scrollHeight - innerHeight;
  header.classList.toggle('is-scrolled', y > 60);
  header.classList.toggle('is-hidden', y > 700 && y > lastY && !document.documentElement.classList.contains('menu-open'));
  progress.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
  mbar?.classList.toggle('is-v', y > innerHeight * .6);
  lastY = y;
}
addEventListener('scroll', onScroll, { passive: true }); onScroll();

$('#burger').addEventListener('click', () => {
  const open = document.documentElement.classList.toggle('menu-open');
  $('#burger').setAttribute('aria-expanded', open);
  if (lenis) open ? lenis.stop() : lenis.start();
});

/* ---------------- Scroll animations ---------------- */
if (hasGsap && !reduced) {
  ScrollTrigger.batch('.reveal', {
    start: 'top 88%',
    onEnter: b => gsap.to(b, { opacity: 1, y: 0, duration: 1.2, ease: 'expo.out', stagger: .09, overwrite: 'auto' })
  });
  // hero parallax on scroll
  gsap.to('.hero__content', { yPercent: 18, opacity: .2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('#heroMedia', { yPercent: 20, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  // image parallax
  $$('[data-parallax]').forEach(img => gsap.fromTo(img, { yPercent: -9 }, { yPercent: 9, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
  gsap.fromTo('#whyImg', { yPercent: -10, scale: 1.1 }, { yPercent: 10, scale: 1, ease: 'none', scrollTrigger: { trigger: '.why', start: 'top bottom', end: 'bottom top', scrub: true } });
  // image wipe reveals
  $$('.about__img, .rcard, .post__img').forEach(el => gsap.from(el, { clipPath: 'inset(12% 12% 12% 12% round 32px)', duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 85%' } }));
  // counters
  $$('[data-count]').forEach(el => { if (el.closest('.hero')) return; ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => countUp(el) }); });
  // journey line
  gsap.to('#stepsFill', { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '#steps', start: 'top 60%', end: 'bottom 60%', scrub: true } });
  $$('.step').forEach(s => ScrollTrigger.create({ trigger: s, start: 'top 62%', onEnter: () => s.classList.add('is-on'), onLeaveBack: () => s.classList.remove('is-on') }));
  $$('.step__ico span').forEach(s => gsap.fromTo(s, { y: 60 }, { y: -60, ease: 'none', scrollTrigger: { trigger: s, start: 'top bottom', end: 'bottom top', scrub: true } }));
  // giant footer word
  gsap.from('.footer__giant', { yPercent: 40, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top 80%', end: 'bottom bottom', scrub: true } });
} else {
  $$('.reveal').forEach(el => { el.style.opacity = 1; el.style.transform = 'none'; });
  $$('[data-count]').forEach(el => { if (!el.closest('.hero')) countUp(el); });
  $$('.step').forEach(s => s.classList.add('is-on'));
  const f = $('#stepsFill'); if (f) f.style.transform = 'scaleY(1)';
}

/* ---------------- Cursor, magnetic buttons, tilt ---------------- */
if (finePointer && !reduced) {
  const c = $('#cursor'), d = $('#cursorDot');
  let mx = innerWidth / 2, my = innerHeight / 2, cx = mx, cy = my;
  addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; d.style.transform = `translate(${mx}px,${my}px)`; }, { passive: true });
  (function loop() { cx += (mx - cx) * .16; cy += (my - cy) * .16; c.style.transform = `translate(${cx}px,${cy}px)`; requestAnimationFrame(loop); })();
  document.addEventListener('pointerover', e => { if (e.target.closest('a,button,label,[data-tilt],input,select,.pin')) c.classList.add('is-hover'); });
  document.addEventListener('pointerout', e => { if (e.target.closest('a,button,label,[data-tilt],input,select,.pin')) c.classList.remove('is-hover'); });

  if (hasGsap) $$('.btn').forEach(b => {
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * .22, y: (e.clientY - r.top - r.height / 2) * .3, duration: .5, ease: 'power3.out' }); });
    b.addEventListener('pointerleave', () => gsap.to(b, { x: 0, y: 0, duration: .9, ease: 'elastic.out(1,.4)' }));
  });
  $$('[data-tilt]').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
      el.style.transform = `rotateY(${px * 12}deg) rotateX(${-py * 12}deg) translateZ(0)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transition = 'transform .8s cubic-bezier(.22,1,.36,1)'; el.style.transform = ''; setTimeout(() => el.style.transition = '', 800); });
  });
}

/* ---------------- Property filter & favourites ---------------- */
const props = $$('.prop');
function applyFilter(f) {
  $$('.chip').forEach(c => c.classList.toggle('is-active', c.dataset.filter === f));
  const show = props.filter(p => f === 'all' || p.dataset.type.split(' ').includes(f));
  if (!hasGsap || reduced) { props.forEach(p => p.style.display = show.includes(p) ? '' : 'none'); return; }
  gsap.to(props, { opacity: 0, y: 20, duration: .25, ease: 'power2.in', onComplete: () => {
    props.forEach(p => p.style.display = show.includes(p) ? '' : 'none');
    gsap.fromTo(show, { opacity: 0, y: 30, scale: .97 }, { opacity: 1, y: 0, scale: 1, duration: .8, stagger: .07, ease: 'expo.out', clearProps: 'transform,scale' });
    ScrollTrigger.refresh();
  } });
}
$$('.chip').forEach(c => c.addEventListener('click', () => applyFilter(c.dataset.filter)));
$$('.fav').forEach(b => b.addEventListener('click', e => { e.preventDefault(); b.classList.toggle('is-on'); }));
$('#searchBtn').addEventListener('click', () => { applyFilter($('#sType').value); scrollToEl($('#properties')); });

/* ---------------- Interactive 3D map ---------------- */
const REG_LIST = {
  kyrenia:  { fa: 'گیرنه (کیرنیا)', en: 'Kyrenia', img: 'kyrenia', desc: T('A historic harbor town with a castle, waterfront cafés, and green mountains behind it. The most popular area for family life.','شهر بندری و تاریخی با قلعه، کافه‌های کنار اسکله و کوه‌های سبز در پس‌زمینه؛ محبوب‌ترین منطقه برای زندگی خانوادگی.'), tags: [T('Historic harbor','بندر تاریخی'), T('Family life','زندگی خانوادگی'), T('Mountain and sea views','دید کوه و دریا')], lx: 0, ly: -34, a: 'middle' },
  esentepe: { fa: 'اسنتپه', en: 'Esentepe', img: 'lifestyle-pool', desc: T('A quiet area between the mountains and the sea, with modern villas and lush scenery. An excellent choice for a peaceful second home.','منطقه‌ای آرام میان کوه و دریا با ویلاهای مدرن و طبیعت سرسبز؛ انتخابی عالی برای ویلای دوم و آرامش.'), tags: [T('Villas','ویلا'), T('Nature','طبیعت'), T('Peace and quiet','آرامش')], lx: 0, ly: -34, a: 'middle' },
  nicosia:  { fa: 'نیکوزیا (لفکوشا)', en: 'Nicosia', img: 'nicosia', desc: T('The capital of North Cyprus: a center for government, business, and universities, with a historic quarter, old markets, and the Selimiye Mosque.','پایتخت قبرس شمالی؛ مرکز اداری، تجاری و دانشگاهی با بافت تاریخی، بازارهای قدیمی و مسجد سلیمیه.'), tags: [T('Capital','پایتخت'), T('Business','تجاری'), T('Universities','دانشگاهی')], lx: 0, ly: 44, a: 'middle' },
  famagusta:{ fa: 'فاماگوستا (ماغوسا)', en: 'Famagusta', img: 'famagusta', desc: T('A university city with historic walls and an old town, strong demand for student rentals, and affordable prices.','شهری دانشگاهی با دیوارهای تاریخی و بافت کهن؛ تقاضای بالای اجاره دانشجویی و قیمت‌های مناسب.'), tags: [T('Student rentals','اجاره دانشجویی'), T('Historic','تاریخی'), T('Affordable','قیمت مناسب')], lx: 0, ly: 46, a: 'middle' },
  iskele:   { fa: 'ایسکله / لانگ‌بیچ', en: 'Iskele · Long Beach', enName: 'Iskele / Long Beach', enShort: 'Iskele', img: 'iskele', desc: T('A long sandy beach and modern seafront developments. A growing area for investment.','ساحل شنی طولانی و پروژه‌های مدرن ساحلی؛ منطقه‌ای رو به رشد برای سرمایه‌گذاری.'), tags: [T('Sandy beach','ساحل شنی'), T('New developments','پروژه‌های جدید'), T('Investment','سرمایه‌گذاری')], lx: 0, ly: -34, a: 'middle', short: 'ایسکله' },
  karpaz:   { fa: 'کارپاز', en: 'Karpaz', img: 'karpaz', desc: T('Unspoiled nature, the famous Golden Beach, and complete calm at the easternmost tip of the island. A special choice for nature lovers.','طبیعت بکر، ساحل طلایی معروف و آرامش مطلق در شرقی‌ترین نقطه جزیره؛ انتخابی خاص برای عاشقان طبیعت.'), tags: [T('Unspoiled nature','طبیعت بکر'), T('Golden Beach','ساحل طلایی'), T('Peace and quiet','آرامش')], lx: -6, ly: 46, a: 'end' }
};
const REG = Object.fromEntries(Object.entries(REG_LIST).map(([k, r]) => [k, { ...r, name: T(r.enName || r.en, r.fa) }]));
const G = window.GEO;
if (G) {
  const NS = 'http://www.w3.org/2000/svg';
  $('#mapNorth').setAttribute('d', G.map.north);
  $('#mapSouth').setAttribute('d', G.map.south);
  const grid = $('#mapGrid');
  for (let x = 0; x <= 1000; x += 50) { const l = document.createElementNS(NS, 'line'); l.setAttribute('x1', x); l.setAttribute('x2', x); l.setAttribute('y1', -40); l.setAttribute('y2', 660); grid.appendChild(l); }
  for (let y = -40; y <= 660; y += 50) { const l = document.createElementNS(NS, 'line'); l.setAttribute('y1', y); l.setAttribute('y2', y); l.setAttribute('x1', 0); l.setAttribute('x2', 1000); grid.appendChild(l); }
  const pinsG = $('#mapPins'), tabs = $('#rtabs'), imgs = $('#rImgs');
  Object.entries(REG).forEach(([k, r]) => {
    const [x, y] = G.map.pins[k];
    const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'pin'); g.dataset.k = k; g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button'); g.setAttribute('aria-label', r.name);
    g.innerHTML = `<line class="stem" x1="${x}" y1="${y}" x2="${x + r.lx * .5}" y2="${y + r.ly * .55}"/><circle class="ring" cx="${x}" cy="${y}" r="10"/><circle class="core" cx="${x}" cy="${y}" r="7"/><text x="${x + r.lx}" y="${y + r.ly}" text-anchor="${r.a}">${T(r.enShort, r.short) || r.name.split(' (')[0]}</text>`;
    pinsG.appendChild(g);
    const b = document.createElement('button'); b.className = 'rtab'; b.dataset.k = k; b.textContent = r.name.split(' (')[0]; tabs.appendChild(b);
    const im = new Image(); im.src = (window.__IMG && window.__IMG[r.img]) || `assets/${r.img}.webp`; im.alt = r.name; im.dataset.k = k; im.className = 'is-hidden'; im.decoding = 'async'; imgs.appendChild(im);
  });
  let cur = null, auto = true;
  function setRegion(k) {
    if (k === cur) return; cur = k; const r = REG[k];
    $$('.pin').forEach(p => p.classList.toggle('is-active', p.dataset.k === k));
    $$('.rtab').forEach(p => p.classList.toggle('is-active', p.dataset.k === k));
    $$('img', imgs).forEach(i => i.classList.toggle('is-hidden', i.dataset.k !== k));
    const body = [$('#rName'), $('#rEn'), $('#rDesc'), $('#rTags')];
    const fill = () => { $('#rName').textContent = r.name; $('#rEn').textContent = r.en; $('#rDesc').textContent = r.desc; $('#rTags').innerHTML = r.tags.map(t => `<span>${t}</span>`).join(''); };
    if (hasGsap && !reduced) gsap.to(body, { opacity: 0, y: 8, duration: .2, onComplete: () => { fill(); gsap.to(body, { opacity: 1, y: 0, duration: .6, stagger: .05, ease: 'expo.out' }); } });
    else fill();
  }
  const pick = k => { auto = false; setRegion(k); };
  pinsG.addEventListener('click', e => { const p = e.target.closest('.pin'); if (p) pick(p.dataset.k); });
  pinsG.addEventListener('keydown', e => { const p = e.target.closest('.pin'); if (p && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(p.dataset.k); } });
  tabs.addEventListener('click', e => { const b = e.target.closest('.rtab'); if (b) pick(b.dataset.k); });
  setRegion('kyrenia');
  const keys = Object.keys(REG);
  setInterval(() => { if (auto && !document.hidden) setRegion(keys[(keys.indexOf(cur) + 1) % keys.length]); }, 4500);
  // 3D tilt following pointer
  const stage = $('#mapStage'), box = $('#map3d');
  if (finePointer && !reduced) {
    box.addEventListener('pointermove', e => { const r = box.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5; stage.style.transform = `rotateX(${24 - py * 14}deg) rotateZ(${-6 + px * 6}deg) rotateY(${px * 8}deg)`; });
    box.addEventListener('pointerleave', () => stage.style.transform = '');
  }
  if (hasGsap && !reduced) {
    gsap.from('#mapNorth', { opacity: 0, y: 40, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: '#map3d', start: 'top 80%' } });
    gsap.from('.pin', { opacity: 0, y: -30, duration: 1, stagger: .1, ease: 'back.out(2)', scrollTrigger: { trigger: '#map3d', start: 'top 70%' } });
    gsap.from(stage, { rotateX: 60, duration: 2, ease: 'expo.out', scrollTrigger: { trigger: '#map3d', start: 'top 85%' } });
  }
}

/* ---------------- Dotted 3D globe ---------------- */
(function globe() {
  const cvs = $('#globeCanvas'), box = $('#globeBox');
  if (!cvs || !G) return;
  const ctx = cvs.getContext('2d');
  const D2R = Math.PI / 180, raw = G.dots, N = raw.length / 2;
  const sinLat = new Float32Array(N), cosLat = new Float32Array(N), lon = new Float32Array(N);
  for (let i = 0; i < N; i++) { const la = raw[2 * i] / 10 * D2R; sinLat[i] = Math.sin(la); cosLat[i] = Math.cos(la); lon[i] = raw[2 * i + 1] / 10 * D2R; }
  const A = { lat: 35.69, lon: 51.39, name: T('Tehran','تهران') }, B = { lat: 35.18, lon: 33.5, name: T('Cyprus','قبرس') };
  const vec = (la, lo) => [Math.cos(la * D2R) * Math.cos(lo * D2R), Math.cos(la * D2R) * Math.sin(lo * D2R), Math.sin(la * D2R)];
  const va = vec(A.lat, A.lon), vb = vec(B.lat, B.lon);
  const om = Math.acos(va[0] * vb[0] + va[1] * vb[1] + va[2] * vb[2]);
  const arcPts = [];
  for (let i = 0; i <= 80; i++) {
    const t = i / 80, s1 = Math.sin((1 - t) * om) / Math.sin(om), s2 = Math.sin(t * om) / Math.sin(om);
    const v = [va[0] * s1 + vb[0] * s2, va[1] * s1 + vb[1] * s2, va[2] * s1 + vb[2] * s2];
    arcPts.push({ lat: Math.asin(v[2]), lon: Math.atan2(v[1], v[0]), h: 1 + .34 * Math.sin(Math.PI * t) });
  }
  let W = 0, H = 0, R = 0, dpr = 1;
  function size() { dpr = Math.min(devicePixelRatio || 1, 2); const w = box.clientWidth; W = H = Math.round(w * dpr); cvs.width = W; cvs.height = H; R = W * .44; }
  size(); addEventListener('resize', size);
  let l0 = 30 * D2R, p0 = 22 * D2R, vl = 0, vp = 0, dragging = false, lastX = 0, lastY = 0, idle = 0;
  box.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; lastY = e.clientY; box.setPointerCapture(e.pointerId); });
  box.addEventListener('pointermove', e => { if (!dragging) return; const dx = e.clientX - lastX, dy = e.clientY - lastY; lastX = e.clientX; lastY = e.clientY; vl = -dx * .006; vp = dy * .006; l0 += vl; p0 = Math.max(-1.1, Math.min(1.1, p0 + vp)); idle = 0; });
  const end = () => dragging = false; box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
  function proj(sinP, cosP, lam, r) {
    const dl = lam - l0, sp0 = Math.sin(p0), cp0 = Math.cos(p0), cdl = Math.cos(dl);
    return { x: W / 2 + R * r * cosP * Math.sin(dl), y: H / 2 - R * r * (cp0 * sinP - sp0 * cosP * cdl), z: sp0 * sinP + cp0 * cosP * cdl };
  }
  let visible = false, t0 = performance.now();
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) requestAnimationFrame(draw); }, { rootMargin: '100px' }).observe(box);
  function draw(now) {
    if (!visible) return;
    const t = (now - t0) / 1000;
    if (!dragging) {
      vl *= .94; vp *= .94; l0 += vl; p0 += vp; idle += 1 / 60;
      if (Math.abs(vl) < .0005 && !reduced) { const target = (42 + 22 * Math.sin(t * .18)) * D2R; l0 += (target - l0) * .012; p0 += (24 * D2R - p0) * .02; }
    }
    ctx.clearRect(0, 0, W, H);
    // atmosphere
    let g = ctx.createRadialGradient(W / 2, H / 2, R * .9, W / 2, H / 2, R * 1.32);
    g.addColorStop(0, 'rgba(46,147,179,.28)'); g.addColorStop(.4, 'rgba(46,147,179,.08)'); g.addColorStop(1, 'rgba(46,147,179,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(W / 2, H / 2, R * 1.32, 0, Math.PI * 2); ctx.fill();
    // sphere body
    g = ctx.createRadialGradient(W / 2 - R * .35, H / 2 - R * .4, R * .1, W / 2, H / 2, R);
    g.addColorStop(0, '#1b4166'); g.addColorStop(.7, '#0e2440'); g.addColorStop(1, '#0a1a2e');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(W / 2, H / 2, R, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(228,201,143,.18)'; ctx.lineWidth = 1 * dpr; ctx.stroke();
    // dots
    const s = Math.max(1.4, R / 210) * 1.15;
    for (let i = 0; i < N; i++) {
      const p = proj(sinLat[i], cosLat[i], lon[i], 1);
      if (p.z < 0) { if (p.z > -.6) { ctx.fillStyle = 'rgba(228,201,143,.05)'; ctx.fillRect(p.x, p.y, s * .8, s * .8); } continue; }
      const a = .18 + .82 * p.z;
      ctx.fillStyle = `rgba(228,201,143,${a.toFixed(2)})`;
      ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
    }
    // arc animation
    const cyc = 4.2, ph = (t % cyc) / cyc, prog = Math.min(1, ph / .55), fade = ph > .8 ? 1 - (ph - .8) / .2 : 1;
    const n = Math.floor(prog * (arcPts.length - 1));
    ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const a1 = arcPts[i], a2 = arcPts[i + 1];
      const q1 = proj(Math.sin(a1.lat), Math.cos(a1.lat), a1.lon, a1.h), q2 = proj(Math.sin(a2.lat), Math.cos(a2.lat), a2.lon, a2.h);
      const vis = q => q.z > 0 || ((q.x - W / 2) ** 2 + (q.y - H / 2) ** 2) > R * R;
      if (!vis(q1) || !vis(q2)) continue;
      ctx.strokeStyle = `rgba(243,215,150,${(.35 + .65 * i / arcPts.length) * fade})`; ctx.lineWidth = 2.4 * dpr;
      ctx.beginPath(); ctx.moveTo(q1.x, q1.y); ctx.lineTo(q2.x, q2.y); ctx.stroke();
    }
    if (n > 0 && prog < 1) {
      const h = arcPts[n], q = proj(Math.sin(h.lat), Math.cos(h.lat), h.lon, h.h);
      const gl = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, 16 * dpr); gl.addColorStop(0, 'rgba(255,240,200,1)'); gl.addColorStop(1, 'rgba(255,240,200,0)');
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(q.x, q.y, 16 * dpr, 0, Math.PI * 2); ctx.fill();
    }
    // endpoints
    [A, B].forEach((c, idx) => {
      const q = proj(Math.sin(c.lat * D2R), Math.cos(c.lat * D2R), c.lon * D2R, 1);
      if (q.z < .05) return;
      const pr = (t * .8 + idx * .5) % 1;
      ctx.strokeStyle = `rgba(228,201,143,${1 - pr})`; ctx.lineWidth = 1.5 * dpr;
      ctx.beginPath(); ctx.arc(q.x, q.y, (6 + pr * 22) * dpr, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = idx ? '#E4C98F' : '#fff'; ctx.beginPath(); ctx.arc(q.x, q.y, 5 * dpr, 0, Math.PI * 2); ctx.fill();
      ctx.font = `700 ${14 * dpr}px ${T('"Segoe UI", system-ui', 'Vazirmatn')}, sans-serif`; ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(10,22,38,.75)'; const tw = ctx.measureText(c.name).width + 18 * dpr;
      const ty = q.y - 22 * dpr; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(q.x - tw / 2, ty - 15 * dpr, tw, 24 * dpr, 12 * dpr) : ctx.rect(q.x - tw / 2, ty - 15 * dpr, tw, 24 * dpr); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText(c.name, q.x, ty + 2 * dpr);
    });
    requestAnimationFrame(draw);
  }
})();

/* ---------------- ROI calculator ---------------- */
(function calc() {
  const el = id => document.getElementById(id);
  const inputs = ['cPrice', 'cRent', 'cGrowth', 'cYears'].map(el);
  const chart = el('chart');
  const money = v => T('£' + fa(Math.round(v / 100) * 100), fa(Math.round(v / 100) * 100) + ' پوند');
  const shown = { total: 0, rent: 0, value: 0 };
  function fillTrack(i) { i.style.setProperty('--p', ((i.value - i.min) / (i.max - i.min) * 100) + '%'); }
  function update() {
    inputs.forEach(fillTrack);
    const P = +el('cPrice').value, y = +el('cRent').value / 100, g = +el('cGrowth').value / 100, n = +el('cYears').value;
    el('oPrice').textContent = money(P); const pc = v => { v = Math.round(v * 10) / 10; return fa(v, Number.isInteger(v) ? 0 : 1) + T('%', '٪'); }; el('oRent').textContent = pc(y * 100);
    el('oGrowth').textContent = pc(g * 100); el('oYears').textContent = T(n === 1 ? '1 year' : `${n} years`, fa(n) + ' سال');
    const rows = []; let rentCum = 0;
    for (let k = 1; k <= n; k++) { rentCum += P * Math.pow(1 + g, k - 1) * y; const v = P * Math.pow(1 + g, k); rows.push({ v, rentCum, tot: v + rentCum }); }
    const last = rows[rows.length - 1];
    const target = { total: last.v - P + last.rentCum, rent: P * y, value: last.v };
    if (hasGsap && !reduced) gsap.to(shown, { ...target, duration: .8, ease: 'power3.out', overwrite: true, onUpdate: render });
    else { Object.assign(shown, target); render(); }
    function render() { el('kTotal').textContent = money(shown.total); el('kRent').textContent = money(shown.rent); el('kValue').textContent = money(shown.value); }
    // chart
    const max = Math.max(...rows.map(r => r.tot));
    while (chart.children.length > n) chart.lastChild.remove();
    while (chart.children.length < n) { const b = document.createElement('div'); b.className = 'bar'; b.innerHTML = '<i class="b1"></i><i class="b2"></i><i class="b3"></i><em></em>'; chart.appendChild(b); }
    rows.forEach((r, i) => {
      const b = chart.children[i];
      b.style.height = (r.tot / max * 100) + '%';
      b.children[0].style.height = (P / r.tot * 100) + '%';
      b.children[1].style.height = ((r.v - P) / r.tot * 100) + '%';
      b.children[2].style.height = (r.rentCum / r.tot * 100) + '%';
      b.children[3].textContent = T('Y' + (i + 1), 'سال ' + fa(i + 1));
      b.title = T(`Year ${i + 1}: ${money(r.tot)}`, `سال ${fa(i + 1)}: ${money(r.tot)}`);
    });
  }
  inputs.forEach(i => i.addEventListener('input', update));
  update();
})();

/* ---------------- Multi-step form (front-end only: nothing is sent) ---------------- */
(function form() {
  const f = $('#tourForm'); if (!f) return;
  const steps = $$('.fstep', f), bars = $$('.form__steps i', f), next = $('#fNext'), back = $('#fBack');
  let s = 1;
  const toFaDigits = v => v.replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  function go(n) {
    s = n;
    steps.forEach(x => x.classList.toggle('is-active', +x.dataset.step === n));
    bars.forEach((b, i) => b.classList.toggle('is-on', i < Math.min(n, 3)));
    back.classList.toggle('is-v', n > 1 && n < 4);
    next.innerHTML = n === 3 ? T('Request my free tour ','ثبت درخواست تور رایگان ')+'<svg><use href="#i-arrow"/></svg>' : T('Next step ','مرحله بعد ')+'<svg><use href="#i-arrow"/></svg>';
    if (n === 4) $('#fNav').style.display = 'none';
  }
  next.addEventListener('click', () => {
    if (s === 3) {
      const name = $('#fName').value.trim(), phone = toFaDigits($('#fPhone').value).replace(/\D/g, '');
      if (name.length < 3) { $('#fErr').textContent = T('Please enter your name.','لطفاً نام خود را وارد کنید.'); $('#fName').focus(); return; }
      if (phone.length < 10) { $('#fErr').textContent = T('Please enter a valid mobile number.','لطفاً شماره موبایل معتبر وارد کنید.'); $('#fPhone').focus(); return; }
      $('#fErr').textContent = '';
    }
    go(s + 1);
  });
  back.addEventListener('click', () => go(Math.max(1, s - 1)));
  f.addEventListener('submit', e => e.preventDefault());
})();

/* ---------------- FAQ ---------------- */
$$('.qa button').forEach(b => b.addEventListener('click', () => {
  const qa = b.parentElement, open = !qa.classList.contains('is-open');
  $$('.qa').forEach(q => { q.classList.remove('is-open'); q.firstElementChild.setAttribute('aria-expanded', 'false'); });
  if (open) { qa.classList.add('is-open'); b.setAttribute('aria-expanded', 'true'); }
  setTimeout(() => hasGsap && ScrollTrigger.refresh(), 650);
}));

addEventListener('load', () => hasGsap && ScrollTrigger.refresh());
})();

/* ---- richer image motion ---- */
(function(){
  if (typeof gsap === 'undefined' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelectorAll('.prop__img img,.svc img,.story img,.post__img img').forEach(function(img){
    gsap.fromTo(img,{'--py':'-6%'},{'--py':'6%',ease:'none',scrollTrigger:{trigger:img.parentElement,start:'top bottom',end:'bottom top',scrub:true}});
  });
  document.querySelectorAll('.prop__img,.story,.post__img').forEach(function(el,i){
    gsap.fromTo(el,{clipPath:'inset(100% 0% 0% 0% round 28px)'},{clipPath:'inset(0% 0% 0% 0% round 28px)',duration:1.5,ease:'expo.out',delay:(i%3)*.12,clearProps:'clipPath',scrollTrigger:{trigger:el,start:'top 90%'}});
  });
  document.querySelectorAll('.svc').forEach(function(el,i){
    gsap.fromTo(el,{clipPath:'inset(0% 0% 100% 0% round 32px)'},{clipPath:'inset(0% 0% 0% 0% round 32px)',duration:1.6,ease:'expo.out',delay:i*.12,clearProps:'clipPath',scrollTrigger:{trigger:'.svc-grid',start:'top 85%'}});
  });
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
    var hm=document.getElementById('heroMedia');
    var hero=document.getElementById('hero');
    hero && hero.addEventListener('pointermove',function(e){var px=e.clientX/innerWidth-.5,py=e.clientY/innerHeight-.5;hm.style.setProperty('--mx',(-px*2.2)+'%');hm.style.setProperty('--my',(-py*2.2)+'%');});
  }
})();

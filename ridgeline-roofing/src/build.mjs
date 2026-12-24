// Builds ../index.html from the files in this folder. Run: node src/build.mjs (Node 18 or newer, no packages).
import fs from 'node:fs';
import { createHash } from 'node:crypto';
const at = f => new URL(f, import.meta.url), R = f => fs.readFileSync(at(f), 'utf8');
const before = `const BEFORE = {${[1, 2, 3, 4].map(n => `${n}: 'data:image/webp;base64,${fs.readFileSync(at(`before/b${n}.webp`)).toString('base64')}'`).join(', ')}};`;
const js = `(() => {\n'use strict';\n${['data.js', 'core.js', 'art.js', 'views.js', 'booking.js', 'dialogs.js', 'app.js'].map(R).join('\n')}\n})();\n`.replace('/* ───────────── VIEWS', () => before + '\n/* ───────────── VIEWS');
// Runs before the first paint, so a returning visitor never sees the wrong theme or direction.
const early = `try{const j=JSON.parse(localStorage.getItem('ridgeline.v1'))||{},q=new URLSearchParams(location.search).get('lang'),d=document.documentElement,l=q==='fa'||q==='en'?q:j.lang;if(l==='fa'){d.lang='fa';d.dir='rtl'}if(j.theme==='dark')d.dataset.theme='dark'}catch{}`;
if (/<\/script/i.test(js)) throw new Error('script text closes its own tag');
const sha = s => `'sha256-${createHash('sha256').update(s).digest('base64')}'`, url = 'https://adelehshafi.github.io/ridgeline-roofing/';
const title = 'RidgeLine Roofing demo: instant roof estimate and free inspection', desc = 'Interactive demo of a US roofing site: live roof cost calculator, itemized quote, insurance helper, and inspection booking for Austin and Denver.';
const icon = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 34 34"><rect width="34" height="34" rx="8" fill="#B4532A"/><path d="M6 21.5 17 10l11 11.5" fill="none" stroke="#fff" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"/></svg>');
const ld = { '@context': 'https://schema.org', '@type': 'WebPage', name: title, description: desc, url, inLanguage: ['en', 'fa'], genre: 'Interactive architecture demo', creativeWorkStatus: 'Portfolio demo with a fictional brand, sample prices, and simulated services' };
const html = `<!DOCTYPE html>
<html lang="en" dir="ltr" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${desc}">
<!-- This is a demo with a fictional brand, so search engines are asked to stay away. For a real client launch, change the next line to content="index, follow". -->
<meta name="robots" content="index, follow">
<link rel="canonical" href="https://adelehshafi.github.io/ridgeline-roofing/">
<meta name="theme-color" content="#F7F5F0">
<!-- Only fonts and photos may load from outside, and nothing can be sent out. After editing a script by hand, run the build again so its hash matches. -->
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src ${sha(early)} ${sha(js)}; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src data: blob: https://images.unsplash.com; connect-src 'none'; object-src 'none'; base-uri 'self'; form-action 'none'">
<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${url}docs/og.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${desc}">
<link rel="icon" href="${icon}">
<script>${early}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preconnect" href="https://images.unsplash.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400..750&amp;family=JetBrains+Mono:wght@400..700&amp;family=Plus+Jakarta+Sans:wght@400..800&amp;family=Vazirmatn:wght@400..800&amp;display=swap">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<style>
${R('style.css')}</style>
</head>
<body>
<a id="skip" href="#main">Skip to content</a>
<aside id="bar"></aside>
<header id="top"></header>
<div id="alerts" role="status"></div>
<main id="main" tabindex="-1">
${['hero', 'trust', 'estimate', 'financing', 'insurance', 'anatomy', 'compare', 'gallery', 'inspect', 'my-inspections', 'faq'].map(k => `<section id="${k}"${k === 'my-inspections' ? ' hidden' : ''}></section>`).join('\n')}
</main>
<footer id="foot"></footer>
<nav id="mbar" aria-label="Quick actions"></nav>
<button id="trig" data-a="inspector" aria-haspopup="dialog" dir="ltr">&gt;_</button>
<section id="tour" hidden aria-labelledby="tour-h"></section>
<dialog id="dlg"></dialog>
<div id="toast" popover="manual"></div>
<div id="live" class="sr" role="status" aria-live="polite"></div>
<section id="print" aria-hidden="true"></section>
<noscript><p style="padding:24px">This demo needs JavaScript. Everything runs inside this page.</p></noscript>
<script>${js}</script>
</body>
</html>
`;
fs.writeFileSync(at('../index.html'), html);
console.log(`index.html: ${Math.round(Buffer.byteLength(html) / 1024)} KB`);

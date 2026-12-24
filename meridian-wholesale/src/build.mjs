// Builds ../index.html from the files in this folder. Run: node src/build.mjs (Node 18 or newer, no packages).
import fs from 'node:fs';
import { createHash } from 'node:crypto';
const at = f => new URL(f, import.meta.url), R = f => fs.readFileSync(at(f), 'utf8');
const LATIN = 'U+0020-007E,U+00A0-00FF,U+2013-2026,U+20AC,U+2190-2193,U+2212,U+2264,U+2265', AR = LATIN + ',U+0600-06FF,U+200C-200F,U+FB50-FDFF,U+FE70-FEFF';
const font = (name, file, w, range, style = 'normal') => `@font-face{font-family:"${name}";font-weight:${w};font-style:${style};font-display:swap;unicode-range:${range};src:url(data:font/woff2;base64,${fs.readFileSync(at('fonts/' + file)).toString('base64')}) format("woff2")}`;
// Open-source families, subset and embedded, so the page makes no network request.
const fonts = [font('Fraunces', 'fraunces.woff2', '100 900', LATIN), font('Fraunces', 'fraunces-i.woff2', '100 900', LATIN, 'italic'), font('Plus Jakarta Sans', 'jakarta.woff2', '200 800', LATIN), font('JetBrains Mono', 'jbmono.woff2', '100 800', LATIN), font('Vazirmatn', 'vazir.woff2', '100 900', AR)].join('\n');
const js = `(() => {\n'use strict';\n${['data.js', 'art.js', 'core.js', 'views.js', 'dialogs.js', 'app.js'].map(R).join('\n')}\n})();\n`;
if (/<\/script/i.test(js)) throw new Error('script text closes its own tag');
const sha = createHash('sha256').update(js).digest('base64'), url = 'https://adelehshafi.github.io/meridian-wholesale/';
const title = 'Meridian Wholesale demo', desc = 'Interactive B2B wholesale demo: tabular ordering, tiered pricing, approvals, credit and freight, in English and Persian.';
const icon = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#121518"/><path d="M8 24V9l8 9 8-9v15" fill="none" stroke="#D69650" stroke-width="3"/></svg>');
const ld = { '@context': 'https://schema.org', '@type': 'WebPage', name: title, description: desc, url, inLanguage: ['en', 'fa'], genre: 'Interactive B2B demo', creativeWorkStatus: 'Portfolio demo with fictional companies and simulated services' };
const html = `<!DOCTYPE html>
<html lang="en" dir="ltr" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#F6F5F1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${sha}'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; object-src 'none'; base-uri 'self'; form-action 'none'">
<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${url}docs/og.jpg">
<meta property="og:locale" content="en_US">
<meta property="og:locale:alternate" content="fa_IR">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${desc}">
<link rel="icon" href="${icon}">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<style>
${R('style.css')}</style>
</head>
<body>
<a id="skip" href="#main">Skip to content</a>
<section id="banner" aria-label="About this demo"></section>
<header id="top"></header>
<div id="navrow"><nav id="nav" aria-label="Workspace"></nav><div id="chip" hidden></div></div>
<main id="main" tabindex="-1"><div id="ctx"></div><dl id="kpi" class="kpi"></dl><div id="view"></div></main>
<footer id="foot"></footer>
<section id="dock" aria-label="Status"></section>
<div id="toast" popover="manual"></div>
<div id="live" class="sr" role="status" aria-live="polite"></div>
<noscript><p style="padding:24px">This demo needs JavaScript. Everything runs inside this page.</p></noscript>
<script>${js}</script>
<!-- Fonts come last, so a slow connection shows a working page first. -->
<style>
${fonts}
</style>
</body>
</html>
`;
fs.writeFileSync(at('../index.html'), html);
console.log(`index.html: ${Math.round(Buffer.byteLength(html) / 1024)} KB`);

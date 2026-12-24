// Builds ../index.html from the files in this folder. Run: node src/build.mjs (Node 18 or newer, no packages).
import fs from 'node:fs';
import { createHash } from 'node:crypto';
const at = f => new URL(f, import.meta.url), R = f => fs.readFileSync(at(f), 'utf8'), b64 = f => fs.readFileSync(at(f)).toString('base64');
const LATIN = 'U+0020-007E,U+00A0-00FF,U+2013-2026,U+2190-2193,U+2212';
const font = (name, file, w, range) => `@font-face{font-family:"${name}";font-weight:${w};font-display:swap;unicode-range:${range};src:url(data:font/woff2;base64,${b64('fonts/' + file)}) format("woff2")}`;
// Open-source families, subset and embedded, so the page makes no network request.
const fonts = [font('Vazirmatn', 'vazir.woff2', '100 900', LATIN + ',U+0600-06FF,U+200C-200F,U+FB50-FDFF,U+FE70-FEFF'), font('JetBrains Mono', 'jbmono.woff2', '100 800', LATIN)].join('\n');
const js = `(() => {\n'use strict';\n${['data.js', 'core.js', 'art.js', 'views.js', 'admin.js', 'inspector.js', 'app.js'].map(R).join('\n')}\n})();\n`;
const photos = Object.fromEntries(fs.readdirSync(at('img')).filter(f => f.endsWith('.webp')).sort((a, b) => b.includes('hero') - a.includes('hero')).map(f => [f.slice(0, -5), 'data:image/webp;base64,' + b64('img/' + f)]));
const js2 = `dispatchEvent(new CustomEvent('nora:photos',{detail:${JSON.stringify(photos)}}));`;
const safe = js.replace(/<\/script/gi, '<\\/script').replace(/<script/gi, '\\x3cscript').replace(/<!--/g, '\\x3c!--'), sha = s => `'sha256-${createHash('sha256').update(s).digest('base64')}'`;
const url = 'https://adelehshafi.github.io/nora-atelier/', title = 'آتلیه نورا | فروشگاه ساده و به‌روز', desc = 'فروشگاه آنلاین ساده و سریع: عکس و قیمت به‌روز، رسید فوری با کد پیگیری و ادامهٔ سفارش در تلگرام. نسخهٔ نمایشی تعاملی.';
const icon = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><path d="M4 37V19a16 16 0 0 1 32 0v18z" fill="#0F5C4D"/><path d="M13 30V16l14 14V16" fill="none" stroke="#FAF8F4" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>');
const ld = { '@context': 'https://schema.org', '@type': 'WebPage', name: title, description: desc, url, inLanguage: 'fa', creativeWorkStatus: 'نسخهٔ نمایشی با فروشگاه، کالا و قیمت فرضی' };
const html = `<!DOCTYPE html>
<html lang="fa" dir="rtl" data-theme="light" data-size="1">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#FAF8F4">
<meta name="format-detection" content="telephone=no">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src ${sha(safe)} ${sha(js2)}; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">
<meta property="og:type" content="website">
<meta property="og:locale" content="fa_IR">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${url}docs/og.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${desc}">
<meta name="twitter:image" content="${url}docs/og.jpg">
<link rel="icon" href="${icon}">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<style>
${R('style.css')}</style>
</head>
<body>
<a id="skip" href="#main">پرش به محتوای اصلی</a>
<div id="annbar"><p id="ann"></p></div>
<header id="top"></header>
<div id="subnav"></div>
<main id="main" tabindex="-1"><div id="view-root"></div></main>
<div id="dock"><div id="mbar" role="region" aria-label="خلاصهٔ سبد" hidden></div><div id="note"><p><b>نسخهٔ نمایشی تعاملی</b><span> ذخیره‌سازی در همین مرورگر، بدون ارسال به سرور واقعی</span></p><button type="button" data-a="insp" aria-label="بازرس سیستم و امنیت"><bdi dir="ltr" class="mono" aria-hidden="true">&gt;_</bdi><span>بازرس سیستم و امنیت</span></button></div></div>
<div id="print"></div>
<noscript><p style="padding:24px">برای دیدن فروشگاه، جاوااسکریپت مرورگر را روشن کنید.</p></noscript>
<script>${safe}</script>
<!-- Fonts and photos come last, so a slow connection gets a working shop first. -->
<style>
${fonts}
</style>
<script>${js2}</script>
</body>
</html>
`;
fs.writeFileSync(at('../index.html'), html);
console.log(`index.html: ${Math.round(Buffer.byteLength(html) / 1024)} KB`);

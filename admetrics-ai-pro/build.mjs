// Puts src/ together into one self-contained index.html.
// Run: npm install && npm run build
import { readFileSync, writeFileSync } from 'node:fs';

import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));

/* Git on Windows may check files out with CRLF line endings. */
const read = (path, encoding) => (encoding ? readFileSync(path, encoding).replace(/\r\n/g, '\n') : readFileSync(path));
const src = name => read(join(root, 'src', name), 'utf8');
const pkg = name => join(root, 'node_modules', name);
const indent = (text, by) => text.trimEnd().split('\n').map(l => (l ? by + l : l)).join('\n');

const icons = ['file-text', 'pause', 'play', 'moon', 'sun', 'users', 'text-cursor-input', 'cloud-off', 'shield-alert', 'shield-check', 'route', 'table', 'plus', 'square-terminal', 'x', 'download', 'printer', 'sheet', 'snowflake', 'trending-up', 'trending-down', 'gauge', 'flame', 'rocket', 'copy-plus', 'circle-check', 'circle-x', 'refresh-cw', 'triangle-alert', 'octagon-x', 'swords', 'timer', 'sliders-horizontal'];
const ICONS = Object.fromEntries(icons.map(name => {
  const svg = read(join(pkg('lucide-static'), 'icons', `${name}.svg`), 'utf8');
  return [name, svg.replace(/<!--[\s\S]*?-->/, '').replace(/^[\s\S]*?<svg[\s\S]*?>/, '').replace('</svg>', '').replace(/\s+/g, ' ').trim()];
}));

const CODE = Object.fromEntries(['rate_limiter', 'fx_guard', 'tehran_time', 'report_day'].map(name => [name, {
  bad: src(`bad/${name}.py`).trimEnd(),
  good: read(join(root, 'server', `${name}.py`), 'utf8').match(/# region show\n([\s\S]*?)# endregion/)[1].trimEnd()
}]));

const font = part => read(join(pkg('@fontsource-variable/vazirmatn'), 'files', `vazirmatn-${part}-wght-normal.woff2`)).toString('base64');
const fonts = [
  ['arabic', 'U+0600-06FF, U+0750-077F, U+200C-200E, U+2010-2011, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FEFC'],
  ['latin', 'U+0000-00FF, U+2000-206F, U+20AC, U+2122, U+2190-2193, U+2212']
].map(([part, range]) => `@font-face { font-family: Vazirmatn; font-weight: 100 900; font-display: swap; unicode-range: ${range}; src: url(data:font/woff2;base64,${font(part)}) format("woff2"); }`).join('\n') + ['plus-jakarta-sans|Plus Jakarta Sans|200 800', 'jetbrains-mono|JetBrains Mono|100 800'].map(row => {
  const [folder, family, weight] = row.split('|');
  const data = read(join(pkg(`@fontsource-variable/${folder}`), 'files', `${folder}-latin-wght-normal.woff2`)).toString('base64');
  return `\n@font-face { font-family: "${family}"; font-weight: ${weight}; font-display: swap; src: url(data:font/woff2;base64,${data}) format("woff2"); }`;
}).join('');

const chart = read(join(pkg('chart.js'), 'dist', 'chart.umd.min.js'), 'utf8').replace(/\/\/# sourceMappingURL.*/, '').replace(/<\/script/gi, '<\\/script');
const body = src('body.html').replace(/\{\{icon:([\w-]+)\}\}/g, (_, name) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`);
const app = [
  `const ICONS = ${JSON.stringify(ICONS, null, 2)};`,
  `const CODE = ${JSON.stringify(CODE, null, 2)};`,
  `const FA = ${JSON.stringify(JSON.parse(src('fa.json')), null, 2)};`,
  src('lang.js'), src('demo-kit.js').replace(/^export /gm, ''), src('engine.js').replace(/^if \(typeof module.*$/m, ''), src('ui.js'), src('console.js'), src('tools.js'), src('report.js')
].join('\n').replace(/<\/script/gi, '<\\/script');

const title = 'AdMetrics AI Pro | Ad Bid Automation Demo';
const about = 'Interactive demo of an ad automation desk for Meta, Google, TikTok, and Telegram: automatic bids, fake-click protection, and rules tested on past data.';
const site = 'https://adelehshafi.github.io/admetrics-ai-pro/';
writeFileSync(join(root, 'index.html'), `<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <meta name="description" content="${about}">
  <!-- This demo is meant to be found. To hide it from search engines, change the next line to content="noindex, nofollow". -->
  <meta name="robots" content="index, follow">
  <meta name="theme-color" content="#080b0e">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${about}">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="en_US">
  <meta property="og:locale:alternate" content="fa_IR">
  <meta property="og:url" content="${site}">
  <meta property="og:image" content="${site}docs/cover.jpg">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="canonical" href="${site}">
  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebPage', name: title, description: about, url: site, inLanguage: ['en', 'fa'], about: { '@type': 'SoftwareApplication', name: 'AdMetrics AI Pro (demo)', applicationCategory: 'BusinessApplication', operatingSystem: 'Web browser', description: 'Client-side interactive architecture demo with simulated data.' } })}</script>
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%230e1317'/%3E%3Cpath d='M6 23l7-8 4 4 9-11' fill='none' stroke='%235fd3ea' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E">
  <script>${src('language.js').trim()}</script>
  <style>
${indent(src('style.css'), '    ')}
  </style>
  <style>
${fonts}
  </style>
</head>
<body>
${indent(body, '  ')}

  <!-- Chart.js 4, MIT licence, embedded so the page also works offline and behind blocked CDNs -->
  <script>${chart}</script>
  <script>
    (() => {
      'use strict';
${app.trimEnd()}
    })();
  </script>
</body>
</html>
`);
console.log('index.html', Math.round(read(join(root, 'index.html')).length / 1024), 'KB');

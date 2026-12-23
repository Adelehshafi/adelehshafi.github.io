// Builds ../index.html from the files in this folder. Run: node build.mjs (Node 18 or newer, no packages needed).
import fs from 'node:fs';

const at = (file) => new URL(file, import.meta.url);
const R = (file) => fs.readFileSync(at(file), 'utf8');
const font = (family, file, weight, style = 'normal', range = '') =>
  `@font-face{font-family:"${family}";font-weight:${weight};font-style:${style};font-display:swap;${range ? `unicode-range:${range};` : ''}src:url(data:font/woff2;base64,${fs.readFileSync(at('fonts/' + file)).toString('base64')}) format("woff2")}`;

// Fonts are subsets of the open-source families, limited to the characters this page uses.
const AR = 'U+0600-06FF,U+200C-200F,U+FB50-FDFF,U+FE70-FEFF';
const LATIN = 'U+0020-007E,U+00A0-00FF,U+2013-2026';
const fonts = [
  font('Cormorant Garamond', 'cormorant-garamond-latin-wght-normal.woff2', '300 700'),
  font('Cormorant Garamond', 'cormorant-garamond-latin-wght-italic.woff2', '300 700', 'italic'),
  font('Plus Jakarta Sans', 'plus-jakarta-sans-latin-wght-normal.woff2', '200 800'),
  font('JetBrains Mono', 'jetbrains-mono-latin-wght-normal.woff2', '100 800'),
  font('Vazirmatn', 'vazirmatn-arabic-wght-normal.woff2', '100 900', 'normal', AR),
  font('Vazirmatn', 'vazirmatn-latin-wght-normal.woff2', '100 900', 'normal', LATIN),
].join('\n');

const en=new Function(R('i18n.js')+';return I18N.en')();
// The English copy is written into the HTML, so the page is readable before the script runs.
const e = (s) => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
let body=R('body.html').replace(/data-t="(\w+)"([^>]*)><\//g,(m,k,r)=>{if(!en[k])throw k;return `data-t="${k}"${r}>${e(en[k])}</`}).replace(/data-ta="(\w+)"/g,(m,k)=>{if(!en[k])throw k;return `${m} aria-label="${e(en[k])}"`}).replace(/data-tp="(\w+)"/g,(m,k)=>`${m} placeholder="${e(en[k])}"`).replace('alt="" width="1200"',`alt="${e(en.heroAlt)}" width="1200"`);
const URL_='https://adelehshafi.github.io/aurelia-atelier/';
const ld={'@context':'https://schema.org','@type':['Dentist','MedicalClinic'],name:'Aurelia Atelier',description:'Fictional clinic created as a web design concept.',url:URL_,image:URL_+'og.jpg',telephone:'+1-310-555-0142',priceRange:'$$$',medicalSpecialty:['Dentistry','Dermatology','PlasticSurgery'],address:{'@type':'PostalAddress',streetAddress:'000 Example Drive',addressLocality:'Beverly Hills',addressRegion:'CA',postalCode:'90210',addressCountry:'US'},geo:{'@type':'GeoCoordinates',latitude:34.07,longitude:-118.4},openingHoursSpecification:[{'@type':'OpeningHoursSpecification',dayOfWeek:['Monday','Tuesday','Wednesday','Thursday','Friday'],opens:'09:00',closes:'18:00'},{'@type':'OpeningHoursSpecification',dayOfWeek:'Saturday',opens:'10:00',closes:'15:00'}],availableLanguage:['en','fa']};
const icon="data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#1E2C28"/><path d="M7 29V15a9 9 0 0 1 18 0v14M11.5 29 16 13.500 20.500 29M13.200 23h5.600" fill="none" stroke="#D9BE90" stroke-width="1.7"/></svg>');
const html=`<!DOCTYPE html>
<html lang="en" dir="ltr" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${e(en.title)}</title>
<meta name="description" content="${e(en.desc)}">
<!-- Design concept with a fictional clinic, so search engines are asked not to index it. -->
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#FAF8F5">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https://images.unsplash.com data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; font-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'">
<meta property="og:type" content="website">
<meta property="og:title" content="${e(en.title)}">
<meta property="og:description" content="${e(en.desc)}">
<meta property="og:url" content="${URL_}">
<meta property="og:image" content="${URL_}og.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${icon}">
<link rel="preconnect" href="https://images.unsplash.com">
<script type="application/ld+json">
${JSON.stringify(ld,null,1)}
</script>
<style>
${R('style.css').replace('{{FONTS}}',()=>fonts)}</style>
</head>
<body>
${body}
<script>
(() => {
  'use strict';

${['i18n.js','data.js','dom.js','core.js','art.js','app.js'].map(R).join('\n')}})();
</script>
</body>
</html>
`;
fs.writeFileSync(at('../index.html'), html);
console.log(`index.html: ${Math.round(Buffer.byteLength(html) / 1024)} KB`);

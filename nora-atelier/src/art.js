/* ───────────── Icons: one 24px line set ───────────── */
const NS = 'http://www.w3.org/2000/svg';
const ICONS = {
  bag: 'M5 8h14l1 13H4zM8.5 10V7a3.5 3.5 0 0 1 7 0v3', search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5', sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4', moon: 'M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z',
  x: 'M6 6l12 12M18 6L6 18', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', check: 'M5 12.5l4.5 4.5L19 7', trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5', link: 'M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1',
  send: 'M21 4L3 11l6 2.5M21 4l-3 16-9-6.5M21 4L9 13.5V20l3.5-4', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', image: 'M4 5h16v14H4zM4 16l5-5 4 4 2.5-2.5L20 17M15.5 9.5h.01', print: 'M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7z', clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2', receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6', gear: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM8 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  up: 'M12 16V4M7 9l5-5 5 5M4 16v4h16v-4', down: 'M12 4v12M7 11l5 5 5-5M4 20h16', tag: 'M3 12V4h8l10 10-8 7zM7.5 8h.01', undo: 'M4 9h11a5 5 0 0 1 0 10H9M4 9l4-4M4 9l4 4', lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3', edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4', warn: 'M12 4l9 16H3zM12 10v4M12 17h.01', help: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .800-1 1.7M12 16.5h.01', term: 'M4 7l5 5-5 5M12 18h8', store: 'M4 10v10h16V10M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0M10 20v-5h4v5', share: 'M12 15V3M8 7l4-4 4 4M5 11v9h14v-9', back: 'M9 5l7 7-7 7', repeat: 'M4 10V8a2 2 0 0 1 2-2h13M16 3l3 3-3 3M20 14v2a2 2 0 0 1-2 2H5M8 21l-3-3 3-3',
};
const svg = (tag, attrs, ...kids) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); e.append(...kids); return e; };
const ic = n => svg('svg', { class: 'ic', viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' }, svg('path', { d: ICONS[n] }));
const mark = () => svg('svg', { class: 'mark', viewBox: '0 0 40 40', 'aria-hidden': 'true' }, svg('path', { d: 'M4 37V19a16 16 0 0 1 32 0v18z', class: 'm1' }), svg('path', { d: 'M13 30V16l14 14V16', class: 'm2' }));
/* ───────────── Fallback posters, in the colour of the product ───────────── */
const SHAPES = {
  hanger: '<path d="M200 170v-14c0-10 16-10 16-24s-32-14-32 2M200 170L84 246h232z"/>', bag: '<path d="M112 200h176l14 170H98zM150 232v-52a50 50 0 0 1 100 0v52"/>', dot: '<path d="M110 250a90 90 0 1 0 180 0 90 90 0 1 0-180 0M150 250a50 50 0 1 0 100 0 50 50 0 1 0-100 0"/>', home: '<path d="M110 180h180v180H110zM110 180l90 90 90-90M110 360l90-90 90 90"/>',
  gift: '<path d="M80 180h240v150H80zM80 226h240M200 180v150M200 180c-60-4-60-60-24-56 20 2 24 40 24 56zM200 180c60-4 60-60 24-56-20 2-24 40-24 56z"/>', pad: '<path d="M134 190h132c44 0 62 66 62 118 0 40-40 36-56 4l-10-20H138l-10 20c-16 32-56 36-56-4 0-52 18-118 62-118zM132 226v36M114 244h36M262 230h.1M282 250h.1"/>', pass: '<path d="M84 190h232v40a20 20 0 0 0 0 40v40H84v-40a20 20 0 0 0 0-40zM236 190v120M124 230h72M124 266h48"/>',
};
function poster(p) {
  const key = p.img.startsWith('svg:') ? p.img.slice(4) : { پوشاک: 'hanger', 'کیف و کفش': 'bag', خانه: 'home', کنسول: 'pad', 'لوازم جانبی': 'pad' }[p.cat] || 'dot', c = (p.colors[0] !== 'سفید' && p.colors[0] !== 'شیری' && COLORS[p.colors[0]]) || { gift: '#0F5C4D', pad: '#26324F', pass: '#7A2233' }[key] || '#B59461';
  return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500" viewBox="0 0 400 500"><rect width="400" height="500" fill="#EFEAE0"/><path d="M0 400h400v100H0z" fill="#E4DDCF"/><circle cx="200" cy="250" r="150" fill="${c}"/><g fill="none" stroke="#FAF8F4" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">${SHAPES[key]}</g></svg>`);
}
const PHOTO = {}; // filled by the second script, after the page is already usable
const srcOf = p => p.img.startsWith('data:') ? p.img : PHOTO[p.img] || poster(p);
function pic(p, alt = p.name) {
  const i = h('img', { alt, width: 600, height: 750, decoding: 'async', draggable: 'false', 'data-pic': p.id });
  i.addEventListener('error', () => { i.src = poster(p); }, { once: true }); i.src = srcOf(p); return i;
}
/* ───────────── QR: byte mode, error correction M, versions 1 to 6 ───────────── */
function qrMatrix(text) {
  const bytes = [...new TextEncoder().encode(text)], T = [[16, 10, 1], [28, 16, 1], [44, 26, 1], [32, 18, 2], [43, 24, 2], [27, 16, 4]];
  const ver = T.findIndex(([d, , b]) => d * b >= bytes.length + 2) + 1; if (!ver) throw new RangeError('QR text too long');
  const [dn, en, bn] = T[ver - 1], N = ver * 4 + 17, bits = [];
  const put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push(v >> i & 1); };
  put(4, 4); put(bytes.length, 8); bytes.forEach(b => put(b, 8)); put(0, Math.min(4, dn * bn * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let p = 236; data.length < dn * bn; p ^= 236 ^ 17) data.push(p);
  const exp = [], log = []; for (let i = 0, x = 1; i < 255; i++) { exp[i] = x; log[x] = i; x <<= 1; if (x > 255) x ^= 285; }
  const mul = (a, b) => a && b ? exp[(log[a] + log[b]) % 255] : 0;
  let gen = [1]; for (let i = 0; i < en; i++) { const n = [...gen, 0]; gen.forEach((g, j) => { n[j + 1] ^= mul(g, exp[i]); }); gen = n; }
  const blocks = [], ecs = [];
  for (let b = 0; b < bn; b++) { const d = data.slice(b * dn, b * dn + dn), r = [...d, ...Array(en).fill(0)]; for (let i = 0; i < dn; i++) { const f = r[i]; if (f) gen.forEach((g, j) => { r[i + j] ^= mul(g, f); }); } blocks.push(d); ecs.push(r.slice(dn)); }
  const code = []; for (let i = 0; i < dn; i++) blocks.forEach(b => code.push(b[i])); for (let i = 0; i < en; i++) ecs.forEach(b => code.push(b[i]));
  const M = Array.from({ length: N }, () => Array(N).fill(null)), set = (r, c, v) => { if (r >= 0 && c >= 0 && r < N && c < N) M[r][c] = v ? 1 : 0; };
  for (const [r0, c0] of [[0, 0], [0, N - 7], [N - 7, 0]]) for (let r = -1; r < 8; r++) for (let c = -1; c < 8; c++) { const m = Math.max(Math.abs(r - 3), Math.abs(c - 3)); set(r0 + r, c0 + c, m === 3 || m < 2); }
  for (let i = 8; i < N - 8; i++) { M[6][i] = M[i][6] = +!(i % 2); }
  if (ver > 1) { const a = N - 7; for (let r = -2; r < 3; r++) for (let c = -2; c < 3; c++) set(a + r, a + c, Math.max(Math.abs(r), Math.abs(c)) !== 1); }
  let f = 0; for (let v = 0, i = 0; !i; i++) { v = 0; let d = v << 10; for (let k = 14; k > 9; k--) if (d >> k & 1) d ^= 0x537 << (k - 10); f = (v << 10 | d) ^ 0x5412; } // level M, mask 0
  for (let i = 0; i < 15; i++) { const b = f >> i & 1; if (i < 6) M[i][8] = b; else if (i < 8) M[i + 1][8] = b; else M[N - 15 + i][8] = b; if (i < 8) M[8][N - 1 - i] = b; else if (i < 9) M[8][7] = b; else M[8][14 - i] = b; }
  M[N - 8][8] = 1;
  const stream = code.flatMap(b => [7, 6, 5, 4, 3, 2, 1, 0].map(i => b >> i & 1)); let k = 0, up = true;
  for (let c = N - 1; c > 0; c -= 2) { if (c === 6) c--; for (let i = 0; i < N; i++) { const r = up ? N - 1 - i : i; for (const x of [c, c - 1]) if (M[r][x] === null) M[r][x] = (stream[k++] || 0) ^ +!((r + x) % 2); } up = !up; }
  return M;
}
function qr(text, label) {
  const M = qrMatrix(text), N = M.length; let d = ''; M.forEach((r, y) => r.forEach((v, x) => { if (v) d += `M${x} ${y}h1v1h-1z`; }));
  return svg('svg', { class: 'qr', viewBox: `-3 -3 ${N + 6} ${N + 6}`, role: 'img', 'aria-label': label, 'shape-rendering': 'crispEdges' }, svg('path', { fill: '#fff', d: `M-3-3h${N + 6}v${N + 6}h-${N + 6}z` }), svg('path', { fill: '#18181B', d }));
}

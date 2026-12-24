/* ───────────── ART: every drawing is generated here, so the page still looks finished when photos cannot load ───────────── */
const TINT = { arch: [98, 92, 88], class4: [66, 80, 92], metal: [128, 145, 156], tile: [184, 98, 60] };
const rgb = (c, k = 1) => `rgb(${c.map(v => Math.max(0, Math.min(255, Math.round(v * k)))).join(',')})`;
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
/* Pattern cells are drawn in feet on the roof plane, then a matrix lays them on the slope in true perspective. */
const cell = {
  arch: '<rect width="6" height="2.6" fill="none"/><path d="M0 0H6M0 1.3H6" stroke="#000" stroke-opacity=".34" stroke-width=".16"/><path d="M1 0v1.3M3 0v1.3M5 0v1.3M0 1.3v1.3M2 1.3v1.3M4 1.3v1.3" stroke="#000" stroke-opacity=".22" stroke-width=".12"/><path d="M1 0h2v1.3H1zM4 1.3h2v1.3H4z" fill="#fff" fill-opacity=".09"/>',
  metal: '<path d="M.12 0V2.6M3.12 0V2.6" stroke="#fff" stroke-opacity=".5" stroke-width=".22"/><path d="M.4 0V2.6M3.4 0V2.6" stroke="#000" stroke-opacity=".34" stroke-width=".18"/>',
  tile: '<path d="M0 0h6v2.6H0z" fill="#000" fill-opacity=".05"/><path d="M0 0H6M0 1.3H6" stroke="#000" stroke-opacity=".34" stroke-width=".2"/><path d="M.5 0v2.6M2 0v2.6M3.5 0v2.6M5 0v2.6" stroke="#fff" stroke-opacity=".24" stroke-width=".4"/><path d="M1.25 0v2.6M2.75 0v2.6M4.25 0v2.6M5.75 0v2.6" stroke="#000" stroke-opacity=".28" stroke-width=".32"/>',
};
cell.class4 = cell.arch;
let artId = 0;
/* o: shape, p (pitch over 12), st (stories), mat, area, sky, worn, plan */
function house(o) {
  const id = 'h' + (++artId), W = o.vw || 640, Hh = o.vh || 400, d = Math.sqrt((o.area || 2400) / 1.5), w = d * 1.5, H = o.st * 9 + 1.5, p = o.p / 12, ov = 1.7, tint = o.worn ? [112, 100, 90] : TINT[o.mat], mat = o.worn ? 'arch' : o.mat;
  const ca = Math.cos(.56), sa = Math.sin(.56), ce = Math.cos(.34), se = Math.sin(.34), top = H + d / 2 * p, zE = H - ov * p, flat = o.shape === 'flat', zR = flat ? H + (d + ov) * p : top, proj = o.shape === 'complex' ? d * .24 : 0;
  const P0 = ([x, y, z]) => [x * ca + y * sa, -(z * ce + (y * ca - x * sa) * se)];
  const ext = [[-ov, -ov - proj, 0], [w + ov, -ov, 0], [w + ov, d + ov, 0], [0, d / 2, zR + 4], [w, d / 2, zR + 4], [w, d, zR]].map(P0), xs = ext.map(q => q[0]), ys = ext.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const s = Math.min((W - 70) / (x1 - x0), (Hh - 74) / (y1 - y0), 9.4 * Math.pow(2400 / (o.area || 2400), .3) * W / 640), ox = W / 2 - (x0 + x1) / 2 * s, oy = Hh - 34 - y1 * s;
  const P = q => { const r = P0(q); return [+(r[0] * s + ox).toFixed(1), +(r[1] * s + oy).toFixed(1)]; }, pts = a => a.map(q => P(q).join(',')).join(' ');
  const defs = [], out = [], face = (a, fill, x = '') => out.push(`<polygon points="${pts(a)}" fill="${fill}"${x}/>`);
  const slope = (a, O, u, v, k) => { const n = id + 'p' + defs.length, l = Math.hypot(...v), a0 = P(O), a1 = P(O.map((c, i) => c + u[i] * 10)), a2 = P(O.map((c, i) => c + v[i] / l * 10)); defs.push(`<pattern id="${n}" width="6" height="2.6" patternUnits="userSpaceOnUse" patternTransform="matrix(${[a1[0] - a0[0], a1[1] - a0[1], a2[0] - a0[0], a2[1] - a0[1]].map(c => (c / 10).toFixed(3)).join(' ')} ${a0.join(' ')})">${cell[mat]}</pattern>`); face(a, rgb(tint, k), ` stroke="${rgb(tint, k * .8)}" stroke-width=".8" stroke-linejoin="round"`); face(a, `url(#${n})`); };
  const wallF = '#EFE8DB', wallR = '#CFC5B4', trim = '#FBF8F2', trimD = '#D9D1C3', glass = o.sky === 'dusk' ? '#F2B563' : '#54707F', glassR = o.sky === 'dusk' ? '#D9943F' : '#435B69';
  const winF = (x, y, z, ww, hh) => { face([[x - .4, y, z - .4], [x + ww + .4, y, z - .4], [x + ww + .4, y, z + hh + .4], [x - .4, y, z + hh + .4]], trim); face([[x, y, z], [x + ww, y, z], [x + ww, y, z + hh], [x, y, z + hh]], glass); face([[x + ww / 2 - .1, y, z], [x + ww / 2 + .1, y, z], [x + ww / 2 + .1, y, z + hh], [x + ww / 2 - .1, y, z + hh]], trim); face([[x, y, z + hh * .55], [x + ww, y, z + hh * .55], [x + ww, y, z + hh * .6], [x, y, z + hh * .6]], trim); };
  const winR = (y, z, ww, hh, x = w) => { face([[x, y - .4, z - .4], [x, y + ww + .4, z - .4], [x, y + ww + .4, z + hh + .4], [x, y - .4, z + hh + .4]], trimD); face([[x, y, z], [x, y + ww, z], [x, y + ww, z + hh], [x, y, z + hh]], glassR); };
  const band = (a, b, fill, t = .9) => face([a, b, [b[0], b[1], b[2] - t], [a[0], a[1], a[2] - t]], fill);
  // ground shadow
  face([[-1, 0, 0], [w, -proj, 0], [w + d * .42, d * .16, 0], [w + d * .42, d * 1.1, 0], [w, d, 0]], o.plan ? 'var(--shade)' : 'rgba(20,30,20,.26)');
  const zB = (x0b, x1b) => slope([[x0b, d + ov, zE], [x1b, d + ov, zE], [o.shape === 'gable' ? w + ov : w - d / 2, d / 2, top], [o.shape === 'gable' ? -ov : d / 2, d / 2, top]], [-ov, d + ov, zE], [1, 0, 0], [0, -1, p], .66);
  if (!flat) { zB(-ov, w + ov); if (o.shape !== 'gable') slope([[-ov, -ov, zE], [-ov, d + ov, zE], [d / 2, d / 2, top]], [-ov, -ov, zE], [0, 1, 0], [1, 0, p], .8); }
  // walls
  face([[0, 0, 0], [w, 0, 0], [w, 0, H], [0, 0, H]], wallF);
  face(flat ? [[w, 0, 0], [w, d, 0], [w, d, H + d * p], [w, 0, H]] : o.shape === 'gable' ? [[w, 0, 0], [w, d, 0], [w, d, H], [w, d / 2, top], [w, 0, H]] : [[w, 0, 0], [w, d, 0], [w, d, H], [w, 0, H]], wallR);
  face([[0, 0, H - 1.9], [w, 0, H - 1.9], [w, 0, H], [0, 0, H]], 'rgba(30,24,16,.16)');
  face([[0, 0, 0], [w, 0, 0], [w, 0, 1.1], [0, 0, 1.1]], '#A79D8D'); face([[w, 0, 0], [w, d, 0], [w, d, 1.1], [w, 0, 1.1]], '#8D8475');
  const wx0 = w * .07, ww = d * .66, wx1 = wx0 + ww, cx = o.shape === 'complex';
  for (let f = 0; f < 3; f++) if (o.st > f + .55) { const z = f * 9 + 3.6; (cx ? [.62, .8] : f ? [.08, .28, .5, .7, .87] : [.08, .28, .7, .87]).forEach(k => winF(w * k, 0, z, w * .07, 4.6)); [.18, .62].forEach(k => winR(d * k, z, d * .16, 4.6)); }
  const dx = cx ? w * .515 : w * .5; face([[dx - .5, 0, 0], [dx + 4.1, 0, 0], [dx + 4.1, 0, 7.8], [dx - .5, 0, 7.8]], trim); face([[dx, 0, 0], [dx + 3.6, 0, 0], [dx + 3.6, 0, 7.3], [dx, 0, 7.3]], '#8A3F22');
  if (o.shape === 'gable') winR(d * .42, H + d * p * .1, d * .16, Math.min(4, d * p * .16));
  if (!flat) { const kx = w * .68, ky = d * .5, kz = top + 3.4; face([[kx, ky, top - 4], [kx + 3.6, ky, top - 4], [kx + 3.6, ky, kz], [kx, ky, kz]], '#B9674A'); face([[kx + 3.6, ky, top - 4], [kx + 3.6, ky + 3, top - 4], [kx + 3.6, ky + 3, kz], [kx + 3.6, ky, kz]], '#8C4A33'); face([[kx - .4, ky, kz], [kx + 4, ky, kz], [kx + 4, ky + 3, kz], [kx - .4, ky + 3, kz]], '#5B3324'); }
  // front planes
  const F = [0, 1, p], fr = flat ? [[-ov, -ov, zE], [w + ov, -ov, zE], [w + ov, d + ov, H + (d + ov) * p], [-ov, d + ov, H + (d + ov) * p]] : o.shape === 'gable' ? [[-ov, -ov, zE], [w + ov, -ov, zE], [w + ov, d / 2, top], [-ov, d / 2, top]] : [[-ov, -ov, zE], [w + ov, -ov, zE], [w - d / 2, d / 2, top], [d / 2, d / 2, top]];
  slope(fr, [-ov, -ov, zE], [1, 0, 0], F, 1);
  if (o.shape === 'hip' || cx) { slope([[w + ov, -ov, zE], [w + ov, d + ov, zE], [w - d / 2, d / 2, top]], [w + ov, -ov, zE], [0, 1, 0], [-1, 0, p], .78); band([w + ov, -ov, zE], [w + ov, d + ov, zE], trimD); }
  if (o.shape === 'gable') { band([w + ov, -ov, zE], [w + ov, d / 2, top], trimD, 1.1); band([w + ov, d / 2, top], [w + ov, d + ov, zE], trimD, 1.1); }
  if (flat) band([w + ov, -ov, zE], [w + ov, d + ov, H + (d + ov) * p], trimD, 1.1);
  band([cx ? wx1 : -ov, -ov, zE], [w + ov, -ov, zE], trim);
  if (!flat) out.push(`<polyline points="${pts(o.shape === 'gable' ? [[-ov, d / 2, top], [w + ov, d / 2, top]] : [[-ov, -ov, zE], [d / 2, d / 2, top], [w - d / 2, d / 2, top], [w + ov, -ov, zE]])}" fill="none" stroke="${rgb(tint, 1.24)}" stroke-width="2.4" stroke-linejoin="round"/>`);
  if (cx) {
    const m = (wx0 + wx1) / 2, tw = H + ww / 2 * p, y = -proj;
    slope([[wx0 - ov, y - ov, zE], [wx0 - ov, -ov, zE], [m, ww / 2, tw], [m, y - ov, tw]], [wx0 - ov, y - ov, zE], [0, 1, 0], [1, 0, p], .84);
    face([[wx1, y, 0], [wx1, 0, 0], [wx1, 0, H], [wx1, y, H]], wallR); face([[wx0, y, 0], [wx1, y, 0], [wx1, y, H], [m, y, tw], [wx0, y, H]], wallF); face([[wx0, y, 0], [wx1, y, 0], [wx1, y, 1.1], [wx0, y, 1.1]], '#A79D8D');
    for (let f = 0; f < 3; f++) if (o.st > f + .55) { winF(wx0 + ww * .16, y, f * 9 + 3.6, ww * .22, 4.6); winF(wx0 + ww * .6, y, f * 9 + 3.6, ww * .22, 4.6); }
    winF(m - ww * .08, y, H + 1, ww * .16, Math.max(1.4, Math.min(4, ww * p * .2)));
    slope([[wx1 + ov, y - ov, zE], [wx1 + ov, -ov, zE], [m, ww / 2, tw], [m, y - ov, tw]], [wx1 + ov, y - ov, zE], [0, 1, 0], [-1, 0, p], .78);
    band([wx1 + ov, y - ov, zE], [wx1 + ov, -ov, zE], trimD); band([wx0 - ov, y - ov, zE], [m, y - ov, tw], trim, 1.1); band([m, y - ov, tw], [wx1 + ov, y - ov, zE], trim, 1.1);
  }
  if (o.worn) { const r = seeded(o.p * 97 + 11), at = (u, v) => fr[0].map((c, i) => c + (fr[1][i] - c) * u + (fr[3][i] - c) * v); for (let i = 0; i < 26; i++) { const u = .2 + r() * .55, v = .06 + r() * .78, a = .02 + r() * .035; face([at(u, v), at(u + a, v), at(u + a, v + .05), at(u, v + .05)], r() > .4 ? 'rgba(38,30,26,.82)' : 'rgba(176,146,110,.8)'); } face([at(.56, .42), at(.72, .42), at(.72, .8), at(.56, .8)], '#3C78B4', ' stroke="#C6A678" stroke-width="2"'); }
  let bg = '';
  if (o.sky) { const k = o.sky === 'dusk' ? ['#1E3148', '#E0A070', '#24372F', '#1B2A26'] : ['#8FBBD8', '#EAF0EC', '#7E9A5B', '#5F7F52'], hy = Hh * .7, r = seeded(31); defs.push(`<linearGradient id="${id}s" x2="0" y2="1"><stop stop-color="${k[0]}"/><stop offset="1" stop-color="${k[1]}"/></linearGradient>`); bg = `<rect width="${W}" height="${Hh}" fill="url(#${id}s)"/>${Array.from({ length: 11 }, (_, i) => { const x = i * W / 10 + r() * 30 - 15, z = 26 + r() * 34; return `<ellipse cx="${x.toFixed()}" cy="${(hy - z * .5).toFixed()}" rx="${(z * .8).toFixed()}" ry="${z.toFixed()}" fill="${k[3]}" fill-opacity="${(.55 + r() * .4).toFixed(2)}"/>`; }).join('')}<path d="M0 ${hy}Q${W / 2} ${hy - 16} ${W} ${hy}V${Hh}H0Z" fill="${k[2]}"/>`; }
  return `<svg viewBox="0 0 ${W} ${Hh}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><defs>${defs.join('')}</defs>${bg}${out.join('')}</svg>`;
}
/* Layer drawing. Points use (u, v): u runs along the eave, v runs up the slope. */
function anatomySvg(mat, sel, names) {
  const X = (u, v) => [70 + u * 53 + v * 13, 372 - v * 27], pt = a => a.map(q => X(...q).map(n => n.toFixed(1)).join(',')).join(' '), M = 'matrix(17 0 4.2 -8.7 70 372)', t = TINT[mat];
  const poly = (a, f, x = '') => `<polygon points="${pt(a)}" fill="${f}" ${x}/>`, edge = 'stroke="#000" stroke-opacity=".28" stroke-width="1"';
  const saw = Array.from({ length: 11 }, (_, i) => [[5.2 + (i % 2) * .45, i], [5.2 + (i % 2) * .45, Math.min(10, i + 1)]]).flat(), nail = (u, v) => { const q = X(u, v); return `<circle cx="${q[0]}" cy="${q[1]}" r="2.6" fill="#E8E1D4" stroke="#0006"/>`; };
  const G = [
    `${poly([[0, 0], [10, 0], [10, 10], [0, 10]], '#D2A872', edge)}${poly([[0, 0], [10, 0], [10, 10], [0, 10]], 'url(#aw)')}${[2.5, 5, 7.5].map(v => `<polyline points="${pt([[0, v], [10, v]])}" stroke="#7A5530" stroke-opacity=".5"/>`).join('')}<polyline points="${pt([[1.4, 2.5], [1.4, 5]])}" stroke="#7A5530" stroke-opacity=".5"/>`,
    `${poly([[1.5, 0], [10, 0], [10, 3.1], [1.5, 3.1]], '#2E3338', edge)}<polyline points="${pt([[1.5, 2.8], [10, 2.8]])}" stroke="#fff" stroke-opacity=".35" stroke-dasharray="7 5"/>`,
    `${poly([[3.2, .3], [10, .3], [10, 10], [3.2, 10]], '#9FB2BE', edge)}${[2.4, 4.8, 7.2].map(v => `<polyline points="${pt([[3.2, v], [10, v]])}" stroke="#4E6675" stroke-width="2" stroke-opacity=".6"/>${[3.6, 4.3, 5].map(u => nail(u, v - .3)).join('')}`).join('')}`,
    `${poly([[-.12, -.22], [10.1, -.22], [10.1, .32], [-.12, .32]], '#E9EDF0', edge)}<polygon points="${pt([[-.12, -.22], [10.1, -.22]])} ${X(10.1, -.22)[0]},${X(0, -.22)[1] + 9} ${X(-.12, -.22)[0]},${X(0, -.22)[1] + 9}" fill="#B9C2C9" ${edge}/>`,
    `${poly([[5.2, .14], [10.1, .14], [10.1, 10], ...saw.slice().reverse().filter(q => q[1] > .1)], rgb(t), edge)}${poly([[5.2, .14], [10.1, .14], [10.1, 10], ...saw.slice().reverse().filter(q => q[1] > .1)], 'url(#as)')}`,
    `${poly([[5.35, 9.35], [10.2, 9.35], [10.2, 10.5], [5.35, 10.5]], rgb(t, .72), edge)}${Array.from({ length: 9 }, (_, i) => `<polyline points="${pt([[5.8 + i * .5, 9.35], [5.8 + i * .5, 10.5]])}" stroke="#fff" stroke-opacity=".28"/>`).join('')}<g fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M${X(6.6, 10.6).join(' ')}q-6 -18 6 -34m-8 8l8 -8 5 10"/><path d="M${X(8.8, 10.6).join(' ')}q-6 -18 6 -34m-8 8l8 -8 5 10"/></g>`,
  ];
  const chim = (() => { const a = X(8.1, 5), b = X(9.3, 5), c = X(9.3, 6.6), e = X(8.1, 6.6); return `<polygon points="${a} ${b} ${b[0]},${b[1] - 104} ${a[0]},${a[1] - 104}" fill="#B9674A"/><polygon points="${b} ${c} ${c[0]},${c[1] - 74} ${b[0]},${b[1] - 104}" fill="#8C4A33"/><polygon points="${a[0] - 4},${a[1] - 104} ${b[0] + 3},${b[1] - 104} ${c[0] + 3},${c[1] - 74} ${e[0]},${e[1] - 74}" fill="#5B3324"/>${[18, 36, 54, 72, 90].map(k => `<path d="M${a[0]} ${a[1] - k}H${b[0]}" stroke="#7E3F29" stroke-opacity=".6"/>`).join('')}<path d="M${a[0] - 5} ${a[1] + 5}V${a[1] - 12}H${b[0]}L${c[0] + 4} ${c[1] - 10}V${c[1] + 5}L${b[0]} ${b[1] + 5}Z" fill="#DDE3E7" stroke="#0005"/>`; })();
  const soffit = `<path d="M62 386H606V414H62Z" fill="#F4EFE5" stroke="#0003"/><path d="M62 414H606L590 428H78Z" fill="#CFC6B6"/>${Array.from({ length: 14 }, (_, i) => `<path d="M${98 + i * 36} 421h20" stroke="#5E574B" stroke-width="3" stroke-linecap="round"/>`).join('')}`;
  const at = [[.7, 6.2], [2.3, 1.5], [4.1, 6.2], [3.9, 0], [6.6, 4.4], [7.6, 9.9]];
  const g = (i, inner) => { const [x, y] = X(...at[i]); return `<g class="lay${sel === i ? ' on' : ''}" id="lay-${i}" role="button" tabindex="0" data-a="layer" data-n="${i}" aria-pressed="${sel === i}" aria-label="${esc(names[i])}">${inner}<circle class="dot" cx="${x}" cy="${y}" r="15"/><text x="${x}" y="${y + 5}" text-anchor="middle">${num(i + 1)}</text></g>`; };
  return `<svg viewBox="50 40 700 400" role="group" aria-label="${esc(L('Roof cross-section with six layers', 'برش سقف با شش لایه'))}"><defs><pattern id="as" width="6" height="2.6" patternUnits="userSpaceOnUse" patternTransform="${M}">${cell[mat]}</pattern><pattern id="aw" width="26" height="22" patternUnits="userSpaceOnUse"><path d="M2 5l9 3M14 3l8 5M4 15l11-3M17 17l7-4M9 20l6 1" stroke="#8A6236" stroke-opacity=".42" stroke-width="1.6"/></pattern></defs>${g(0, G[0])}${g(1, G[1])}${g(2, G[2])}${g(4, G[4] + (sel === 4 ? '' : ''))}${g(5, G[5] + soffit)}${g(3, G[3] + chim)}</svg>`;
}
const LOGO = '<svg viewBox="0 0 34 34" width="34" height="34" aria-hidden="true"><rect width="34" height="34" rx="8" fill="var(--accent)"/><path d="M6 21.5 17 10l11 11.5" fill="none" stroke="#fff" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"/><path d="M11 25.5l6-6.3 6 6.3" fill="none" stroke="#fff" stroke-opacity=".62" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/></svg>';
const IC = {
  sun: 'M12 4V2M12 22v-2M4 12H2M22 12h-2M5.6 5.6 4.2 4.2M19.8 19.8l-1.4-1.4M18.4 5.6l1.4-1.4M4.2 19.8l1.4-1.4M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Z', moon: 'M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z', search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM21 21l-5-5', cal: 'M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM4 10h16M8 3v4M16 3v4', menu: 'M4 7h16M4 12h16M4 17h16', x: 'M6 6l12 12M18 6 6 18', print: 'M7 9V4h10v5M7 17H4v-7h16v7h-3M7 14h10v6H7z', down: 'M12 4v11M7 11l5 5 5-5M5 20h14', mail: 'M4 6h16v12H4zM4 7l8 6 8-6', check: 'M5 12.5l4.5 4.5L19 7.5', warn: 'M12 4 2.8 20h18.4L12 4ZM12 10v5M12 17.6v.2', pin: 'M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.500C5 14.8 12 21 12 21ZM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z', photo: 'M4 6h16v12H4zM4 15l4.5-4 4 4 3-2.500L20 16M15.5 9.500v.1', drag: 'M9 7l-5 5 5 5M15 7l5 5-5 5', clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5.500l3.5 2', play: 'M8 5.500v13l10.5-6.500z', edit: 'M4 20h4L19 9l-4-4L4 16v4Z', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', hail: 'M7 14a4.5 4.5 0 1 1 1-8.900A5.5 5.5 0 0 1 18.5 7 3.6 3.6 0 0 1 18 14M8 18v.1M12 16v.1M12 20.500v.1M16 18v.1', calc: 'M6 3h12v18H6zM9 7h6M9 12h.1M12 12h.1M15 12h.1M9 16h.1M12 16h.1M15 16h.1',
};
const ic = n => raw(`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`);

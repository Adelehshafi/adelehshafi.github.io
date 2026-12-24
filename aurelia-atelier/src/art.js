  /* ───────────── ART: procedural illustrations, no real person is altered ───────────── */
  let uid = 0;
  const mix = (a, b, k) => {
    const p = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), A = p(a), B = p(b);
    return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join()})`;
  };
  const grad = (id, stops, x2 = 0, y2 = 1) => h('linearGradient', { id, x1: 0, y1: 0, x2, y2 },
    stops.map(([o, c, a = 1]) => h('stop', { offset: o, 'stop-color': c, 'stop-opacity': a })));
  const radial = (id, stops, at = {}) => h('radialGradient', { id, ...at },
    stops.map(([o, c, a = 1]) => h('stop', { offset: o, 'stop-color': c, 'stop-opacity': a })));
  const blur = (id, n, local) => h('filter', local ? { id, x: '-150%', y: '-40%', width: '400%', height: '180%' }
    : { id, filterUnits: 'userSpaceOnUse', x: -200, y: -200, width: 1400, height: 1020 }, h('feGaussianBlur', { stdDeviation: n }));
  const rand = seed => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  /** Upper arch, front tooth outwards: width, height, and the default crooked offset. */
  const TEETH = [
    { w: 88, hgt: 150, r: 15, rot: 3, dy: -4 }, { w: 66, hgt: 134, r: 18, rot: -8, dy: 8 },
    { w: 70, hgt: 142, r: 15, rot: 5, dy: -8 }, { w: 54, hgt: 112, r: 19, rot: -5, dy: 6 },
    { w: 44, hgt: 98, r: 16, rot: 3, dy: 0 }, { w: 34, hgt: 82, r: 13, rot: 0, dy: 0 }];

  /** Teeth as SVG groups. shade 0..1 (warm to bright), align 0..1, width and length around 1. */
  function teeth(k, { shade, align, width = 1, length = 1, wear = 0, gap = 0 }) {
    const out = [], defs = [], gum = [];
    const top = mix('#CDB083', '#F0EADF', shade), mid = mix('#E0CBA0', '#FCFAF6', shade), tip = mix('#CDBD9F', '#E4EAEE', shade);
    defs.push(grad(k + 't', [[0, top], [.3, mid], [.78, mid], [1, tip]]),
      grad(k + 's', [[0, '#5b3a22', .42], [.17, '#5b3a22', 0], [.8, '#5b3a22', 0], [1, '#5b3a22', .4]], 1, 0),
      grad(k + 'g', [[0, '#A9504F'], [.55, '#D98582'], [1, '#C66F6D']]));
    for (const side of [-1, 1]) {
      let x = gap * side * (1 - align) * 7;
      TEETH.forEach((t, i) => {
        const c = 1 - align, odd = side < 0 ? 1 : -.55;
        const w = t.w * (i < 2 ? width : 1) * .93, H = t.hgt * length * (1 - wear * (i === 0 ? (side < 0 ? .13 : .04) : i === 1 ? .08 : 0));
        const cx = 500 + x + side * w / 2, d = Math.abs(cx - 500) / 330;
        const y0 = 236 + d * d * 26 + t.dy * c * odd * .6, y1 = y0 + H, r = t.r * (1 - wear * .5), n = w * .1;
        x += side * (w + .8);
        const L = cx - w / 2, R = cx + w / 2, chip = wear && i === 0 && side < 0 ? 15 * wear : 0;
        const p = `M${L + n} ${y0 + 20}C${L + n + 3} ${y0 - 9} ${R - n - 3} ${y0 - 9} ${R - n} ${y0 + 20}C${R - 1} ${y0 + H * .4} ${R} ${y0 + H * .6} ${R - 1} ${y1 - r}Q${R - 2} ${y1 - (i === 2 ? 5 : 0)} ${R - r} ${y1 - (i === 2 ? 3 : 0)}` +
          (i === 2 ? `Q${cx} ${y1 + 6} ${L + r} ${y1 - 3}` : `Q${cx} ${y1 + 3 - chip * .6} ${L + r + chip} ${y1 - chip * .3}`) + `Q${L + 2} ${y1 - chip - (i === 2 ? 5 : 0)} ${L + 1} ${y1 - r - chip}C${L} ${y0 + H * .6} ${L + 1} ${y0 + H * .4} ${L + n} ${y0 + 20}Z`;
        const rot = `rotate(${t.rot * c * odd} ${cx} ${y0 + 30})`;
        gum.unshift(h('path', { transform: rot, fill: `url(#${k}g)`, d: `M${L - 5} ${y0 + 34}L${L - 5} 150H${R + 5}V${y0 + 34}Q${R + 1} ${y0 + 62} ${R - 6} ${y0 + 34}H${L + 6}Q${L - 1} ${y0 + 62} ${L - 5} ${y0 + 34}Z` }));
        out.unshift(h('g', { transform: rot },
          h('path', { d: p, fill: `url(#${k}t)` }), h('path', { d: p, fill: `url(#${k}s)`, opacity: .75 }),
          h('path', { d: `M${cx - w * .2} ${y0 + 34}Q${cx - w * .27} ${y0 + H * .5} ${cx - w * .2} ${y1 - 28}`, stroke: '#fff', 'stroke-width': w * .15, 'stroke-linecap': 'round', fill: 'none', opacity: .32 + shade * .38, filter: `url(#${k}b4)` }),
          h('path', { d: `M${cx + w * .22} ${y0 + 44}V${y1 - 40}`, stroke: '#fff', 'stroke-width': w * .06, 'stroke-linecap': 'round', fill: 'none', opacity: .16 + shade * .2, filter: `url(#${k}b4)` }),
          h('path', { d: p, fill: '#2a0f0b', opacity: Math.min(.62, d * d * .62) }),
          h('path', { d: p, fill: 'none', stroke: '#6b4a33', 'stroke-width': 1, opacity: .28 })));
      });
    }
    return [h('defs', null, defs), h('g', null, gum), h('g', null, out)];
  }

  /** Full close-up. Returns the svg plus a function that swaps only the teeth. */
  function smile(params, label) {
    const k = 's' + (++uid);
    const inner = 'M176 262C290 226 420 219 500 229C580 219 710 226 824 262C764 374 636 424 500 425C364 424 236 374 176 262Z';
    const upper = 'M112 262C214 196 352 134 440 142C470 145 486 158 500 160C514 158 530 145 560 142C648 134 786 196 888 262C850 262 838 260 824 262C710 226 580 219 500 229C420 219 290 226 176 262C162 260 150 262 112 262Z';
    const lower = 'M112 262C150 262 162 262 176 262C236 374 364 424 500 425C636 424 764 374 824 262C838 262 850 262 888 262C824 440 664 551 500 552C336 551 176 440 112 262Z';
    const slot = h('g', { 'clip-path': `url(#${k}c)` });
    const put = p => slot.replaceChildren(h('rect', { x: 150, y: 190, width: 700, height: 290, fill: '#250B0A' }),
      h('path', { d: 'M300 400C360 372 640 372 700 400L650 470H350Z', fill: '#7B3433', opacity: .75, filter: `url(#${k}b9)` }), ...teeth(k, p),
      h('path', { d: 'M150 250C290 214 420 206 500 216C580 206 710 214 850 250L850 180H150Z', fill: '#2a0b0a', opacity: .6, filter: `url(#${k}b9)` }),
      h('path', { d: 'M176 262C236 374 364 424 500 425C636 424 764 374 824 262', fill: 'none', stroke: '#1d0706', 'stroke-width': 26, opacity: .55, filter: `url(#${k}b9)` }));
    put(params);
    const lipFill = d => [h('path', { d, fill: `url(#${k}l)` }), h('path', { d, filter: `url(#${k}tx)`, opacity: .34, style: 'mix-blend-mode:soft-light' })];
    const svg = h('svg', { viewBox: '0 0 1000 620', preserveAspectRatio: 'xMidYMid slice', role: 'img', 'aria-label': label || '' },
      h('defs', null,
        radial(k + 'k', [[0, '#E9BFA3'], [.55, '#D7A283'], [1, '#A86E54']], { cx: '46%', cy: '34%', r: '78%' }),
        grad(k + 'l', [[0, '#B5686A'], [.35, '#C67A79'], [.65, '#BF6E70'], [1, '#A25457']]),
        blur(k + 'b4', 3, 1), blur(k + 'b9', 10), blur(k + 'b30', 30),
        h('clipPath', { id: k + 'c' }, h('path', { d: inner })),
        h('clipPath', { id: k + 'lo' }, h('path', { d: lower })), h('clipPath', { id: k + 'up' }, h('path', { d: upper })),
        h('filter', { id: k + 'sk', x: 0, y: 0, width: '100%', height: '100%', 'color-interpolation-filters': 'sRGB' },
          h('feTurbulence', { type: 'fractalNoise', baseFrequency: '.19 .23', numOctaves: 3, seed: 4 }),
          h('feDiffuseLighting', { surfaceScale: 1.5, 'lighting-color': '#fff', diffuseConstant: 1.05 }, h('feDistantLight', { azimuth: 235, elevation: 58 }))),
        h('filter', { id: k + 'tx', x: 0, y: 0, width: '100%', height: '100%', 'color-interpolation-filters': 'sRGB' },
          h('feTurbulence', { type: 'fractalNoise', baseFrequency: '.06 .014', numOctaves: 4, seed: 9, result: 'n' }),
          h('feDiffuseLighting', { in: 'n', surfaceScale: 3.4, 'lighting-color': '#fff', diffuseConstant: 1.15, result: 'x' }, h('feDistantLight', { azimuth: 200, elevation: 48 })),
          h('feComposite', { in: 'x', in2: 'SourceGraphic', operator: 'in' }))),
      h('rect', { width: 1000, height: 620, fill: `url(#${k}k)` }),
      h('rect', { width: 1000, height: 620, filter: `url(#${k}sk)`, style: 'mix-blend-mode:soft-light', opacity: .34 }),
      h('ellipse', { cx: 500, cy: 10, rx: 150, ry: 62, fill: '#7d4633', opacity: .5, filter: `url(#${k}b30)` }),
      h('path', { d: 'M468 40Q460 100 452 134M532 40Q540 100 548 134', stroke: '#F6D3BB', 'stroke-width': 13, fill: 'none', opacity: .5, filter: `url(#${k}b9)` }),
      h('path', { d: 'M500 40V138', stroke: '#9C6048', 'stroke-width': 26, opacity: .16, filter: `url(#${k}b9)` }),
      h('path', { d: 'M96 178C56 250 62 330 108 410M904 178C944 250 938 330 892 410', stroke: '#84492f', 'stroke-width': 22, fill: 'none', opacity: .42, filter: `url(#${k}b30)` }),
      h('ellipse', { cx: 500, cy: 584, rx: 260, ry: 26, fill: '#7d4431', opacity: .55, filter: `url(#${k}b30)` }),
      h('path', { d: upper + lower, fill: '#5E2A22', opacity: .5, filter: `url(#${k}b9)`, transform: 'translate(0 7)' }),
      ...lipFill(upper), ...lipFill(lower), slot,
      h('g', { 'clip-path': `url(#${k}up)` },
        h('path', { d: 'M130 262C280 226 420 214 500 226C580 214 720 226 870 262', stroke: '#5b1d20', 'stroke-width': 26, fill: 'none', opacity: .6, filter: `url(#${k}b9)` }),
        h('path', { d: 'M250 190C340 150 420 146 446 152M554 152C580 146 660 150 750 190', stroke: '#F3B9AE', 'stroke-width': 13, fill: 'none', opacity: .6, filter: `url(#${k}b9)` })),
      h('g', { 'clip-path': `url(#${k}lo)` },
        h('path', { d: 'M196 340C300 500 400 545 500 546C600 545 700 500 804 340', stroke: '#6f2a2d', 'stroke-width': 30, fill: 'none', opacity: .55, filter: `url(#${k}b9)`, transform: 'translate(0 14)' }),
        h('path', { d: 'M320 446C400 478 600 478 680 446', stroke: '#FFDAD2', 'stroke-width': 24, 'stroke-linecap': 'round', fill: 'none', opacity: .7, filter: `url(#${k}b9)` }),
        h('path', { d: 'M392 470C450 481 530 481 580 472', stroke: '#fff', 'stroke-width': 7, 'stroke-linecap': 'round', fill: 'none', opacity: .75, filter: `url(#${k}b4)` })));
    return { svg, put };
  }

  /** Skin surface study. tone 0 = uneven pigment and redness, 1 = even. */
  function skin({ tone, red = 0, seed = 7 }, label) {
    const k = 'k' + (++uid), rnd = rand(seed * 991), spots = [];
    for (let i = 0; i < 150; i++) {
      const big = i < 26, r = big ? 9 + rnd() * 20 : 2 + rnd() * 6, x = rnd() * 1000, y = rnd() * 620, keep = rnd();
      const a = (big ? .5 : .62) * (.4 + rnd() * .6) * (keep < .16 ? 1 - tone * .6 : 1 - tone * .97);
      spots.push(h('ellipse', { cx: x, cy: y, rx: r, ry: r * (.6 + rnd() * .5), transform: `rotate(${rnd() * 180} ${x} ${y})`, fill: '#83482A', opacity: a, filter: `url(#${k}${big ? 'b' : 'a'})` }));
    }
    return h('svg', { viewBox: '0 0 1000 620', preserveAspectRatio: 'xMidYMid slice', role: 'img', 'aria-label': label || '' },
      h('defs', null, blur(k + 'a', 1.6, 1), blur(k + 'b', 5, 1), blur(k + 'r', 55),
        radial(k + 'g', [[0, mix('#E6B393', '#F1C9AE', tone)], [.6, mix('#CF9270', '#DDA986', tone)], [1, mix('#97593D', '#AD7354', tone)]], { cx: '36%', cy: '28%', r: '92%' }),
        h('filter', { id: k + 't', x: 0, y: 0, width: '100%', height: '100%', 'color-interpolation-filters': 'sRGB' },
          h('feTurbulence', { type: 'fractalNoise', baseFrequency: '.1 .12', numOctaves: 4, seed: 12 }),
          h('feDiffuseLighting', { surfaceScale: 3.2 - tone * 1.5, 'lighting-color': '#fff', diffuseConstant: 1.12 }, h('feDistantLight', { azimuth: 225, elevation: 52 })))),
      h('rect', { width: 1000, height: 620, fill: `url(#${k}g)` }),
      h('g', { fill: '#C2443A', filter: `url(#${k}r)`, opacity: red * (1 - tone * .9) }, h('ellipse', { cx: 360, cy: 330, rx: 230, ry: 130 }), h('ellipse', { cx: 760, cy: 210, rx: 130, ry: 90 })),
      h('g', null, spots),
      h('rect', { width: 1000, height: 620, filter: `url(#${k}t)`, style: 'mix-blend-mode:soft-light', opacity: .95 }),
      h('ellipse', { cx: 330, cy: 170, rx: 280, ry: 120, fill: '#FFF3E8', opacity: .16 + tone * .2, filter: `url(#${k}r)` }));
  }

  /** Profile study: v 0 = before, 1 = after (lip, chin and jawline support). */
  function profile({ v }, label) {
    const k = 'p' + (++uid), m = (a, b) => a + (b - a) * v;
    const face = `C392 40 372 92 366 140C362 168 366 184 372 200C364 214 340 250 318 284C308 300 316 312 336 314C342 316 344 322 342 330` +
      `C342 340 338 346 ${m(334, 326)} 356C${m(322, 304)} ${m(368, 366)} ${m(322, 304)} ${m(378, 382)} ${m(338, 332)} 388C${m(322, 306)} ${m(396, 398)} ${m(324, 306)} ${m(410, 418)} ${m(342, 330)} 424` +
      `C${m(352, 342)} 436 ${m(352, 338)} 446 ${m(346, 326)} 458C${m(342, 316)} ${m(482, 486)} ${m(356, 326)} ${m(502, 512)} ${m(392, 366)} ${m(510, 522)}` +
      `C${m(450, 440)} ${m(530, 520)} ${m(500, 520)} ${m(548, 496)} ${m(520, 556)} ${m(566, 486)}C${m(528, 548)} 590 ${m(524, 540)} 604 ${m(520, 534)} 640`;
    const d = `M470 0${face}H1000V0Z`;
    return h('svg', { viewBox: '0 0 1000 620', preserveAspectRatio: 'xMidYMid slice', role: 'img', 'aria-label': label || '' },
      h('defs', null, grad(k + 'g', [[0, '#F0C9AC'], [.3, '#D9A07F'], [.62, '#A96A4D'], [1, '#4b2a1f']], 1, .22), grad(k + 'b', [[0, '#CFC3B4'], [1, '#8F8677']], .6, 1),
        blur(k + 'a', 7), blur(k + 'c', 26), h('clipPath', { id: k + 'cp' }, h('path', { d })),
        h('filter', { id: k + 't', x: 0, y: 0, width: '100%', height: '100%' }, h('feTurbulence', { type: 'fractalNoise', baseFrequency: '.3', numOctaves: 2, seed: 3 }),
          h('feDiffuseLighting', { surfaceScale: 1.1, 'lighting-color': '#fff' }, h('feDistantLight', { azimuth: 200, elevation: 60 })))),
      h('rect', { width: 1000, height: 620, fill: `url(#${k}b)` }),
      h('path', { d, fill: `url(#${k}g)` }),
      h('g', { 'clip-path': `url(#${k}cp)` },
        h('path', { d: `M470 0${face}`, stroke: '#FFE9D6', 'stroke-width': 20, fill: 'none', opacity: .8, filter: `url(#${k}a)` }),
        h('path', { d: `M${m(400, 380)} ${m(536, 540)}C${m(470, 470)} ${m(560, 548)} ${m(560, 600)} ${m(560, 500)} 690 ${m(420, 380)}`, stroke: '#4d2415', 'stroke-width': m(34, 46), fill: 'none', opacity: m(.28, .62), filter: `url(#${k}c)` }),
        h('path', { d: 'M560 380C600 350 640 330 700 250', stroke: '#F3C6A8', 'stroke-width': 60, fill: 'none', opacity: m(.1, .34), filter: `url(#${k}c)` }),
        h('path', { d: `M${m(330, 312)} 360C${m(352, 344)} 356 386 368 412 386C386 390 ${m(356, 350)} 389 ${m(338, 332)} 388Z`, fill: '#A9565A', opacity: .85, filter: `url(#${k}a)` }),
        h('path', { d: `M${m(338, 332)} 390C370 392 392 390 410 388C392 408 368 422 ${m(344, 334)} 424Z`, fill: '#B9666A', opacity: .9, filter: `url(#${k}a)` }),
        h('path', { d: `M${m(334, 326)} 389C366 388 394 388 418 387`, stroke: '#54201f', 'stroke-width': 3.4, fill: 'none', 'stroke-linecap': 'round', opacity: .8 }),
        h('path', { d: 'M352 300C364 290 380 294 384 308C374 316 360 314 352 311', fill: '#5d2c1e', opacity: .5, filter: `url(#${k}a)` }),
        h('path', { d: 'M392 176C414 168 438 170 462 182', stroke: '#2e1a14', 'stroke-width': 4.5, fill: 'none', 'stroke-linecap': 'round' }),
        h('path', { d: 'M388 177C380 182 376 190 374 197M396 174C388 183 385 190 384 199M406 171C400 182 398 190 398 199', stroke: '#2e1a14', 'stroke-width': 2, fill: 'none', 'stroke-linecap': 'round' }),
        h('path', { d: 'M382 118C408 98 446 98 486 116C446 108 412 110 384 126Z', fill: '#3a2118', opacity: .85 }),
        h('path', { d: 'M640 -40C700 90 720 210 700 330C690 420 740 520 800 660H1060V-40Z', fill: '#1f1310', opacity: .94, filter: `url(#${k}a)` }),
        h('rect', { width: 1000, height: 620, filter: `url(#${k}t)`, style: 'mix-blend-mode:soft-light', opacity: .4 })));
  }

  /** Editorial fallback composition used wherever a photo cannot load, and for implant cards. */
  function art(kind = 'arch', alt = '') {
    const k = 'a' + (++uid);
    const base = h('svg', { viewBox: '0 0 600 600', preserveAspectRatio: 'xMidYMid slice', class: 'art', ...(alt ? { role: 'img', 'aria-label': alt } : { 'aria-hidden': 'true' }) },
      h('defs', null, grad(k + 'w', [[0, '#E9DFD2'], [1, '#CDBBA6']], .5, 1), grad(k + 'd', [[0, '#A98B6A'], [1, '#6E5742']]), grad(k + 'm', [[0, '#8E8A82'], [.35, '#F3F0EA'], [.6, '#C4BFB5'], [1, '#77726A']], 1, 0), blur(k + 'b', 16)),
      h('rect', { width: 600, height: 600, fill: `url(#${k}w)` }));
    const arch = (x, w, y, fill, o = 1) => h('path', { d: `M${x} 600V${y + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2}V600Z`, fill, opacity: o });
    const post = (x, s) => h('g', { transform: `translate(${x} ${300 - 170 * s}) scale(${s})` },
      h('ellipse', { cx: 4, cy: 372, rx: 90, ry: 13, fill: '#5b4632', opacity: .35, filter: `url(#${k}b)` }),
      h('path', { d: 'M-52 8C-40 -14 -16 -12 0 -4C16 -12 40 -14 52 8C64 40 46 84 34 116H-34C-46 84 -64 40 -52 8Z', fill: '#FBF8F2' }),
      h('path', { d: 'M18 -8C40 -14 56 14 54 38C52 70 42 96 34 116H10C30 80 34 30 18 -8Z', fill: '#D9CDBD' }),
      h('path', { d: 'M-22 116H22L18 146H-18Z', fill: `url(#${k}m)` }),
      h('path', { d: 'M-30 146H30L20 350Q0 372 -20 350Z', fill: `url(#${k}m)` }),
      h('g', { stroke: '#6d675e', 'stroke-width': 5, opacity: .7 }, [0, 1, 2, 3, 4, 5, 6].map(i => h('path', { d: `M${-31 + i * 1.4} ${170 + i * 26}L${31 - i * 1.4} ${160 + i * 26}` }))));
    if (kind === 'implant') base.append(arch(150, 300, 70, `url(#${k}d)`, .5), post(300, 1.12));
    else if (kind === 'full') base.append(arch(60, 480, 90, `url(#${k}d)`, .45), post(130, .62), post(243, .74), post(357, .74), post(470, .62));
    else base.append(arch(70, 460, 60, '#DCCBB7'), arch(135, 330, 140, `url(#${k}d)`, .55), arch(205, 190, 225, '#EFE6DA'));
    return base;
  }

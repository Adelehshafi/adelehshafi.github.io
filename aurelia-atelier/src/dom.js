  /* ───────────── DOM: every node is built here; text only ever becomes a text node ───────────── */
  const SVGNS = 'http://www.w3.org/2000/svg';
  const SVG = new Set('svg g path rect ellipse circle defs linearGradient radialGradient stop filter clipPath feGaussianBlur feTurbulence feDiffuseLighting feDistantLight feComposite'.split(' '));
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  function h(tag, props, ...kids) {
    const el = SVG.has(tag) ? document.createElementNS(SVGNS, tag) : document.createElement(tag);
    for (const [key, v] of Object.entries(props || {})) {
      if (key.startsWith('aria-') && typeof v === 'boolean') { el.setAttribute(key, String(v)); continue; }
      if (v == null || v === false) continue;
      if (typeof v === 'function') el.addEventListener(key, v);
      else if (key === 'checked' || key === 'value') el[key] = v;
      else el.setAttribute(key, v === true ? '' : v);
    }
    el.append(...kids.flat(9).filter(x => x != null && x !== false).map(x => x instanceof Node ? x : String(x)));
    return el;
  }

/* ---------- helpers ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const icon = name => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
const fa = (n, digits = 0) => Number(n).toLocaleString('fa-IR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
const roundTo = (n, unit) => Math.round(n / unit) * unit;
const million = n => (n >= 1e9 ? `${fa(n / 1e9, 2)} میلیارد` : `${fa(n / 1e6, n < 1e7 ? 1 : 0)} میلیون`);
const euro = n => `<span class="ltr">${fa(n, 2)} €</span>`;
const parseNumber = text => {
  const latin = String(text).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/[٬,\s]/g, '').replace(/[٫/]/g, '.');
  return latin === '' ? NaN : Number(latin);
};
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const press = (group, button) => $$('button', group).forEach(b => b.setAttribute('aria-pressed', String(b === button)));

function toast(text) {
  const box = document.createElement('div');
  box.textContent = text;
  ($('dialog[open]') || document.body).append($('#toasts'));
  $('#toasts').append(box);
  setTimeout(() => box.remove(), 4200);
}

/* ---------- clock: everything runs on Tehran time ---------- */
const QUARTER = 15 * 60000;
const tehranParts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Tehran', year: 'numeric', month: 'numeric', day: 'numeric' })
  .formatToParts(new Date()).map(p => [p.type, Number(p.value)]));
const OPEN_AT = Date.UTC(tehranParts.year, tehranParts.month - 1, tehranParts.day, 16, 30);   // 20:00 in Tehran
const dateFormat = options => {
  const f = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { timeZone: 'Asia/Tehran', ...options });
  return ms => f.format(new Date(ms));
};
const fmtTime = dateFormat({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const fmtDay = dateFormat({ weekday: 'long', day: 'numeric', month: 'long' });
const fmtDate = dateFormat({ day: 'numeric', month: 'long' });
const fmtWeekday = dateFormat({ weekday: 'long' });
const fmtFull = dateFormat({ day: 'numeric', month: 'long', year: 'numeric' });
const timeOf = step => OPEN_AT + (step - Engine.HISTORY) * QUARTER;

/* ---------- state ---------- */
const rules = Engine.cloneRules(Engine.RULES);
const ALL_OFF = Engine.cloneRules(Engine.RULES);
['night', 'burnout', 'scale', 'shield', 'ceiling', 'rebuild'].forEach(k => { ALL_OFF[k].on = false; });
const state = Engine.runWeek(rules);
const manual = Engine.runWeek(ALL_OFF, false);
const MANUAL_WEEK = manual.totals.slice();
const pastEvents = state.events.splice(0);
manual.events.length = 0;
const clock = { minute: 0, playing: true, speed: 1 };
const now = () => OPEN_AT + clock.minute * 60000;
const view = { range: 7, metric: 'views', table: false, cat: 'all', sort: null, dir: 'desc', selected: 'CMP-884' };
const afterStep = [];

/* ---------- charts ---------- */
Chart.defaults.font.family = 'Vazirmatn, Tahoma, sans-serif';
Chart.defaults.font.size = 12.5;
Chart.defaults.color = css('--soft');
Chart.defaults.borderColor = css('--line');
Chart.defaults.maintainAspectRatio = false;
if (calm) Chart.defaults.animation = false; else Chart.defaults.animation.duration = 350;
Object.assign(Chart.defaults.plugins.tooltip, {
  rtl: true, textDirection: 'rtl', backgroundColor: '#1c262e', borderColor: css('--line-2'), borderWidth: 1, padding: 10, cornerRadius: 6,
  titleColor: css('--soft'), titleFont: { weight: 500 }, bodyColor: css('--ink'), bodyFont: { size: 14, weight: 650 }, boxWidth: 12, boxHeight: 2, usePointStyle: false
});
Chart.defaults.plugins.legend.display = false;
Chart.register({
  id: 'crosshair',
  afterDatasetsDraw(chart, _, options) {
    const point = chart.tooltip && chart.tooltip.getActiveElements()[0];
    if (!point || options.off) return;
    const { ctx, chartArea } = chart;
    ctx.save();
    ctx.strokeStyle = css('--soft');
    ctx.globalAlpha = .5;
    ctx.beginPath();
    ctx.moveTo(point.element.x, chartArea.top);
    ctx.lineTo(point.element.x, chartArea.bottom);
    ctx.stroke();
    ctx.restore();
  }
}, {
  id: 'refLine',
  beforeDatasetsDraw(chart, _, options) {
    if (!options.value) return;
    const { ctx, chartArea, scales } = chart;
    const y = scales.y.getPixelForValue(options.value);
    if (y < chartArea.top || y > chartArea.bottom) return;
    ctx.save();
    ctx.strokeStyle = css('--soft');
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(chartArea.left, y);
    ctx.lineTo(chartArea.right, y);
    ctx.stroke();
    ctx.restore();
  },
  afterDatasetsDraw(chart, _, options) {
    if (!options.value) return;
    const { ctx, chartArea, scales } = chart;
    const y = scales.y.getPixelForValue(options.value);
    if (y < chartArea.top || y > chartArea.bottom) return;
    ctx.save();
    ctx.font = '500 12.5px Vazirmatn';
    ctx.fillStyle = css('--panel');
    ctx.fillRect(chartArea.left, y - 27, ctx.measureText(options.label).width + 14, 21);
    ctx.fillStyle = css('--ink');
    ctx.direction = 'rtl';
    ctx.textAlign = 'left';
    ctx.fillText(options.label, chartArea.left + 6, y - 12);
    ctx.restore();
  }
});
const lineSet = (label, data, color, extra = {}) => ({ label, data, borderColor: color, backgroundColor: color, borderWidth: 2, pointRadius: 0, pointHoverRadius: 5, pointHoverBorderWidth: 2, pointHoverBorderColor: css('--panel'), cubicInterpolationMode: 'monotone', ...extra });
const axes = (yTick, xExtra = {}, yExtra = {}) => ({
  x: { grid: { display: false }, border: { color: css('--line-2') }, ticks: { maxRotation: 0, autoSkipPadding: 18 }, ...xExtra },
  y: { position: 'right', border: { display: false }, ticks: { callback: yTick, maxTicksLimit: 6 }, ...yExtra }
});
const hover = { mode: 'index', intersect: false };

/* ---------- describing engine events in plain Persian ---------- */
const nameOf = id => (state.campaigns.find(c => c.id === id || c.baseId === id) || {}).name || id;
function describe(e) {
  switch (e.type) {
    case 'bid': return e.next < e.old
      ? { icon: 'trending-down', tone: 'good', text: `قیمت «${e.name}» از ${euro(e.old)} به ${euro(e.next)} کم شد`, why: e.reason }
      : { icon: 'trending-up', tone: '', text: `قیمت «${e.name}» از ${euro(e.old)} به ${euro(e.next)} زیاد شد`, why: e.reason };
    case 'budget': return { icon: 'rocket', tone: 'good', text: `بودجهٔ روزانهٔ «${e.name}» به ${million(e.budget)} تومان رسید`, why: e.cpa ? `هر عضو فقط ${fa(roundTo(e.cpa, 100))} تومان تمام شده` : e.reason };
    case 'pause': return { icon: 'octagon-x', tone: 'bad', text: `«${e.name}» متوقف شد`, why: e.views ? `${fa(e.views)} نمایش و فقط ${fa(e.joins, 1)} عضویت` : e.note };
    case 'rebuild': return { icon: 'copy-plus', tone: 'good', text: `«${e.name}» با مخاطب تازه بازسازی شد`, why: 'مخاطب کمپین قبلی تمام شده بود' };
    case 'night': return e.on
      ? { icon: 'moon', tone: '', text: `قانون شبانه: همهٔ قیمت‌ها ${fa(e.cut)}٪ پایین آمد`, why: 'در این ساعت‌ها عضویت کم است' }
      : { icon: 'timer', tone: '', text: 'قیمت‌ها به حالت روز برگشت', why: 'پایان بازهٔ شبانه' };
    default: return { icon: e.icon || 'shield-check', tone: e.tone || '', text: e.text, why: e.why };
  }
}
function addFeed(e, live) {
  const d = describe(e);
  const li = document.createElement('li');
  if (live) li.className = 'new';
  li.innerHTML = `<span class="${d.tone}">${icon(d.icon)}</span><span>${d.text}<small>${d.why || ''}</small></span><time>${fmtTime(e.at || timeOf(e.step))}</time>`;
  $('#feed').prepend(li);
  while ($('#feed').children.length > 40) $('#feed').lastChild.remove();
}

/* ---------- dashboard ---------- */
const METRICS = {
  views: { title: 'نمایش تبلیغ', color: css('--cyan'), get: r => r.views, format: v => fa(v), tick: v => (v >= 1e4 ? `${fa(v / 1000)} هزار` : fa(v)) },
  clicks: { title: 'کلیک', color: css('--violet'), get: r => r.clicks, format: v => fa(v), tick: v => fa(v) },
  joins: { title: 'عضویت', color: css('--green'), get: r => r.joins, format: v => fa(v), tick: v => fa(v) },
  cpa: { title: 'هزینهٔ هر عضو', color: css('--amber'), get: r => (r.joins ? r.spend / r.joins : 0), format: v => `${fa(roundTo(v, 100))} تومان`, tick: v => `${fa(v / 1000)} هزار` }
};
const slice = (rows, days) => rows.slice(-days * Engine.STEPS_PER_DAY);
function buckets(rows, days) {
  const size = { 1: 4, 3: 12, 7: 24 }[days];
  const out = [];
  for (let end = rows.length; end - size >= rows.length - days * Engine.STEPS_PER_DAY; end -= size) {
    const part = rows.slice(end - size, end);
    out.unshift({ ...Engine.sum(part), at: timeOf(part[0].step) });
  }
  return out;
}
const bucketLabel = (at, days) => (days === 1 ? fmtTime(at) : `${fmtWeekday(at)} ${fmtTime(at)}`);

const mainChart = new Chart($('#mainChart'), {
  type: 'line',
  data: { labels: [], datasets: [lineSet('', [], css('--cyan'), { fill: true })] },
  options: {
    interaction: hover,
    scales: axes(v => METRICS[view.metric].tick(v), {}, { beginAtZero: true }),
    plugins: { tooltip: { callbacks: { label: c => ` ${METRICS[view.metric].format(c.parsed.y)}  ${METRICS[view.metric].title}` } } }
  }
});

function spark(id, values, color) {
  const min = Math.min(...values), max = Math.max(...values), span = max - min || 1;
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${(i / (values.length - 1) * 120).toFixed(1)} ${(25 - (v - min) / span * 22).toFixed(1)}`).join('');
  $(id).innerHTML = `<path d="${d}" stroke="${color}"/>`;
}

function renderDashboard() {
  const rows = slice(state.totals, view.range);
  const total = Engine.sum(rows);
  const budget = Engine.WEEK_BUDGET * view.range / 7;
  const used = Math.min(100, total.spend / budget * 100);
  const cpa = total.spend / total.joins;
  const gap = (1 - cpa / Engine.TARGET_CPA) * 100;
  $('#kBudget').textContent = fa(roundTo(budget, 1e5));
  $('#kMeter i').style.width = `${used}%`;
  $('#kBudgetNote').innerHTML = `<b class="good">${fa(used)}٪</b> مصرف بهینه، ${million(Math.max(0, budget - total.spend))} مانده`;
  $('#kCpa').textContent = fa(roundTo(cpa, 100));
  $('#kCpaNote').innerHTML = `<b class="${gap >= 0 ? 'good' : 'bad'}">${fa(Math.abs(gap))}٪ ${gap >= 0 ? 'ارزان‌تر' : 'گران‌تر'}</b> از هدف ${fa(Engine.TARGET_CPA)} تومانی`;
  $('#kSaved').textContent = fa(roundTo(total.saved, 1e5));
  $('#kSavedNote').innerHTML = `<b class="good">${fa(total.saved / (total.saved + total.bots) * 100)}٪</b> از هزینهٔ بات پیش از پرداخت بسته شد`;
  $('#kCtr').textContent = fa(total.clicks / total.views * 100, 2);
  $('#kCtrNote').innerHTML = `از هر ۱۰۰ کلیک <b>${fa(total.joins / total.clicks * 100, 1)}</b> عضویت`;
  const data = buckets(state.totals, view.range);
  spark('#sCpa', data.map(METRICS.cpa.get), css('--amber'));
  spark('#sSaved', data.map(b => b.saved), css('--green'));
  spark('#sCtr', data.map(b => b.clicks / b.views), css('--violet'));

  const from = timeOf(rows[0].step), to = timeOf(rows[rows.length - 1].step + 1);
  $('#rangeLabel').textContent = `از ${fmtDate(from)} ساعت ${fmtTime(from)} تا ${fmtDate(to)} ساعت ${fmtTime(to)}`;
  const m = METRICS[view.metric];
  const each = { 1: 'هر نقطه یک ساعت', 3: 'هر نقطه ۳ ساعت', 7: 'هر نقطه ۶ ساعت' }[view.range];
  $('#chartTitle').textContent = `روند ${m.title}`;
  const whole = view.metric === 'cpa' ? `میانگین ${m.format(cpa)}` : `جمع ${m.format(total[view.metric])}`;
  $('#chartSub').textContent = `${whole}، ${each}`;
  mainChart.data.labels = data.map(b => bucketLabel(b.at, view.range));
  const set = mainChart.data.datasets[0];
  set.data = data.map(m.get);
  set.borderColor = m.color;
  set.backgroundColor = `${m.color}1a`;
  set.pointHoverBackgroundColor = m.color;
  mainChart.options.plugins.refLine = view.metric === 'cpa' ? { value: Engine.TARGET_CPA, label: `هدف ${fa(Engine.TARGET_CPA)} تومان` } : {};
  mainChart.update();
  if (view.table) {
    $('#mainTable').innerHTML = `<table class="data"><thead><tr><th>زمان</th><th>نمایش</th><th>کلیک</th><th>عضویت</th><th>CPA (تومان)</th></tr></thead><tbody>${data.map(b =>
      `<tr><td>${bucketLabel(b.at, view.range)}</td><td>${fa(b.views)}</td><td>${fa(b.clicks)}</td><td>${fa(b.joins)}</td><td>${fa(roundTo(METRICS.cpa.get(b), 100))}</td></tr>`).join('')}</tbody></table>`;
  }
  renderVersus(total);
  renderHeat();
}

function renderVersus(mine) {
  const other = Engine.sum(slice(manual.totals, view.range));
  const rows = [
    ['هزینهٔ هر عضو', mine.spend / mine.joins, other.spend / other.joins, v => `${fa(roundTo(v, 100))} تومان`],
    ['عضو جدید', mine.joins, other.joins, v => `${fa(v)} نفر`],
    ['کل هزینه', mine.spend, other.spend, v => `${million(v)} تومان`],
    ['خرج روی بات', mine.bots, other.bots, v => `${million(v)} تومان`]
  ];
  $('#versus').innerHTML = `<div class="legend"><span><i style="--c:var(--cyan)"></i>با AdMetrics</span><span><i style="--c:#5b6b76"></i>قیمت ثابت دستی</span></div>
    <dl class="vs">${rows.map(([label, a, b, f]) => {
      const top = Math.max(a, b);
      return `<div class="vs-row"><dt>${label}</dt><dd class="vs-bars" style="margin:0"><div><i style="--c:var(--cyan);width:${a / top * 62}%"></i><span><b>${f(a)}</b></span></div><div><i style="--c:#5b6b76;width:${b / top * 62}%"></i><span class="muted">${f(b)}</span></div></dd></div>`;
    }).join('')}</dl>
    <p class="takeaway">${versusLine(mine, other)}</p>`;
}
function versusLine(mine, other) {
  const cost = (1 - mine.spend / other.spend) * 100, joins = (mine.joins / other.joins - 1) * 100;
  return `ربات ${fa(Math.abs(cost))}٪ ${cost >= 0 ? 'کمتر' : 'بیشتر'} خرج کرده و ${fa(Math.abs(joins))}٪ عضو ${joins >= 0 ? 'بیشتر' : 'کمتر'} آورده است.`;
}

const HEAT = ['#0f3944', '#11505f', '#12677b', '#127e97', '#12a5c4', '#45c4de', '#7fe3f5'];
function renderHeat() {
  const cells = new Map();
  for (const row of state.totals) {
    const at = timeOf(row.step);
    const day = Math.floor((at + 3.5 * 3600000) / 86400000);
    const slot = Math.floor(Engine.hourOf(row.step) / 2);
    const key = `${day}|${slot}`;
    const cell = cells.get(key) || { views: 0, joins: 0, at };
    cell.views += row.views;
    cell.joins += row.joins;
    cells.set(key, cell);
  }
  const days = [...new Set([...cells.keys()].map(k => Number(k.split('|')[0])))].slice(-7);
  const rate = c => c.joins / c.views * 1000;
  const values = [...cells.values()].map(rate);
  const min = Math.min(...values), max = Math.max(...values);
  let html = '<span></span>' + Array.from({ length: 12 }, (_, i) => `<span>${fa(i * 2)}</span>`).join('');
  for (const day of days) {
    html += `<span class="day">${fmtWeekday(day * 86400000 + 4 * 3600000)}</span>`;
    for (let slot = 0; slot < 12; slot++) {
      const cell = cells.get(`${day}|${slot}`);
      if (!cell) { html += '<span></span>'; continue; }
      const value = rate(cell);
      const color = HEAT[Math.min(6, Math.floor((value - min) / (max - min || 1) * 7))];
      const tip = `${fmtWeekday(cell.at)} ساعت ${fa(slot * 2)} تا ${fa(slot * 2 + 2)}: ${fa(value, 1)} عضویت`;
      html += `<button type="button" style="--c:${color}" data-tip="${tip}" aria-label="${tip}" tabindex="${slot === 0 ? 0 : -1}"></button>`;
    }
  }
  const box = $('#heat');
  if (box.contains(document.activeElement)) return;
  box.innerHTML = `<div class="heat">${html}</div><div class="heat-key"><span>${fa(min, 1)}</span><i></i><span>${fa(max, 1)} عضویت از ۱۰۰۰ نمایش</span></div>
    <p class="takeaway">از نیمه‌شب تا ۷ صبح عضویت تقریباً نصف می‌شود؛ قانون شبانه برای همین است.</p>`;
}
$('#heat').addEventListener('keydown', e => {
  const move = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 12, ArrowUp: -12 }[e.key];
  if (!move) return;
  const all = $$('button', $('#heat'));
  const next = all[all.indexOf(document.activeElement) + move];
  if (next) { e.preventDefault(); next.focus(); }
});

function showTip(target) {
  const tip = $('#tip');
  tip.textContent = target.dataset.tip;
  tip.hidden = false;
  const r = target.getBoundingClientRect(), t = tip.getBoundingClientRect();
  tip.style.left = `${Math.max(8, Math.min(innerWidth - t.width - 8, r.left + r.width / 2 - t.width / 2))}px`;
  tip.style.top = `${r.top - t.height - 8}px`;
}
for (const type of ['pointerover', 'focusin']) document.addEventListener(type, e => { const t = e.target.closest && e.target.closest('[data-tip]'); if (t) showTip(t); else $('#tip').hidden = true; });
document.addEventListener('scroll', () => { $('#tip').hidden = true; }, { passive: true });

$('#rangeSeg').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  view.range = Number(b.dataset.range);
  press($('#rangeSeg'), b);
  renderDashboard();
});
$('#metricSeg').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  view.metric = b.dataset.metric;
  press($('#metricSeg'), b);
  renderDashboard();
});
$('#tableBtn').addEventListener('click', () => {
  view.table = !view.table;
  $('#tableBtn').setAttribute('aria-pressed', String(view.table));
  $('#mainWrap').hidden = view.table;
  $('#mainTable').hidden = !view.table;
  renderDashboard();
});

/* ---------- campaigns ---------- */
const STATUS = {
  active: ['circle-check', 'good', 'فعال'],
  optimizing: ['refresh-cw', 'warn', 'در حال بهینه‌سازی خودکار'],
  paused: ['octagon-x', 'bad', 'متوقف به دلیل بازدهی پایین'],
  frozen: ['snowflake', 'bad', 'توقف موقت، حملهٔ بات']
};
function statusHtml(c) {
  let [ic, tone, label] = STATUS[c.status];
  if (c.status === 'paused' && c.note && c.note !== 'بازدهی پایین') label = `متوقف، ${c.note}`;
  return `<span class="state"><span class="${tone}">${icon(ic)}</span>${label}</span>`;
}
function stats(c) {
  const day = Engine.sum(c.history.slice(-Engine.STEPS_PER_DAY));
  const src = day.joins > 1 ? day : Engine.sum(c.history);
  return { cpm: c.target, cpa: src.spend / src.joins, roas: src.value / src.spend };
}
const selected = () => state.campaigns.find(c => c.baseId === view.selected);

function renderCampaigns() {
  const list = state.campaigns.filter(c => view.cat === 'all' || c.cat === view.cat).map(c => ({ c, s: stats(c) }));
  if (view.sort) list.sort((a, b) => (a.s[view.sort] - b.s[view.sort]) * (view.dir === 'asc' ? 1 : -1));
  const body = $('#campRows');
  const focus = body.contains(document.activeElement) ? [document.activeElement.closest('tr').dataset.id, document.activeElement.className.split(' ')[0]] : null;
  body.innerHTML = list.map(({ c, s }) => `<tr data-id="${c.baseId}" class="${c.baseId === view.selected ? 'sel' : ''}">
    <td><button type="button" class="camp-name">${c.name}</button><small>${c.id}</small></td>
    <td>${c.channel} <span class="muted">(${Engine.CATEGORIES[c.cat]})</span><small>${c.handle}</small></td>
    <td>${statusHtml(c)}</td>
    <td class="n" data-l="CPM">${euro(s.cpm)}<small>${fa(roundTo(s.cpm * state.fx, 1000))} تومان</small></td>
    <td class="n" data-l="CPA"><span class="${s.cpa <= Engine.TARGET_CPA ? '' : 'bad'}">${fa(roundTo(s.cpa, 100))}</span><small>تومان</small></td>
    <td class="n" data-l="ROAS"><span class="ltr">${fa(s.roas, 1)}×</span></td>
    <td><button type="button" class="switch" role="switch" aria-checked="${c.auto}" aria-label="حالت خودکار ${c.name}"></button></td></tr>`).join('');
  if (focus) { const el = $(`tr[data-id="${focus[0]}"] .${focus[1]}`, body); if (el) el.focus(); }
  $('#ticker').innerHTML = [0, 1].map(() => state.campaigns.map(c => {
    const s = stats(c), good = s.cpa <= Engine.TARGET_CPA;
    return `<span><b>${c.channel}</b> CPM ${euro(c.target)} <span class="${good ? 'up' : 'down'}" style="padding:0;border:0">${good ? '▲' : '▼'} CPA ${fa(roundTo(s.cpa, 100))}</span></span>`;
  }).join('')).join('');
}

let bidChart;
const BID_POINTS = Array.from({ length: 28 }, (_, i) => +(.3 + i * .1).toFixed(2));
function renderBidder() {
  const c = selected();
  if (bidChart) bidChart.destroy();
  $('#bidder').innerHTML = `<h2 id="bidName">${c.name}</h2><p class="muted">${c.channel}، دستهٔ ${Engine.CATEGORIES[c.cat]}</p><div id="bidState">${statusHtml(c)}</div>
    <div class="bid-now"><span>قیمت هر ۱۰۰۰ نمایش</span><b id="bidOut"></b></div>
    <input type="range" id="bidRange" min="0.3" max="3" step="0.01" value="${c.target}" aria-label="قیمت هر هزار نمایش به یورو">
    <dl class="outlook"><div><dt>بازدید روزانه</dt><dd id="oViews"></dd></div><div><dt>شانس برد در مزایده</dt><dd id="oWin"></dd></div><div><dt>عضو جدید در روز</dt><dd id="oJoins"></dd></div><div><dt>هزینهٔ هر عضو</dt><dd id="oCpa"></dd></div></dl>
    <p class="muted" style="margin-top:12px">بازدید روزانه در هر قیمت</p><div class="canvas" style="margin-top:4px"><canvas id="bidChart" role="img" aria-label="بازدید روزانهٔ پیش‌بینی‌شده در هر قیمت"></canvas></div>
    <p class="hint" id="bidHint"></p><div class="bid-act"><button class="btn primary" type="button" id="bidApply">ثبت این قیمت</button><button class="btn" type="button" id="bidBest">بهترین قیمت را پیدا کن</button><button class="btn" type="button" id="bidResume" ${c.status === 'paused' ? '' : 'hidden'}>راه‌اندازی دوباره</button></div>`;
  const curve = BID_POINTS.map(b => ({ x: b, y: Engine.forecast(state, c, b, rules).views }));
  bidChart = new Chart($('#bidChart'), {
    type: 'line',
    data: { datasets: [lineSet('بازدید روزانه', curve, css('--cyan'), { fill: true, backgroundColor: `${css('--cyan')}1a` }), { data: [], pointRadius: 6, pointHoverRadius: 7, pointBackgroundColor: css('--ink'), borderColor: css('--cyan'), pointBorderWidth: 3, showLine: false }] },
    options: { interaction: hover, animation: false, scales: axes(v => fa(v), { type: 'linear', min: .3, max: 3, ticks: { callback: v => `${fa(v, 1)} €`, maxTicksLimit: 6 } }, { beginAtZero: true, ticks: { maxTicksLimit: 4, callback: v => fa(v) } }),
      plugins: { tooltip: { filter: i => i.datasetIndex === 0, callbacks: { title: i => (i[0] ? `${fa(i[0].parsed.x, 2)} یورو` : ''), label: i => ` ${fa(i.parsed.y)} بازدید` } } } }
  });
  const range = $('#bidRange');
  const preview = () => {
    const bid = Number(range.value), f = Engine.forecast(state, c, bid, rules);
    range.style.setProperty('--p', `${(bid - .3) / 2.7 * 100}%`);
    $('#bidOut').innerHTML = euro(bid);
    range.setAttribute('aria-valuetext', `${fa(bid, 2)} یورو`);
    $('#oViews').textContent = fa(f.views);
    $('#oWin').textContent = `${fa(f.win * 100)}٪`;
    $('#oJoins').textContent = fa(f.joins, f.joins < 10 ? 1 : 0);
    $('#oCpa').innerHTML = `<span class="${f.cpa > Engine.TARGET_CPA ? 'bad' : 'good'}">${fa(roundTo(f.cpa, 100))}</span> <small>تومان</small>`;
    bidChart.data.datasets[1].data = [{ x: bid, y: f.views }];
    bidChart.update('none');
    const capped = f.spend > c.budget * .985;
    $('#bidHint').textContent = rules.ceiling.on && bid > rules.ceiling.max ? `سقف مجاز ${fa(rules.ceiling.max, 2)} یورو است؛ ربات بالاتر از آن پیشنهاد نمی‌دهد.`
      : capped ? 'بودجهٔ روزانه زودتر از پایان روز تمام می‌شود؛ قیمت بالاتر فقط بازدید را گران‌تر می‌کند.'
        : f.cpa > Engine.TARGET_CPA ? 'با این قیمت، هر عضو از هدف گران‌تر تمام می‌شود.' : `هزینهٔ پیش‌بینی‌شدهٔ روز: ${million(f.spend)} تومان از ${million(c.budget)}.`;
    $('#bidApply').disabled = false;
  };
  range.addEventListener('input', preview);
  $('#bidApply').addEventListener('click', () => {
    const bid = Number(range.value), old = c.target;
    c.target = bid;
    c.auto = false;
    logLine('api', 'POST', `/api/v2/telegram-ads/campaigns/${c.id}/set-cpm (new: ${bid.toFixed(2)}€, old: ${old.toFixed(2)}€) by: user`);
    addFeed({ at: now(), icon: 'sliders-horizontal', text: `قیمت «${c.name}» دستی روی ${euro(bid)} رفت`, why: 'تصمیم شما؛ حالت خودکار این کمپین خاموش شد' }, true);
    toast(`قیمت ثبت شد. ${c.name} حالا دستی است.`);
    renderCampaigns();
  });
  $('#bidBest').addEventListener('click', () => {
    const options = Array.from({ length: 271 }, (_, i) => .3 + i / 100).filter(b => !rules.ceiling.on || b <= rules.ceiling.max).map(b => ({ b, f: Engine.forecast(state, c, b, rules) }));
    const ok = options.filter(o => o.f.cpa <= Engine.TARGET_CPA * .9);
    const best = (ok.length ? ok : options).reduce((a, o) => (ok.length ? o.f.joins > a.f.joins * 1.002 : o.f.cpa < a.f.cpa) ? o : a);
    range.value = best.b;
    preview();
    $('#bidHint').textContent = ok.length ? 'بیشترین عضو، با هزینه‌ای حداقل ۱۰٪ پایین‌تر از هدف. برای اعمال، قیمت را ثبت کنید.' : 'این کانال در هیچ قیمتی به هدف نمی‌رسد؛ این ارزان‌ترین حالت است.';
  });
  $('#bidResume').addEventListener('click', () => {
    Object.assign(c, { status: 'active', note: '', window: { views: 0, joins: 0 }, changedAt: -99 });
    toast(`${c.name} دوباره روشن شد. اگر باز هم کم‌بازده باشد، ربات قطعش می‌کند.`);
    renderCampaigns();
    renderBidder();
  });
  preview();
}

$('#campRows').addEventListener('click', e => {
  const row = e.target.closest('tr');
  if (!row) return;
  const c = state.campaigns.find(x => x.baseId === row.dataset.id);
  if (e.target.closest('.switch')) {
    c.auto = !c.auto;
    logLine('event', 'EVENT', `autopilot_${c.auto ? 'enabled' : 'disabled'}: ${c.id}`);
    toast(c.auto ? `${c.name}: ربات قیمت را تنظیم می‌کند.` : `${c.name}: قیمت ثابت می‌ماند تا خودتان عوضش کنید.`);
    renderCampaigns();
    return;
  }
  view.selected = c.baseId;
  renderCampaigns();
  renderBidder();
  if (innerWidth <= 1240) $('#bidder').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
});
$('#catSeg').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  view.cat = b.dataset.cat;
  press($('#catSeg'), b);
  renderCampaigns();
});
$('.camps thead').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  view.dir = view.sort === b.dataset.sort && view.dir === 'desc' ? 'asc' : 'desc';
  view.sort = b.dataset.sort;
  $$('.camps thead button').forEach(x => { delete x.dataset.dir; x.closest('th').removeAttribute('aria-sort'); });
  b.dataset.dir = view.dir;
  b.closest('th').setAttribute('aria-sort', view.dir === 'asc' ? 'ascending' : 'descending');
  renderCampaigns();
});

/* ---------- rules ---------- */
const field = (rule, key, label, short) => `<input data-rule="${rule}" data-key="${key}" class="${short ? 'short' : ''}" inputmode="decimal" aria-label="${label}">`;
const RULE_CARDS = [
  { id: 'night', icon: 'moon', title: 'قانون شبانه', say: `از ساعت ${field('night', 'from', 'ساعت شروع', 1)} تا ${field('night', 'to', 'ساعت پایان', 1)} قیمت مزایده ${field('night', 'cut', 'درصد کاهش', 1)}٪ کم شود تا بودجه در ساعت‌های کم‌بازده نسوزد.` },
  { id: 'burnout', icon: 'flame', title: 'قطع خودکار کانال‌های سوخته', say: `اگر کانالی بعد از ${field('burnout', 'views', 'تعداد نمایش')} نمایش کمتر از ${field('burnout', 'joins', 'تعداد عضویت', 1)} عضویت داد، تبلیغ در آن کانال فوراً متوقف شود.` },
  { id: 'scale', icon: 'rocket', title: 'افزایش بودجهٔ کمپین برنده', say: `اگر CPA کمتر از ${field('scale', 'cpa', 'سقف هزینهٔ هر عضو')} تومان بود، بودجهٔ روزانه ${field('scale', 'boost', 'درصد افزایش', 1)}٪ شارژ شود.` },
  { id: 'shield', icon: 'shield-check', title: 'سپر ضد بات', say: 'نمایش و کلیک مشکوک پیش از پرداخت بسته شود و کمپین زیر حمله چند دقیقه یخ بزند.' },
  { id: 'ceiling', icon: 'gauge', title: 'سقف مجاز قیمت', say: `ربات هیچ‌وقت بالاتر از ${field('ceiling', 'max', 'سقف قیمت به یورو', 1)} یورو پیشنهاد ندهد، حتی اگر رقیب بالا برود.` },
  { id: 'rebuild', icon: 'copy-plus', title: 'بازسازی کمپین تمام‌شده', say: 'وقتی مخاطب یک کمپین تمام شد، نسخهٔ تازه با کانال‌های هدف جدید ساخته شود.' }
];
const METRIC_NAMES = { cpa: 'CPA', joinRate: 'نرخ عضویت', ctr: 'CTR', cpm: 'CPM', roas: 'ROAS' };
const UNITS = { cpa: 'تومان', joinRate: 'درصد', ctr: 'درصد', cpm: 'تومان', roas: 'برابر' };
const DEFAULTS = { cpa: '۸۰٬۰۰۰', joinRate: '۰٫۵', ctr: '۴', cpm: '۵۰۰٬۰۰۰', roas: '۲' };
const ACTIONS = { lower: a => `CPM ${fa(a)}٪ کم شود`, raise: a => `CPM ${fa(a)}٪ زیاد شود`, budget: a => `بودجهٔ روزانه ${fa(a)}٪ زیاد شود`, pause: () => 'کمپین متوقف شود' };
const LIMITS = { from: [0, 24], to: [0, 24], cut: [0, 90], views: [200, 20000], joins: [1, 50], cpa: [10000, 500000], boost: [5, 200], max: [.5, 3] };
const decimals = n => (Number.isInteger(n) ? 0 : 2);

function renderRules() {
  $('#ruleList').innerHTML = RULE_CARDS.map(r => `<li class="rule" data-id="${r.id}">${icon(r.icon)}<h3>${r.title}</h3><button type="button" class="switch" role="switch" aria-label="${r.title}"></button><p class="say">${r.say}</p><p class="effect"></p></li>`).join('')
    + rules.custom.map(r => `<li class="rule" data-id="${r.id}">${icon('sliders-horizontal')}<h3>قانون شما</h3><button type="button" class="switch" role="switch" aria-label="قانون شما"></button><p class="say">اگر ${METRIC_NAMES[r.metric]} ${r.op === 'gt' ? 'بیشتر' : 'کمتر'} از ${fa(r.value, decimals(r.value))} ${UNITS[r.metric]} شد، بعد از ${fa(r.views)} نمایش ${ACTIONS[r.action](r.amount)}. <button type="button" class="del">حذف</button></p><p class="effect"></p></li>`).join('');
  $$('#ruleList input').forEach(input => { input.value = ruleText(input); });
  evaluateRules();
}
const ruleOf = id => rules[id] && !Array.isArray(rules[id]) ? rules[id] : rules.custom.find(r => r.id === id);
const ruleText = input => {
  const n = rules[input.dataset.rule][input.dataset.key];
  return input.dataset.key === 'from' && n === 0 ? '۲۴:۰۰' : input.dataset.key === 'from' || input.dataset.key === 'to' ? `${fa(n)}:۰۰` : fa(n, decimals(n));
};

const backChart = new Chart($('#backChart'), {
  type: 'line',
  data: { labels: [], datasets: [lineSet('قوانین فعلی', [], css('--cyan')), lineSet('مدیریت دستی', [], '#8494a0')] },
  options: { interaction: hover, scales: axes(v => `${fa(v / 1000)} هزار`, {}, { beginAtZero: true }),
    plugins: { legend: { display: true, rtl: true, textDirection: 'rtl', position: 'top', align: 'start', labels: { boxWidth: 16, boxHeight: 2 } }, tooltip: { callbacks: { label: c => ` ${fa(roundTo(c.parsed.y, 100))} تومان  ${c.dataset.label}` } } } }
});
const weekDays = rows => Array.from({ length: 7 }, (_, d) => Engine.sum(rows.slice(d * 96, d * 96 + 96)));

function evaluateRules() {
  const week = Engine.runWeek(rules).totals;
  const base = Engine.sum(week), hand = Engine.sum(MANUAL_WEEK);
  $$('#ruleList .rule').forEach(li => {
    const rule = ruleOf(li.dataset.id);
    li.classList.toggle('off', !rule.on);
    $('.switch', li).setAttribute('aria-checked', String(rule.on));
    rule.on = !rule.on;
    const flipped = Engine.sum(Engine.runWeek(rules).totals);
    rule.on = !rule.on;
    const [on, off] = rule.on ? [base, flipped] : [flipped, base];
    const joins = on.joins - off.joins, cpa = on.spend / on.joins - off.spend / off.joins, bots = off.bots - on.bots;
    const parts = [];
    if (bots > 1e6) parts.push(`${million(bots)} تومان کمتر برای بات`);
    if (Math.abs(joins) >= 3) parts.push(`${fa(Math.abs(joins))} عضو ${joins > 0 ? 'بیشتر' : 'کمتر'}`);
    if (Math.abs(cpa) >= 150) parts.push(`هر عضو ${fa(roundTo(Math.abs(cpa), 100))} تومان ${cpa < 0 ? 'ارزان‌تر' : 'گران‌تر'}`);
    $('.effect', li).textContent = parts.length ? `${rule.on ? 'اثر در ۷ روز' : 'اگر روشن شود'}: ${parts.join('، ')}` : li.dataset.id === 'ceiling' ? 'در هفتهٔ آرام اثری ندارد؛ در جنگ مزایده بودجه را نگه می‌دارد.' : 'در این ۷ روز اثر محسوسی نداشته است.';
  });
  const mineDays = weekDays(week), handDays = weekDays(MANUAL_WEEK);
  backChart.data.labels = mineDays.map((_, d) => fmtWeekday(timeOf(d * 96 + 48)));
  backChart.data.datasets[0].data = mineDays.map(d => d.spend / d.joins);
  backChart.data.datasets[1].data = handDays.map(d => d.spend / d.joins);
  backChart.update();
  const row = (label, a, b, f, lowGood) => {
    const change = (a / b - 1) * 100, better = lowGood ? change < 0 : change > 0;
    return `<tr><td>${label}</td><td><b>${f(a)}</b></td><td>${f(b)}</td><td class="${Math.abs(change) < .5 ? '' : better ? 'good' : 'bad'}">${fa(Math.abs(change))}٪ ${change < 0 ? 'کمتر' : 'بیشتر'}</td></tr>`;
  };
  $('#backTable').innerHTML = `<table class="data"><thead><tr><th></th><th>قوانین فعلی</th><th>دستی</th><th>تفاوت</th></tr></thead><tbody>
    ${row('هزینهٔ هر عضو', base.spend / base.joins, hand.spend / hand.joins, v => fa(roundTo(v, 100)), true)}${row('عضو جدید', base.joins, hand.joins, v => fa(v))}${row('کل هزینه', base.spend, hand.spend, million, true)}${row('خرج روی بات', base.bots, hand.bots, million, true)}</tbody></table>
    <p class="muted" style="margin-top:10px">مدیریت دستی یعنی قیمت ثابت، بدون قانون و بدون سپر ضد بات.</p>`;
}

function toggleRule(id) {
  const rule = ruleOf(id);
  rule.on = !rule.on;
  logLine('event', 'EVENT', `rule_${rule.on ? 'enabled' : 'disabled'}: ${id}`);
  evaluateRules();
  renderBidder();
}
$('#ruleList').addEventListener('click', e => {
  const li = e.target.closest('.rule');
  if (e.target.closest('.switch')) toggleRule(li.dataset.id);
  if (e.target.closest('.del')) { rules.custom = rules.custom.filter(r => r.id !== li.dataset.id); renderRules(); }
});
$('#ruleList').addEventListener('change', e => {
  const input = e.target, { rule, key } = input.dataset;
  if (!key) return;
  let value = parseNumber(input.value.replace(/[:：].*/, ''));
  const [min, max] = LIMITS[key];
  if (Number.isNaN(value)) toast('فقط عدد وارد کنید.');
  else {
    if (value < min || value > max) toast(`عدد باید بین ${fa(min, decimals(min))} و ${fa(max)} باشد.`);
    value = Math.min(max, Math.max(min, key === 'max' ? value : Math.round(value)));
    if (key === 'from' || key === 'to') value %= 24;
    rules[rule][key] = value;
    evaluateRules();
    renderBidder();
  }
  input.value = ruleText(input);
});
const builder = $('#builder');
builder.metric.addEventListener('change', () => { $('#unit').textContent = UNITS[builder.metric.value]; builder.value.value = DEFAULTS[builder.metric.value]; });
builder.action.addEventListener('change', () => { $('#amountBox').hidden = builder.action.value === 'pause'; });
builder.addEventListener('submit', e => {
  e.preventDefault();
  const value = parseNumber(builder.value.value), views = parseNumber(builder.views.value), amount = parseNumber(builder.amount.value);
  const say = text => { $('#builderMsg').textContent = text; };
  if (!(value > 0) || !(views >= 100)) return say('مقدار باید بیشتر از صفر و حداقل نمایش ۱۰۰ باشد.');
  if (builder.action.value !== 'pause' && !(amount >= 1 && amount <= 100)) return say('درصد را بین ۱ تا ۱۰۰ بگذارید.');
  if (rules.custom.length >= 5) return say('در این نمونه حداکثر ۵ قانون می‌شود ساخت. یکی را حذف کنید.');
  rules.custom.push({ id: `custom-${Date.now()}`, on: true, metric: builder.metric.value, op: builder.op.value, value, views, action: builder.action.value, amount: amount || 0 });
  logLine('event', 'EVENT', `rule_created: if ${builder.metric.value} ${builder.op.value} ${value} then ${builder.action.value}`);
  renderRules();
  say('قانون اضافه و روی هفتهٔ گذشته آزمایش شد. نتیجه زیر همان قانون آمده است.');
});

/* ---------- waste calculator ---------- */
function renderCalc() {
  const budget = $('#cBudget').value * 1e6, cpa = $('#cCpa').value * 1000, bot = $('#cBot').value / 100, night = $('#cNight').value / 100;
  const botWaste = budget * bot, nightWaste = budget * (1 - bot) * night * .35, waste = botWaste + nightWaste;
  $('#cBudgetOut').textContent = `${million(budget)} تومان`;
  $('#cCpaOut').textContent = `${fa(cpa)} تومان`;
  $('#cBotOut').textContent = `${fa(bot * 100)}٪`;
  $('#cNightOut').textContent = `${fa(night * 100)}٪`;
  $('#cWaste').textContent = fa(roundTo(waste, 1e5));
  $('#cJoins').innerHTML = `با همین پول می‌شد حدود <b>${fa(waste / cpa)}</b> عضو دیگر گرفت.`;
  $('#cParts').innerHTML = `<dt>نمایش و کلیک نامعتبر: کل سهم بات</dt><dd>${million(botWaste)}</dd><dt>خرج شبانه: ۳۵٪ از باقی‌ماندهٔ همان ساعت‌ها</dt><dd>${million(nightWaste)}</dd>`;
  $$('.calc input').forEach(i => i.style.setProperty('--p', `${(i.value - i.min) / (i.max - i.min) * 100}%`));
}
$('.calc').addEventListener('input', renderCalc);

/* ---------- live clock ---------- */
function renderClock() {
  const inQuarter = clock.minute % 15;
  $('#simTime').textContent = fmtTime(now());
  $('#simDate').textContent = fmtDay(now());
  $('#nextRun').textContent = `${fa(15 - inQuarter)} دقیقه`;
  $('#nextBar').style.width = `${inQuarter / 15 * 100}%`;
  $('#fxRate').textContent = fa(state.fx);
}
function runStep() {
  state.fx = Math.round(Engine.guardRate(state.fx, Engine.BASE_FX * (1 + Math.sin(state.step / 9) * .004)).rate / 10) * 10;
  manual.fx = state.fx;
  Engine.advance(state, rules);
  Engine.advance(manual, ALL_OFF);
  manual.events.length = 0;
  const events = state.events.splice(0);
  events.forEach(e => addFeed({ ...e, at: now() }, true));
  afterStep.forEach(fn => fn(events));
}
function renderAll() {
  renderDashboard();
  renderCampaigns();
  $('#bidState').innerHTML = statusHtml(selected());
  $('#bidResume').hidden = selected().status !== 'paused';
}
function tick(minutes) {
  let stepped = false;
  for (let i = 0; i < minutes; i++) {
    clock.minute += 1;
    if (clock.minute % 15 === 0) { runStep(); stepped = true; }
  }
  renderClock();
  if (stepped) renderAll();
}
setInterval(() => { if (clock.playing && !document.hidden) tick(clock.speed); }, 1000);
$('#playBtn').addEventListener('click', () => {
  clock.playing = !clock.playing;
  $('#playBtn').innerHTML = icon(clock.playing ? 'pause' : 'play');
  $('#playBtn').setAttribute('aria-label', clock.playing ? 'توقف ساعت' : 'ادامهٔ ساعت');
});
$('#speedBtn').addEventListener('click', () => {
  clock.speed = clock.speed === 1 ? 5 : 1;
  $('#speedBtn').setAttribute('aria-pressed', String(clock.speed === 5));
});
$('#nightBtn').addEventListener('click', () => {
  const minuteOfDay = (Engine.START_HOUR * 60 + clock.minute) % 1440;
  tick(1440 - minuteOfDay + 15);
  toast(rules.night.on ? `نیمه‌شب شد. قانون شبانه قیمت‌ها را ${fa(rules.night.cut)}٪ پایین آورد.` : 'نیمه‌شب شد، ولی قانون شبانه خاموش است.');
});

/* ---------- navigation highlight ---------- */
const navLinks = $$('.nav a');
const spy = new IntersectionObserver(entries => entries.forEach(e => {
  if (e.isIntersecting) navLinks.forEach(a => a.classList.toggle('on', a.hash === `#${e.target.id}`));
}), { rootMargin: '-30% 0px -65%' });
$$('main > section').forEach(s => spy.observe(s));

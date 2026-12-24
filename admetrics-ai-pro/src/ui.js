/* ---------- helpers ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const icon = name => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
const num = (n, digits = 0) => Number(n).toLocaleString(T('en-US', 'fa-IR'), { minimumFractionDigits: digits, maximumFractionDigits: digits });
const roundTo = (n, unit) => Math.round(n / unit) * unit;
/* The engine counts in tomans and euros. The English page shows the same week in US dollars, scaled to
   price levels that are common in US and EU auctions: a CPM of about $5 to $13. */
const USD_PER_BID = 1.17 * 5;
const TOMAN_PER_USD = Engine.BASE_FX / USD_PER_BID;
const usd = n => { const d = n / TOMAN_PER_USD, digits = d >= 100 ? 0 : 2; return `$${num(d, digits)}`; };
const UNIT = T('', ' تومان');
const PCT = T('%', '٪');
const amount = (n, unit = 1) => (isFa ? num(roundTo(n, unit)) : usd(n));
const million = n => (!isFa ? usd(n) : n >= 1e9 ? `${num(n / 1e9, 2)} میلیارد` : `${num(n / 1e6, n < 1e7 ? 1 : 0)} میلیون`);
const rateText = n => (isFa ? num(n) : `$${num(n / Engine.BASE_FX * 1.17, 4)}`);
const bidText = (n, digits = 2) => T(`$${num(n * USD_PER_BID, digits)}`, `${num(n, digits)} €`);
const bidLog = n => T(`$${(n * USD_PER_BID).toFixed(2)}`, `${n.toFixed(2)}€`);
const bidJson = n => Number((n * T(USD_PER_BID, 1)).toFixed(2));
const BID_CURRENCY = T('USD', 'EUR');
const FONT = T('"Plus Jakarta Sans", Vazirmatn', 'Vazirmatn');
const PLATFORMS = { meta: 'Meta Ads', google: 'Google Ads', tiktok: 'TikTok Ads', telegram: 'Telegram Ads' };
const platformOf = c => (isFa ? 'Telegram Ads' : PLATFORMS[c.platform]);
const euro = n => `<span class="ltr">${bidText(n)}</span>`;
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

/* ---------- clock: Tehran time on the Persian page, New York time on the English one ---------- */
const HOME = T('America/New_York', 'Asia/Tehran');
const QUARTER = 15 * 60000;
const homeParts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: HOME, year: 'numeric', month: 'numeric', day: 'numeric' })
  .formatToParts(new Date()).map(p => [p.type, Number(p.value)]));
/* Today's distance from UTC is used for the whole week, so a daylight-saving change cannot shift the night rule. */
const HOME_OFFSET = (() => {
  const text = new Intl.DateTimeFormat('en-US', { timeZone: HOME, timeZoneName: 'longOffset' }).formatToParts(new Date()).find(p => p.type === 'timeZoneName').value;
  const [, sign, h, m] = text.match(/([+-])(\d+):(\d+)/);
  return (sign === '-' ? -1 : 1) * (h * 60 + Number(m)) * 60000;
})();
const OPEN_AT = Date.UTC(homeParts.year, homeParts.month - 1, homeParts.day, Engine.START_HOUR) - HOME_OFFSET;
const dateFormat = options => {
  const f = new Intl.DateTimeFormat(T('en-US', 'fa-IR-u-ca-persian'), { timeZone: 'UTC', ...options });
  return ms => f.format(new Date(ms + HOME_OFFSET));
};
const fmtTime = dateFormat(isFa ? { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' } : { hour: 'numeric', minute: '2-digit' });
const fmtDay = dateFormat({ weekday: 'long', day: 'numeric', month: 'long' });
const fmtDate = dateFormat({ day: 'numeric', month: 'long' });
const fmtWeekday = dateFormat({ weekday: T('short', 'long') });
const hourText = h => (isFa ? num(h) : `${h % 12 || 12} ${h % 24 < 12 ? 'AM' : 'PM'}`);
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
Chart.defaults.font.family = `${FONT}, Tahoma, sans-serif`;
Chart.defaults.font.size = 12.5;
Chart.defaults.maintainAspectRatio = false;
if (calm) Chart.defaults.animation = false; else Chart.defaults.animation.duration = 350;
Object.assign(Chart.defaults.plugins.tooltip, {
  rtl: isFa, textDirection: T('ltr', 'rtl'), borderWidth: 1, padding: 10, cornerRadius: 6,
  titleFont: { weight: 500 }, bodyFont: { size: 14, weight: 650 }, boxWidth: 12, boxHeight: 2, usePointStyle: false
});
Chart.defaults.plugins.legend.display = false;
function chartColors() {
  Chart.defaults.color = css('--soft');
  Chart.defaults.borderColor = css('--line');
  Object.assign(Chart.defaults.plugins.tooltip, { backgroundColor: css('--pop'), borderColor: css('--line-2'), titleColor: css('--soft'), bodyColor: css('--ink') });
}
chartColors();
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
    ctx.font = `500 12.5px ${FONT}`;
    ctx.fillStyle = css('--panel');
    ctx.fillRect(chartArea.left, y - 27, ctx.measureText(options.label).width + 14, 21);
    ctx.fillStyle = css('--ink');
    ctx.direction = T('ltr', 'rtl');
    ctx.textAlign = 'left';
    ctx.fillText(options.label, chartArea.left + 6, y - 12);
    ctx.restore();
  }
});
const lineSet = (label, data, color, extra = {}) => ({ label, data, borderColor: color, backgroundColor: color, borderWidth: 2, pointRadius: 0, pointHoverRadius: 5, pointHoverBorderWidth: 2, pointHoverBorderColor: () => css('--panel'), cubicInterpolationMode: 'monotone', ...extra });
const axes = (yTick, xExtra = {}, yExtra = {}) => ({
  x: { grid: { display: false }, border: { color: () => css('--line-2') }, ticks: { maxRotation: 0, autoSkipPadding: 18 }, ...xExtra },
  y: { position: T('left', 'right'), border: { display: false }, ticks: { callback: yTick, maxTicksLimit: 6 }, ...yExtra }
});
const hover = { mode: 'index', intersect: false };

/* ---------- describing engine events in plain words ---------- */
const nameOf = id => (state.campaigns.find(c => c.id === id || c.baseId === id) || {}).name || id;
function describe(e) {
  switch (e.type) {
    case 'bid': return e.next < e.old
      ? { icon: 'trending-down', tone: 'good', text: T(`Lowered the bid for “${e.name}” from ${euro(e.old)} to ${euro(e.next)}`, `قیمت «${e.name}» از ${euro(e.old)} به ${euro(e.next)} کم شد`), why: e.reason }
      : { icon: 'trending-up', tone: '', text: T(`Raised the bid for “${e.name}” from ${euro(e.old)} to ${euro(e.next)}`, `قیمت «${e.name}» از ${euro(e.old)} به ${euro(e.next)} زیاد شد`), why: e.reason };
    case 'budget': return { icon: 'rocket', tone: 'good', text: T(`Raised the daily budget for “${e.name}” to ${million(e.budget)}`, `بودجهٔ روزانهٔ «${e.name}» به ${million(e.budget)}${UNIT} رسید`), why: e.cpa ? T(`Each sign-up cost only ${amount(e.cpa)}`, `هر عضو فقط ${amount(e.cpa, 100)}${UNIT} تمام شده`) : e.reason };
    case 'pause': return { icon: 'octagon-x', tone: 'bad', text: T(`Paused “${e.name}”`, `«${e.name}» متوقف شد`), why: e.views ? T(`${num(e.views)} views and only ${num(e.joins, 1)} sign-ups`, `${num(e.views)} نمایش و فقط ${num(e.joins, 1)} عضویت`) : e.note };
    case 'rebuild': return { icon: 'copy-plus', tone: 'good', text: T(`Rebuilt “${e.name}” with a fresh audience`, `«${e.name}» با مخاطب تازه بازسازی شد`), why: T('The previous campaign had run out of audience', 'مخاطب کمپین قبلی تمام شده بود') };
    case 'night': return e.on
      ? { icon: 'moon', tone: '', text: T(`Night rule: all bids lowered by ${num(e.cut)}%`, `قانون شبانه: همهٔ قیمت‌ها ${num(e.cut)}${PCT} پایین آمد`), why: T('Few people sign up during these hours', 'در این ساعت‌ها عضویت کم است') }
      : { icon: 'timer', tone: '', text: T('Bids are back to daytime levels', 'قیمت‌ها به حالت روز برگشت'), why: T('The night period is over', 'پایان بازهٔ شبانه') };
    case 'hand': return { icon: 'sliders-horizontal', tone: '', text: T(`Bid for “${e.name}” set to ${euro(e.next)} by hand`, `قیمت «${e.name}» دستی روی ${euro(e.next)} رفت`), why: T('Your decision. Autopilot is now off for this campaign.', 'تصمیم شما؛ حالت خودکار این کمپین خاموش شد') };
    case 'attack': return { icon: 'shield-check', tone: 'good', text: T(`Blocked a bot attack on “${e.name}”`, `حملهٔ بات به «${e.name}» بسته شد`), why: T(`${num(e.blocked)} of ${num(e.total)} invalid clicks`, `${num(e.blocked)} کلیک نامعتبر از ${num(e.total)} تا`) };
    case 'war': return { icon: 'gauge', tone: 'good', text: T(`Kept “${e.name}” out of a bidding war`, `«${e.name}» وارد جنگ قیمت نشد`), why: T(`Held at the ${bidText(e.max)} ceiling`, `سقف ${num(e.max, 2)} یورو نگه داشت`) };
    case 'conflict': return { icon: 'triangle-alert', tone: 'warn', text: T(`Two people edited “${e.name}” at once; the bid is now ${euro(e.next)}`, `دو نفر هم‌زمان «${e.name}» را عوض کردند؛ قیمت حالا ${euro(e.next)} است`), why: T('The older version was refused with 409', 'نسخهٔ قدیمی با ۴۰۹ رد شد') };
    case 'outage': return { icon: 'refresh-cw', tone: 'good', text: T(`${num(e.count)} changes waited out a platform outage`, `${num(e.count)} تغییر تا پایان قطعی سرویس در صف ماند`), why: T('Sent once each after 503 ended', 'پس از پایان ۵۰۳ هر کدام یک بار فرستاده شد') };
    default: return { icon: e.icon || 'shield-check', tone: e.tone || '', text: e.text, why: e.why };
  }
}
const feedItems = [];          // newest first; kept so that the list can be told again in the other language
function addFeed(e, live) {
  feedItems.unshift(e);
  feedItems.length = Math.min(feedItems.length, 40);
  const d = describe(e);
  const li = document.createElement('li');
  if (live) li.className = 'new';
  li.innerHTML = `<span class="${d.tone}">${icon(d.icon)}</span><span>${d.text}<small>${d.why || ''}</small></span><time>${fmtTime(e.at || timeOf(e.step))}</time>`;
  $('#feed').prepend(li);
  while ($('#feed').children.length > 40) $('#feed').lastChild.remove();
}

/* ---------- dashboard ---------- */
const METRICS = {
  views: { title: T('Ad views', 'نمایش تبلیغ'), color: css('--cyan'), get: r => r.views, format: v => num(v), tick: v => (v >= 1e4 ? T(`${num(v / 1000)}K`, `${num(v / 1000)} هزار`) : num(v)) },
  clicks: { title: T('Clicks', 'کلیک'), color: css('--violet'), get: r => r.clicks, format: v => num(v), tick: v => num(v) },
  joins: { title: T('Sign-ups', 'عضویت'), color: css('--green'), get: r => r.joins, format: v => num(v), tick: v => num(v) },
  cpa: { title: T('Cost per sign-up', 'هزینهٔ هر عضو'), color: css('--amber'), get: r => (r.joins ? r.spend / r.joins : 0), format: v => `${amount(v, 100)}${UNIT}`, tick: v => T(usd(v), `${num(v / 1000)} هزار`) }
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
  /* whole dollars, so that spent and left add up to the budget shown */
  const whole$ = n => T(Math.round(n / TOMAN_PER_USD) * TOMAN_PER_USD, n);
  const left = Math.max(0, whole$(budget) - whole$(total.spend));
  const cpa = total.spend / total.joins;
  const gap = (1 - cpa / Engine.TARGET_CPA) * 100;
  $('#kBudget').textContent = amount(budget, 1e5);
  $('#kMeter i').style.width = `${used}%`;
  $('#kBudgetNote').innerHTML = `<b class="good">${num(used)}${PCT}</b>${T(` used, ${million(left)} left`, ` مصرف بهینه، ${million(left)} مانده`)}`;
  $('#kCpa').textContent = amount(cpa, 100);
  $('#kCpaNote').innerHTML = `<b class="${gap >= 0 ? 'good' : 'bad'}">${num(Math.abs(gap))}${PCT} ${gap >= 0 ? T('cheaper', 'ارزان‌تر') : T('more expensive', 'گران‌تر')}</b> ${T(`than the ${usd(Engine.TARGET_CPA)} target`, `از هدف ${amount(Engine.TARGET_CPA)} تومانی`)}`;
  $('#kSaved').textContent = amount(total.saved, 1e5);
  $('#kSavedNote').innerHTML = `<b class="good">${num(total.saved / (total.saved + total.bots) * 100)}${PCT}</b>${T(` of bot spend was blocked before payment`, ` از هزینهٔ بات پیش از پرداخت بسته شد`)}`;
  $('#kCtr').textContent = num(total.clicks / total.views * 100, 2);
  $('#kCtrNote').innerHTML = T(`<b>${num(total.joins / total.clicks * 100, 1)}</b> sign-ups per 100 clicks`, `از هر ۱۰۰ کلیک <b>${num(total.joins / total.clicks * 100, 1)}</b> عضویت`);
  const data = buckets(state.totals, view.range);
  spark('#sCpa', data.map(METRICS.cpa.get), css('--amber'));
  spark('#sSaved', data.map(b => b.saved), css('--green'));
  spark('#sCtr', data.map(b => b.clicks / b.views), css('--violet'));

  const from = timeOf(rows[0].step), to = timeOf(rows[rows.length - 1].step + 1);
  $('#rangeLabel').textContent = T(`${fmtDate(from)}, ${fmtTime(from)} to ${fmtDate(to)}, ${fmtTime(to)}`, `از ${fmtDate(from)} ساعت ${fmtTime(from)} تا ${fmtDate(to)} ساعت ${fmtTime(to)}`);
  const m = METRICS[view.metric];
  const each = { 1: T('one point per hour', 'هر نقطه یک ساعت'), 3: T('one point every 3 hours', 'هر نقطه ۳ ساعت'), 7: T('one point every 6 hours', 'هر نقطه ۶ ساعت') }[view.range];
  $('#chartTitle').textContent = T(`${m.title} over time`, `روند ${m.title}`);
  const whole = view.metric === 'cpa' ? T(`Average ${m.format(cpa)}`, `میانگین ${m.format(cpa)}`) : T(`Total ${m.format(total[view.metric])}`, `جمع ${m.format(total[view.metric])}`);
  $('#chartSub').textContent = T(`${whole}, ${each}`, `${whole}، ${each}`);
  mainChart.data.labels = data.map(b => bucketLabel(b.at, view.range));
  const set = mainChart.data.datasets[0];
  set.data = data.map(m.get);
  set.borderColor = m.color;
  set.backgroundColor = `${m.color}1a`;
  set.pointHoverBackgroundColor = m.color;
  mainChart.options.plugins.refLine = view.metric === 'cpa' ? { value: Engine.TARGET_CPA, label: T(`Target ${amount(Engine.TARGET_CPA)}`, `هدف ${amount(Engine.TARGET_CPA)}${UNIT}`) } : {};
  mainChart.update();
  if (view.table) {
    $('#mainTable').innerHTML = `<table class="data"><thead><tr>${T(`<th>Time</th><th>Views</th><th>Clicks</th><th>Sign-ups</th><th>CPA (USD)</th>`, `<th>زمان</th><th>نمایش</th><th>کلیک</th><th>عضویت</th><th>CPA (تومان)</th>`)}</tr></thead><tbody>${data.map(b =>
      `<tr><td>${bucketLabel(b.at, view.range)}</td><td>${num(b.views)}</td><td>${num(b.clicks)}</td><td>${num(b.joins)}</td><td>${amount(METRICS.cpa.get(b), 100)}</td></tr>`).join('')}</tbody></table>`;
  }
  renderVersus(total);
  renderHeat();
}

function renderVersus(mine) {
  const other = Engine.sum(slice(manual.totals, view.range));
  const rows = [
    [T('Cost per sign-up', 'هزینهٔ هر عضو'), mine.spend / mine.joins, other.spend / other.joins, v => `${amount(v, 100)}${UNIT}`],
    [T('New sign-ups', 'عضو جدید'), mine.joins, other.joins, v => T(`${num(v)}`, `${num(v)} نفر`)],
    [T('Total spend', 'کل هزینه'), mine.spend, other.spend, v => `${million(v)}${UNIT}`],
    [T('Spent on bots', 'خرج روی بات'), mine.bots, other.bots, v => `${million(v)}${UNIT}`]
  ];
  $('#versus').innerHTML = `<div class="legend"><span><i style="--c:var(--cyan)"></i>${T(`With AdMetrics`, `با AdMetrics`)}</span><span><i style="--c:#5b6b76"></i>${T(`Fixed manual bids`, `قیمت ثابت دستی`)}</span></div>
    <dl class="vs">${rows.map(([label, a, b, f]) => {
      const top = Math.max(a, b);
      return `<div class="vs-row"><dt>${label}</dt><dd class="vs-bars" style="margin:0"><div><i style="--c:var(--cyan);width:${a / top * 62}%"></i><span><b>${f(a)}</b></span></div><div><i style="--c:#5b6b76;width:${b / top * 62}%"></i><span class="muted">${f(b)}</span></div></dd></div>`;
    }).join('')}</dl>
    <p class="takeaway">${versusLine(mine, other)}</p>`;
}
function versusLine(mine, other) {
  const cost = (1 - mine.spend / other.spend) * 100, joins = (mine.joins / other.joins - 1) * 100;
  return T(`The bot spent ${num(Math.abs(cost))}% ${cost >= 0 ? 'less' : 'more'} and brought in ${num(Math.abs(joins))}% ${joins >= 0 ? 'more' : 'fewer'} sign-ups.`, `ربات ${num(Math.abs(cost))}${PCT} ${cost >= 0 ? 'کمتر' : 'بیشتر'} خرج کرده و ${num(Math.abs(joins))}${PCT} عضو ${joins >= 0 ? 'بیشتر' : 'کمتر'} آورده است.`);
}

const HEAT = ['#0f3944', '#11505f', '#12677b', '#127e97', '#12a5c4', '#45c4de', '#7fe3f5'];
function renderHeat() {
  const cells = new Map();
  for (const row of state.totals) {
    const at = timeOf(row.step);
    const day = Math.floor((at + HOME_OFFSET) / 86400000);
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
  let html = '<span></span>' + Array.from({ length: 12 }, (_, i) => `<span>${T(`${i * 2 % 12 || 12}${i < 6 ? 'a' : 'p'}`, num(i * 2))}</span>`).join('');
  for (const day of days) {
    html += `<span class="day">${fmtWeekday(day * 86400000 + 12 * 3600000 - HOME_OFFSET)}</span>`;
    for (let slot = 0; slot < 12; slot++) {
      const cell = cells.get(`${day}|${slot}`);
      if (!cell) { html += '<span></span>'; continue; }
      const value = rate(cell);
      const color = HEAT[Math.min(6, Math.floor((value - min) / (max - min || 1) * 7))];
      const tip = T(`${fmtWeekday(cell.at)}, ${hourText(slot * 2)} to ${hourText(slot * 2 + 2)}: ${num(value, 1)} sign-ups`, `${fmtWeekday(cell.at)} ساعت ${num(slot * 2)} تا ${num(slot * 2 + 2)}: ${num(value, 1)} عضویت`);
      html += `<button type="button" style="--c:${color}" data-tip="${tip}" aria-label="${tip}" tabindex="${slot === 0 ? 0 : -1}"></button>`;
    }
  }
  const box = $('#heat');
  if (box.contains(document.activeElement)) return;
  box.innerHTML = `<div class="heat">${html}</div><div class="heat-key"><span>${num(min, 1)}</span><i></i><span>${T(`${num(max, 1)} sign-ups per 1,000 views`, `${num(max, 1)} عضویت از ۱۰۰۰ نمایش`)}</span></div>
    <p class="takeaway">${T(`From midnight to 7 AM, sign-ups drop by about half. That is what the night rule is for.`, `از نیمه‌شب تا ۷ صبح عضویت تقریباً نصف می‌شود؛ قانون شبانه برای همین است.`)}</p>`;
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
  active: ['circle-check', 'good', T('Active', 'فعال')],
  optimizing: ['refresh-cw', 'warn', T('Auto-optimizing', 'در حال بهینه‌سازی خودکار')],
  paused: ['octagon-x', 'bad', T('Paused: low return', 'متوقف به دلیل بازدهی پایین')],
  frozen: ['snowflake', 'bad', T('Frozen: bot attack', 'توقف موقت، حملهٔ بات')]
};
function statusHtml(c) {
  let [ic, tone, label] = STATUS[c.status];
  if (c.status === 'paused' && c.note && c.note !== T('Low return', 'بازدهی پایین')) label = T(`Paused: ${c.note}`, `متوقف، ${c.note}`);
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
    <td>${c.channel} <span class="muted">(${Engine.CATEGORIES[c.cat]})</span><small>${T(`${platformOf(c)} · ${c.handle.split('/')[1]}`, c.handle)}</small></td>
    <td>${statusHtml(c)}</td>
    <td class="n" data-l="CPM">${euro(s.cpm)}<small>${amount(s.cpm * state.fx, 1000)}${UNIT}</small></td>
    <td class="n" data-l="CPA"><span class="${s.cpa <= Engine.TARGET_CPA ? '' : 'bad'}">${amount(s.cpa, 100)}</span><small>${UNIT}</small></td>
    <td class="n" data-l="ROAS"><span class="ltr">${num(s.roas, 1)}×</span></td>
    <td><button type="button" class="switch" role="switch" aria-checked="${c.auto}" aria-label="${T(`Autopilot for ${c.name}`, `حالت خودکار ${c.name}`)}"></button></td></tr>`).join('');
  if (focus) { const el = $(`tr[data-id="${focus[0]}"] .${focus[1]}`, body); if (el) el.focus(); }
  $('#ticker').innerHTML = [0, 1].map(() => state.campaigns.map(c => {
    const s = stats(c), good = s.cpa <= Engine.TARGET_CPA;
    return `<span><b>${c.channel}</b> CPM ${euro(c.target)} <span class="${good ? 'up' : 'down'}" style="padding:0;border:0">${good ? '▲' : '▼'} CPA ${amount(s.cpa, 100)}</span></span>`;
  }).join('')).join('');
}

let bidChart;
const BID_POINTS = Array.from({ length: 28 }, (_, i) => +(.3 + i * .1).toFixed(2));
function renderBidder() {
  const c = selected();
  if (bidChart) bidChart.destroy();
  $('#bidder').innerHTML = `<h2 id="bidName">${c.name}</h2><p class="muted">${T(`${platformOf(c)} · ${c.channel}`, `${c.channel}، دستهٔ ${Engine.CATEGORIES[c.cat]}`)}</p><div id="bidState">${statusHtml(c)}</div>
    <div class="bid-now"><span>${T(`Price per 1,000 views`, `قیمت هر ۱۰۰۰ نمایش`)}</span><b id="bidOut"></b></div>
    <input type="range" id="bidRange" min="0.3" max="3" step="0.01" value="${c.target}" aria-label="${T(`Price per thousand views in dollars`, `قیمت هر هزار نمایش به یورو`)}">
    <dl class="outlook"><div>${T(`<dt>Daily views</dt>`, `<dt>بازدید روزانه</dt>`)}<dd id="oViews"></dd></div><div><dt>${T(`Chance of winning the auction`, `شانس برد در مزایده`)}</dt><dd id="oWin"></dd></div><div><dt>${T(`New sign-ups per day`, `عضو جدید در روز`)}</dt><dd id="oJoins"></dd></div><div>${T(`<dt>Cost per sign-up</dt>`, `<dt>هزینهٔ هر عضو</dt>`)}<dd id="oCpa"></dd></div></dl>
    <p class="muted" style="margin-top:12px">${T(`Daily views at each bid`, `بازدید روزانه در هر قیمت`)}</p><div class="canvas" style="margin-top:4px"><canvas id="bidChart" role="img" aria-label="${T(`Forecast daily views at each bid`, `بازدید روزانهٔ پیش‌بینی‌شده در هر قیمت`)}"></canvas></div>
    <p class="hint" id="bidHint"></p><div class="bid-act"><button class="btn primary" type="button" id="bidApply">${T(`Set this bid`, `ثبت این قیمت`)}</button><button class="btn" type="button" id="bidBest">${T(`Find the best bid`, `بهترین قیمت را پیدا کن`)}</button><button class="btn" type="button" id="bidResume" ${c.status === 'paused' ? '' : 'hidden'}>${T(`Restart`, `راه‌اندازی دوباره`)}</button></div>`;
  const curve = BID_POINTS.map(b => ({ x: b, y: Engine.forecast(state, c, b, rules).views }));
  bidChart = new Chart($('#bidChart'), {
    type: 'line',
    data: { datasets: [lineSet(T('Daily views', 'بازدید روزانه'), curve, css('--cyan'), { fill: true, backgroundColor: `${css('--cyan')}1a` }), { data: [], pointRadius: 6, pointHoverRadius: 7, pointBackgroundColor: () => css('--ink'), borderColor: css('--cyan'), pointBorderWidth: 3, showLine: false }] },
    options: { interaction: hover, animation: false, scales: axes(v => num(v), { type: 'linear', min: .3, max: 3, ticks: { callback: v => T(`${bidText(v, 1)}`, `${num(v, 1)} €`), maxTicksLimit: 6 } }, { beginAtZero: true, ticks: { maxTicksLimit: 4, callback: v => num(v) } }),
      plugins: { tooltip: { filter: i => i.datasetIndex === 0, callbacks: { title: i => (i[0] ? T(`${bidText(i[0].parsed.x, 2)}`, `${num(i[0].parsed.x, 2)} یورو`) : ''), label: i => T(` ${num(i.parsed.y)} views`, ` ${num(i.parsed.y)} بازدید`) } } } }
  });
  const range = $('#bidRange');
  const preview = () => {
    const bid = Number(range.value), f = Engine.forecast(state, c, bid, rules);
    range.style.setProperty('--p', `${(bid - .3) / 2.7 * 100}%`);
    $('#bidOut').innerHTML = euro(bid);
    range.setAttribute('aria-valuetext', T(`${bidText(bid, 2)}`, `${num(bid, 2)} یورو`));
    $('#oViews').textContent = num(f.views);
    $('#oWin').textContent = `${num(f.win * 100)}${PCT}`;
    $('#oJoins').textContent = num(f.joins, f.joins < 10 ? 1 : 0);
    $('#oCpa').innerHTML = `<span class="${f.cpa > Engine.TARGET_CPA ? 'bad' : 'good'}">${amount(f.cpa, 100)}</span> <small>${UNIT}</small>`;
    bidChart.data.datasets[1].data = [{ x: bid, y: f.views }];
    bidChart.update('none');
    const capped = f.spend > c.budget * .985;
    $('#bidHint').textContent = rules.ceiling.on && bid > rules.ceiling.max ? T(`The ceiling is ${bidText(rules.ceiling.max, 2)}. The bot never bids above it.`, `سقف مجاز ${num(rules.ceiling.max, 2)} یورو است؛ ربات بالاتر از آن پیشنهاد نمی‌دهد.`)
      : capped ? T('The daily budget runs out before the day ends, so a higher bid only makes views more expensive.', 'بودجهٔ روزانه زودتر از پایان روز تمام می‌شود؛ قیمت بالاتر فقط بازدید را گران‌تر می‌کند.')
        : f.cpa > Engine.TARGET_CPA ? T('At this bid, each sign-up costs more than the target.', 'با این قیمت، هر عضو از هدف گران‌تر تمام می‌شود.') : T(`Forecast spend for the day: ${million(f.spend)} of ${million(c.budget)}.`, `هزینهٔ پیش‌بینی‌شدهٔ روز: ${million(f.spend)}${UNIT} از ${million(c.budget)}.`);
    $('#bidApply').disabled = false;
  };
  range.addEventListener('input', preview);
  $('#bidApply').addEventListener('click', () => {
    const bid = Number(range.value), old = c.target;
    c.target = bid;
    c.auto = false;
    api('POST', `/campaigns/${c.id}/set-cpm`, { cpm: bidJson(bid), was: bidJson(old), currency: BID_CURRENCY, by: 'user' });
    addFeed({ type: 'hand', at: now(), campaign: c.id, name: c.name, next: bid }, true);
    toast(T(`Bid saved. ${c.name} is now managed by hand.`, `قیمت ثبت شد. ${c.name} حالا دستی است.`));
    renderCampaigns();
  });
  $('#bidBest').addEventListener('click', () => {
    const options = Array.from({ length: 271 }, (_, i) => .3 + i / 100).filter(b => !rules.ceiling.on || b <= rules.ceiling.max).map(b => ({ b, f: Engine.forecast(state, c, b, rules) }));
    const ok = options.filter(o => o.f.cpa <= Engine.TARGET_CPA * .9);
    const best = (ok.length ? ok : options).reduce((a, o) => (ok.length ? o.f.joins > a.f.joins * 1.002 : o.f.cpa < a.f.cpa) ? o : a);
    range.value = best.b;
    preview();
    $('#bidHint').textContent = ok.length ? T('The most sign-ups at a cost at least 10% below the target. Select “Set this bid” to apply it.', 'بیشترین عضو، با هزینه‌ای حداقل ۱۰٪ پایین‌تر از هدف. برای اعمال، قیمت را ثبت کنید.') : T('This ad set misses the target at every bid. This is the cheapest option.', 'این کانال در هیچ قیمتی به هدف نمی‌رسد؛ این ارزان‌ترین حالت است.');
  });
  $('#bidResume').addEventListener('click', () => {
    Object.assign(c, { status: 'active', note: '', window: { views: 0, joins: 0 }, changedAt: -99 });
    toast(T(`${c.name} is running again. If it still performs poorly, the bot will pause it.`, `${c.name} دوباره روشن شد. اگر باز هم کم‌بازده باشد، ربات قطعش می‌کند.`));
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
    toast(c.auto ? T(`${c.name}: the bot now adjusts the bid.`, `${c.name}: ربات قیمت را تنظیم می‌کند.`) : T(`${c.name}: the bid stays fixed until you change it.`, `${c.name}: قیمت ثابت می‌ماند تا خودتان عوضش کنید.`));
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
  { id: 'night', icon: 'moon', title: T('Night rule', 'قانون شبانه'), say: T(`From ${field('night', 'from', 'Start hour', 1)} to ${field('night', 'to', 'End hour', 1)}, lower every bid by ${field('night', 'cut', 'Percent decrease', 1)}% so the budget is not burned in weak hours.`, `از ساعت ${field('night', 'from', T('Start hour', 'ساعت شروع'), 1)} تا ${field('night', 'to', T('End hour', 'ساعت پایان'), 1)} قیمت مزایده ${field('night', 'cut', T('Percent decrease', 'درصد کاهش'), 1)}${PCT} کم شود تا بودجه در ساعت‌های کم‌بازده نسوزد.`) },
  { id: 'burnout', icon: 'flame', title: T('Pause burned-out ad sets', 'قطع خودکار کانال‌های سوخته'), say: T(`If an ad set brings fewer than ${field('burnout', 'joins', 'Number of joins', 1)} sign-ups after ${field('burnout', 'views', 'Number of views')} views, pause ads there right away.`, `اگر کانالی بعد از ${field('burnout', 'views', T('Number of views', 'تعداد نمایش'))} نمایش کمتر از ${field('burnout', 'joins', T('Number of sign-ups', 'تعداد عضویت'), 1)} عضویت داد، تبلیغ در آن کانال فوراً متوقف شود.`) },
  { id: 'scale', icon: 'rocket', title: T('Boost winning campaigns', 'افزایش بودجهٔ کمپین برنده'), say: T(`If the CPA is below $${field('scale', 'cpa', 'Maximum cost per member')}, raise the daily budget by ${field('scale', 'boost', 'Percent increase', 1)}%.`, `اگر CPA کمتر از ${field('scale', 'cpa', T('Maximum cost per sign-up', 'سقف هزینهٔ هر عضو'))}${UNIT} بود، بودجهٔ روزانه ${field('scale', 'boost', T('Percent increase', 'درصد افزایش'), 1)}${PCT} شارژ شود.`) },
  { id: 'shield', icon: 'shield-check', title: T('Bot shield', 'سپر ضد بات'), say: T('Block suspicious views and clicks before payment, and freeze a campaign under attack for a few minutes.', 'نمایش و کلیک مشکوک پیش از پرداخت بسته شود و کمپین زیر حمله چند دقیقه یخ بزند.') },
  { id: 'ceiling', icon: 'gauge', title: T('Bid ceiling', 'سقف مجاز قیمت'), say: T(`Never bid above $${field('ceiling', 'max', 'Maximum bid in dollars', 1)}, even if a competitor goes higher.`, `ربات هیچ‌وقت بالاتر از ${field('ceiling', 'max', T('Maximum bid in euros', 'سقف قیمت به یورو'), 1)} یورو پیشنهاد ندهد، حتی اگر رقیب بالا برود.`) },
  { id: 'rebuild', icon: 'copy-plus', title: T('Rebuild exhausted campaigns', 'بازسازی کمپین تمام‌شده'), say: T('When a campaign runs out of audience, create a new copy with a new audience.', 'وقتی مخاطب یک کمپین تمام شد، نسخهٔ تازه با کانال‌های هدف جدید ساخته شود.') }
];
const METRIC_NAMES = { cpa: 'CPA', joinRate: T('Sign-up rate', 'نرخ عضویت'), ctr: 'CTR', cpm: 'CPM', roas: 'ROAS' };
const UNITS = { cpa: T('USD', 'تومان'), joinRate: T('percent', 'درصد'), ctr: T('percent', 'درصد'), cpm: T('USD', 'تومان'), roas: T('times', 'برابر') };
/* Amounts in the rules are typed in the currency of the page and kept in tomans. */
const IN_MONEY = { cpa: TOMAN_PER_USD, cpm: TOMAN_PER_USD, max: 1 / USD_PER_BID };
const typedMoney = (key, n) => (IN_MONEY[key] && !isFa ? n * IN_MONEY[key] : n);
const shownMoney = (key, n) => (IN_MONEY[key] && !isFa ? n / IN_MONEY[key] : n);
const ruleValue = r => (isFa ? `${num(r.value, decimals(r.value))} ${UNITS[r.metric]}` : IN_MONEY[r.metric] ? usd(r.value) : `${num(r.value, decimals(r.value))}${r.metric === 'roas' ? '×' : '%'}`);
const DEFAULTS = isFa ? { cpa: '۸۰٬۰۰۰', joinRate: '۰٫۵', ctr: '۴', cpm: '۵۰۰٬۰۰۰', roas: '۲' } : { cpa: '1.50', joinRate: '0.5', ctr: '4', cpm: '10.00', roas: '2' };
const ACTIONS = {
  lower: a => T(`lower the CPM by ${num(a)}%`, `CPM ${num(a)}٪ کم شود`), raise: a => T(`raise the CPM by ${num(a)}%`, `CPM ${num(a)}٪ زیاد شود`),
  budget: a => T(`raise the daily budget by ${num(a)}%`, `بودجهٔ روزانه ${num(a)}٪ زیاد شود`), pause: () => T('pause the campaign', 'کمپین متوقف شود')
};
const LIMITS = { from: [0, 24], to: [0, 24], cut: [0, 90], views: [200, 20000], joins: [1, 50], cpa: [10000, 500000], boost: [5, 200], max: [.5, 3] };
const decimals = n => (Number.isInteger(n) ? 0 : 2);

function renderRules() {
  $('#ruleList').innerHTML = RULE_CARDS.map(r => `<li class="rule" data-id="${r.id}">${icon(r.icon)}<h3>${r.title}</h3><button type="button" class="switch" role="switch" aria-label="${r.title}"></button><p class="say">${r.say}</p><p class="effect"></p></li>`).join('')
    + rules.custom.map(r => `<li class="rule" data-id="${r.id}">${icon('sliders-horizontal')}<h3>${T(`Your rule`, `قانون شما`)}</h3><button type="button" class="switch" role="switch" aria-label="${T(`Your rule`, `قانون شما`)}"></button><p class="say">${T(`If the ${METRIC_NAMES[r.metric].replace(/^S/, 's')} is ${r.op === 'gt' ? 'above' : 'below'} ${ruleValue(r)} after ${num(r.views)} views, ${ACTIONS[r.action](r.amount)}.`, `اگر ${METRIC_NAMES[r.metric]} ${r.op === 'gt' ? 'بیشتر' : 'کمتر'} از ${ruleValue(r)} شد، بعد از ${num(r.views)} نمایش ${ACTIONS[r.action](r.amount)}.`)} <button type="button" class="del">${T('Remove', 'حذف')}</button></p><p class="effect"></p></li>`).join('');
  $$('#ruleList input').forEach(input => { input.value = ruleText(input); });
  evaluateRules();
}
const ruleOf = id => rules[id] && !Array.isArray(rules[id]) ? rules[id] : rules.custom.find(r => r.id === id);
const ruleText = input => {
  const n = rules[input.dataset.rule][input.dataset.key];
  const key = input.dataset.key;
  if (key === 'from' || key === 'to') return isFa ? (key === 'from' && n === 0 ? '۲۴:۰۰' : `${num(n)}:۰۰`) : hourText(n);
  return IN_MONEY[key] && !isFa ? num(shownMoney(key, n), 2) : num(n, decimals(n));
};

const backChart = new Chart($('#backChart'), {
  type: 'line',
  data: { labels: [], datasets: [lineSet(T('Current rules', 'قوانین فعلی'), [], css('--cyan')), lineSet(T('Manual management', 'مدیریت دستی'), [], '#8494a0')] },
  options: { interaction: hover, scales: axes(v => T(usd(v), `${num(v / 1000)} هزار`), {}, { beginAtZero: true }),
    plugins: { legend: { display: true, rtl: isFa, textDirection: T('ltr', 'rtl'), position: 'top', align: 'start', labels: { boxWidth: 16, boxHeight: 2 } }, tooltip: { callbacks: { label: c => ` ${amount(c.parsed.y, 100)}${UNIT}  ${c.dataset.label}` } } } }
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
    if (bots > 1e6) parts.push(T(`${million(bots)} less spent on bots`, `${million(bots)}${UNIT} کمتر برای بات`));
    if (Math.abs(joins) >= 3) parts.push(T(`${num(Math.abs(joins))} ${joins > 0 ? 'more' : 'fewer'} sign-ups`, `${num(Math.abs(joins))} عضو ${joins > 0 ? 'بیشتر' : 'کمتر'}`));
    if (Math.abs(cpa) >= T(.005 * TOMAN_PER_USD, 150)) parts.push(T(`each sign-up costs ${amount(Math.abs(cpa))} ${cpa < 0 ? 'less' : 'more'}`, `هر عضو ${amount(Math.abs(cpa), 100)}${UNIT} ${cpa < 0 ? T('cheaper', 'ارزان‌تر') : T('more expensive', 'گران‌تر')}`));
    $('.effect', li).textContent = parts.length ? `${rule.on ? T('Effect over 7 days', 'اثر در ۷ روز') : T('If turned on', 'اگر روشن شود')}: ${parts.join(T(', ', '، '))}` : li.dataset.id === 'ceiling' ? T('No effect in a calm week. In a bidding war, it protects the budget.', 'در هفتهٔ آرام اثری ندارد؛ در جنگ مزایده بودجه را نگه می‌دارد.') : T('No noticeable effect in these 7 days.', 'در این ۷ روز اثر محسوسی نداشته است.');
  });
  const mineDays = weekDays(week), handDays = weekDays(MANUAL_WEEK);
  backChart.data.labels = mineDays.map((_, d) => fmtWeekday(timeOf(d * 96 + 48)));
  backChart.data.datasets[0].data = mineDays.map(d => d.spend / d.joins);
  backChart.data.datasets[1].data = handDays.map(d => d.spend / d.joins);
  backChart.update();
  const row = (label, a, b, f, lowGood) => {
    const change = (a / b - 1) * 100, better = lowGood ? change < 0 : change > 0;
    return `<tr><td>${label}</td><td><b>${f(a)}</b></td><td>${f(b)}</td><td class="${Math.abs(change) < .5 ? '' : better ? 'good' : 'bad'}">${num(Math.abs(change))}${PCT} ${change < 0 ? T('lower', 'کمتر') : T('higher', 'بیشتر')}</td></tr>`;
  };
  $('#backTable').innerHTML = `<table class="data"><thead><tr><th></th>${T(`<th>Current rules</th><th>Manual</th><th>Difference</th>`, `<th>قوانین فعلی</th><th>دستی</th><th>تفاوت</th>`)}</tr></thead><tbody>
    ${row(T('Cost per sign-up', 'هزینهٔ هر عضو'), base.spend / base.joins, hand.spend / hand.joins, v => amount(v, 100), true)}${row(T('New sign-ups', 'عضو جدید'), base.joins, hand.joins, v => num(v))}${row(T('Total spend', 'کل هزینه'), base.spend, hand.spend, million, true)}${row(T('Spent on bots', 'خرج روی بات'), base.bots, hand.bots, million, true)}</tbody></table>
    <p class="muted" style="margin-top:10px">${T(`Manual management means fixed bids, no rules, and no bot shield.`, `مدیریت دستی یعنی قیمت ثابت، بدون قانون و بدون سپر ضد بات.`)}</p>`;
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
  let value = typedMoney(key, parseNumber(input.value.replace(/[:：].*/, '').replace(/[ap]\.?m\.?|\$/gi, '')));
  /* "7 PM" is 19 and "12 AM" is 0. */
  if (/^\s*\d{1,2}(:\d\d)?\s*[ap]/i.test(input.value)) value = value % 12 + (/p/i.test(input.value) ? 12 : 0);
  const [min, max] = LIMITS[key];
  if (Number.isNaN(value)) toast(T('Please enter a number.', 'فقط عدد وارد کنید.'));
  else {
    if (value < min || value > max) toast(IN_MONEY[key] && !isFa ? `Enter an amount from $${num(shownMoney(key, min), 2)} to $${num(shownMoney(key, max), 2)}.` : T(`Enter a number from ${num(min, decimals(min))} to ${num(max)}.`, `عدد باید بین ${num(min, decimals(min))} و ${num(max)} باشد.`));
    value = Math.min(max, Math.max(min, key === 'max' ? value : Math.round(value)));
    if (key === 'from' || key === 'to') value %= 24;
    rules[rule][key] = value;
    evaluateRules();
    renderBidder();
  }
  input.value = ruleText(input);
});
const builder = $('#builder');
builder.value.value = DEFAULTS.cpa;
builder.views.value = num(500);
builder.amount.value = num(10);
builder.metric.addEventListener('change', () => { $('#unit').textContent = UNITS[builder.metric.value]; builder.value.value = DEFAULTS[builder.metric.value]; });
builder.action.addEventListener('change', () => { $('#amountBox').hidden = builder.action.value === 'pause'; });
builder.addEventListener('submit', e => {
  e.preventDefault();
  const value = typedMoney(builder.metric.value, parseNumber(builder.value.value)), views = parseNumber(builder.views.value), amount = parseNumber(builder.amount.value);
  const say = text => { $('#builderMsg').textContent = text; };
  if (!(value > 0) || !(views >= 100)) return say(T('The value must be above zero, and the minimum views at least 100.', 'مقدار باید بیشتر از صفر و حداقل نمایش ۱۰۰ باشد.'));
  if (builder.action.value !== 'pause' && !(amount >= 1 && amount <= 100)) return say(T('Enter a percentage from 1 to 100.', 'درصد را بین ۱ تا ۱۰۰ بگذارید.'));
  if (rules.custom.length >= 5) return say(T('This demo allows up to 5 custom rules. Please remove one first.', 'در این نمونه حداکثر ۵ قانون می‌شود ساخت. یکی را حذف کنید.'));
  rules.custom.push({ id: `custom-${Date.now()}`, on: true, metric: builder.metric.value, op: builder.op.value, value, views, action: builder.action.value, amount: amount || 0 });
  logLine('event', 'EVENT', `rule_created: if ${builder.metric.value} ${builder.op.value} ${value} then ${builder.action.value}`);
  renderRules();
  say(T('Rule added and tested on the past week. The result is shown under the rule.', 'قانون اضافه و روی هفتهٔ گذشته آزمایش شد. نتیجه زیر همان قانون آمده است.'));
});

/* ---------- waste calculator ---------- */
if (!isFa) {
  Object.assign($('#cBudget'), { min: 500, max: 50000, step: 250, value: 6000 });
  Object.assign($('#cCpa'), { min: .5, max: 10, step: .05, value: 2.25 });
}
function renderCalc() {
  const budget = $('#cBudget').value * T(TOMAN_PER_USD, 1e6), cpa = $('#cCpa').value * T(TOMAN_PER_USD, 1000), bot = $('#cBot').value / 100, night = $('#cNight').value / 100;
  const botWaste = budget * bot, nightWaste = budget * (1 - bot) * night * .35, waste = botWaste + nightWaste;
  $('#cBudgetOut').textContent = `${million(budget)}${UNIT}`;
  $('#cCpaOut').textContent = `${amount(cpa)}${UNIT}`;
  $('#cBotOut').textContent = `${num(bot * 100)}${PCT}`;
  $('#cNightOut').textContent = `${num(night * 100)}${PCT}`;
  $('#cWaste').textContent = amount(waste, 1e5);
  $('#cJoins').innerHTML = T(`The same money could have brought in about <b>${num(waste / cpa)}</b> more sign-ups.`, `با همین پول می‌شد حدود <b>${num(waste / cpa)}</b> عضو دیگر گرفت.`);
  $('#cParts').innerHTML = `<dt>${T(`Invalid views and clicks: the full bot share`, `نمایش و کلیک نامعتبر: کل سهم بات`)}</dt><dd>${million(botWaste)}</dd><dt>${T(`Night spend: 35% of what is left for those hours`, `خرج شبانه: ۳۵٪ از باقی‌ماندهٔ همان ساعت‌ها`)}</dt><dd>${million(nightWaste)}</dd>`;
  $$('.calc input').forEach(i => i.style.setProperty('--p', `${(i.value - i.min) / (i.max - i.min) * 100}%`));
}
$('.calc').addEventListener('input', renderCalc);

/* ---------- live clock ---------- */
function renderClock() {
  const inQuarter = clock.minute % 15;
  $('#simTime').textContent = fmtTime(now());
  $('#simDate').textContent = fmtDay(now());
  $('#nextRun').textContent = T(`${num(15 - inQuarter)} min`, `${num(15 - inQuarter)} دقیقه`);
  $('#nextBar').style.width = `${inQuarter / 15 * 100}%`;
  $('#fxRate').textContent = rateText(state.fx);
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
  $('#playBtn').setAttribute('aria-label', clock.playing ? T('Pause the clock', 'توقف ساعت') : T('Resume the clock', 'ادامهٔ ساعت'));
});
$('#speedBtn').addEventListener('click', () => {
  clock.speed = clock.speed === 1 ? 5 : 1;
  $('#speedBtn').setAttribute('aria-pressed', String(clock.speed === 5));
});
$('#nightBtn').addEventListener('click', () => {
  const minuteOfDay = (Engine.START_HOUR * 60 + clock.minute) % 1440;
  tick(1440 - minuteOfDay + 15);
  toast(rules.night.on ? T(`It is past midnight. The night rule lowered bids by ${num(rules.night.cut)}%.`, `نیمه‌شب شد. قانون شبانه قیمت‌ها را ${num(rules.night.cut)}${PCT} پایین آورد.`) : T('It is past midnight, but the night rule is off.', 'نیمه‌شب شد، ولی قانون شبانه خاموش است.'));
});

/* ---------- navigation highlight ---------- */
const navLinks = $$('.nav a');
const spy = new IntersectionObserver(entries => entries.forEach(e => {
  if (e.isIntersecting) navLinks.forEach(a => a.classList.toggle('on', a.hash === `#${e.target.id}`));
}), { rootMargin: '-30% 0px -65%' });
$$('main > section').forEach(s => spy.observe(s));

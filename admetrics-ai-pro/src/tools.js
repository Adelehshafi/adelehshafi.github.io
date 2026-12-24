/* ---------- theme ---------- */
const lightNow = () => document.documentElement.dataset.theme === 'light';
function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem('admetrics-theme', theme); } catch { /* the choice lasts until the page closes */ }
  themeButton();
  chartColors();
  Object.values(Chart.instances).forEach(chart => chart.update('none'));
}
function themeButton() {
  $('#themeBtn').innerHTML = icon(lightNow() ? 'moon' : 'sun');
  $('#themeBtn').setAttribute('aria-label', lightNow() ? T('Dark theme', 'زمینهٔ تیره') : T('Light theme', 'زمینهٔ روشن'));
}
$('#themeBtn').addEventListener('click', () => setTheme(lightNow() ? 'dark' : 'light'));
themeButton();

/* ---------- language: the page is drawn again in the other language, and the running demo moves with it ---------- */
const SESSION = 'admetrics-session';
/* Reasons that the engine writes into its events */
const REASONS = [['Low return', 'بازدهی پایین'], ['New copy with a fresh audience', 'نسخهٔ تازه با مخاطب جدید'], ['Your rule', 'قانون شما'], ['CPA above target', 'CPA بالاتر از هدف'], ['Low CPA with room to grow', 'CPA پایین و جا برای رشد'], ['Winning campaign', 'کمپین برنده']];
const retell = text => { const pair = REASONS.find(p => p.includes(text)); return pair ? T(...pair) : text || ''; };
const specOf = id => Engine.CAMPAIGNS.find(c => String(id).startsWith(c.id));

function saveSession() {
  const open = $('#console').open ? 'console' : $('#report').open ? 'report' : '';
  const data = {
    rules, clock, view, feedItems, trace: trace.slice(0, 40), traceId, logs: logs.slice(-200), apiCalls, latency, logView,
    engines: [state, manual].map(({ step, fx, campaigns, totals }) => ({ step, fx, campaigns, totals })),
    calc: { budget: $('#cBudget').value * T(TOMAN_PER_USD, 1e6), cpa: $('#cCpa').value * T(TOMAN_PER_USD, 1000), bot: $('#cBot').value, night: $('#cNight').value },
    builder: { metric: builder.metric.value, op: builder.op.value, value: typedMoney(builder.metric.value, parseNumber(builder.value.value)), views: parseNumber(builder.views.value), action: builder.action.value, amount: parseNumber(builder.amount.value) },
    bid: $('#bidRange').value, open, tab: tabs.find(t => t.getAttribute('aria-selected') === 'true').id, scenario: $('#stage').innerHTML ? current : '', traceMode: $('#traceSeg [aria-pressed=true]').dataset.trace, scroll: scrollY
  };
  try {
    sessionStorage.setItem(SESSION, JSON.stringify(data, (key, value) => (typeof value === 'number' && !Number.isInteger(value) && key !== 'at' ? Number(value.toPrecision(8)) : value)));
  } catch { /* storage is blocked or full: the page opens fresh */ }
}
function switchLang(next) {
  if (next === T('en', 'fa')) return;
  saveSession();
  const url = new URL(location.href);
  try { localStorage.setItem('admetrics-lang', next); } catch { /* the address below still carries the choice */ }
  url.searchParams.set('lang', next);
  location.replace(url);
}
$('#langSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) switchLang(b.dataset.lang); });
$$('#langSeg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === T('en', 'fa'))));

let saved = null;
function restoreSession() {
  try { saved = JSON.parse(sessionStorage.getItem(SESSION)); sessionStorage.removeItem(SESSION); } catch { saved = null; }
  if (!saved) return false;
  for (const key of Object.keys(rules)) rules[key] = saved.rules[key];
  rules.custom.forEach((rule, i) => { rule.id = `custom-${Date.now()}${i}`; });
  [state, manual].forEach((engine, i) => {
    Object.assign(engine, saved.engines[i]);
    engine.campaigns.forEach(c => { const { name, channel, handle } = specOf(c.baseId); Object.assign(c, { name, channel, handle, note: retell(c.note) }); });
  });
  Object.assign(clock, saved.clock);
  Object.assign(view, saved.view);
  Object.assign(logView, saved.logView);
  trace = saved.trace; traceId = saved.traceId; apiCalls = saved.apiCalls;
  latency.push(...saved.latency);
  logs.push(...saved.logs);
  for (const e of saved.feedItems.reverse()) addFeed({ ...e, name: e.campaign ? specOf(e.campaign).name : '', reason: retell(e.reason), note: retell(e.note) });
  const put = (id, value) => { $(id).value = value; };
  put('#cBudget', saved.calc.budget / T(TOMAN_PER_USD, 1e6)); put('#cCpa', saved.calc.cpa / T(TOMAN_PER_USD, 1000)); put('#cBot', saved.calc.bot); put('#cNight', saved.calc.night);
  const b = saved.builder;
  builder.metric.value = b.metric; builder.op.value = b.op; builder.action.value = b.action;
  if (b.value) { const n = shownMoney(b.metric, b.value); builder.value.value = isFa ? num(n, decimals(n)) : String(Number(n.toFixed(2))); }
  if (b.views) builder.views.value = num(b.views);
  if (b.amount) builder.amount.value = num(b.amount);
  $('#unit').textContent = UNITS[b.metric];
  $('#amountBox').hidden = b.action === 'pause';
  const choose = (box, name, value) => { const button = $(`${box} [data-${name}="${value}"]`); if (button) press($(box), button); };
  choose('#rangeSeg', 'range', view.range); choose('#metricSeg', 'metric', view.metric); choose('#catSeg', 'cat', view.cat); choose('#logSeg', 'log', logView.kind);
  $('#tableBtn').setAttribute('aria-pressed', String(view.table)); $('#mainWrap').hidden = view.table; $('#mainTable').hidden = !view.table;
  if (view.sort) { const head = $(`[data-sort=${view.sort}]`); head.dataset.dir = view.dir; head.closest('th').setAttribute('aria-sort', view.dir === 'asc' ? 'ascending' : 'descending'); }
  $('#logSearch').value = logView.query;
  $('#speedBtn').setAttribute('aria-pressed', String(clock.speed === 5));
  clock.playing = !clock.playing;
  $('#playBtn').click();
  if (logView.paused) { logView.paused = false; $('#logPause').click(); }
  setTrace(saved.traceMode);
  return true;
}
function finishRestore() {
  if (!saved) return;
  $('#bidRange').value = saved.bid;
  $('#bidRange').dispatchEvent(new Event('input'));
  scrollTo({ top: saved.scroll, behavior: 'instant' });
  if (saved.open === 'report') openReport();
  if (saved.open === 'console') { openConsole(saved.tab === 'tab-sim' ? saved.scenario : ''); openTab(saved.tab); }
}

/* ---------- inspector, command palette, and tour ---------- */
const kit = createKit({
  name: 'AdMetrics AI Pro', storagePrefix: 'admetrics-', T, isFa: () => isFa, layer: 80,
  robotsNote: () => T('Search engines may list this page. That is on purpose, because it is a public portfolio demo.', 'نمایش در نتیجهٔ جست‌وجو عمدی است، چون این صفحه نمونه‌کار عمومی است.'),
  tour: () => [
    { target: '#bidder', title: T('Change a bid before you spend', 'قیمت را پیش از خرج کردن بسنجید'), text: T('Pick a campaign, drag the slider, and read the forecast. Set the bid and it appears in the bot’s decisions.', 'یک کمپین را انتخاب کنید، نوار را بکشید و پیش‌بینی را ببینید. با ثبت قیمت، همان تصمیم در فهرست ربات می‌آید.') },
    { target: '#langSeg', title: T('English in dollars, Persian in tomans', 'انگلیسی با دلار، فارسی با تومان'), text: T('EN and FA change the language, direction, calendar, and currency. Your rules, filters, and bids stay as they are.', 'دکمهٔ EN و FA زبان، جهت، تقویم و پول را عوض می‌کند. قوانین، فیلترها و قیمت‌های شما می‌مانند.') },
    { target: '[data-open=report]', title: T('Take the week with you', 'گزارش هفته را بردارید'), text: T('Open the weekly report to print it or save it as PDF or CSV.', 'گزارش هفتگی را باز کنید و چاپ بگیرید یا با PDF و CSV ذخیره کنید.') },
    { target: '.dock-main', title: T('Break it on purpose', 'عمداً خرابش کنید'), text: T('The Inspector shows each request, runs failures such as 403, 409, 422, 429, and 503, compares code, and checks this page live.', 'بازرس هر درخواست را نشان می‌دهد، خطاهایی مثل ۴۰۳، ۴۰۹، ۴۲۲، ۴۲۹ و ۵۰۳ را اجرا می‌کند، کدها را مقایسه و همین صفحه را زنده بررسی می‌کند.') }
  ],
  commands: () => {
    const go = T('Go to', 'رفتن به'), view$ = T('Display', 'نمایش'), fail = T('Run a failure', 'اجرای خطا'), tool = T('Tools', 'ابزارها');
    const jump = id => () => { $$('dialog[open]').forEach(d => d.close()); $(id).scrollIntoView({ block: 'start' }); };
    const inspect = tab => () => { if (!$('#console').open) { $$('dialog[open]').forEach(d => d.close()); openConsole(); } openTab(tab); };
    return [
      ...navLinks.map(a => ({ group: go, label: a.textContent, run: jump(a.hash) })),
      { group: go, label: T('Weekly report', 'گزارش هفتگی'), run: () => { $$('dialog[open]').forEach(d => d.close()); openReport(); } },
      { group: view$, label: T('Switch to Persian', 'رفتن به انگلیسی'), keywords: 'language english farsi fa en زبان', run: () => switchLang(T('fa', 'en')) },
      { group: view$, label: lightNow() ? T('Dark theme', 'زمینهٔ تیره') : T('Light theme', 'زمینهٔ روشن'), keywords: 'dark mode light', run: () => setTheme(lightNow() ? 'dark' : 'light') },
      ...Object.entries(SCENARIOS).map(([id, s]) => ({ group: fail, label: s.title, hint: (s.tag.match(/\d{3}/) || [''])[0], keywords: s.tag, run: () => { inspect('tab-sim')(); startScenario(id); } })),
      ...tabs.map(t => ({ group: T('Inspector', 'بازرس'), label: t.textContent, keywords: 'inspector', run: inspect(t.id) })),
      { group: tool, label: T('One-minute tour', 'تور یک‌دقیقه‌ای'), run: () => { $$('dialog[open]').forEach(d => d.close()); kit.startTour(); } },
      { group: tool, label: T('Dashboard tour in five steps', 'تور داشبورد در پنج قدم'), run: () => { $$('dialog[open]').forEach(d => d.close()); tourGo(0); } },
      { group: tool, label: T('Reset demo data', 'برگرداندن دادهٔ نمونه'), run: () => { try { sessionStorage.removeItem(SESSION); } catch { /* nothing to clear */ } location.reload(); } }
    ];
  }
});
$('#dockCommands').addEventListener('click', () => kit.openPalette());
traceView = kit.mountTrace($('#traceJson'), { list: () => trace, clear: () => { trace = []; }, file: 'admetrics-api-trace.json', baseUrl: 'https://api.example.com' });
function setTrace(mode) {
  press($('#traceSeg'), $(`#traceSeg [data-trace=${mode}]`));
  const json = mode === 'json';
  $('#traceJson').hidden = !json; $('#logBar').hidden = json; $('#log').hidden = json;
  if (!json) drawLog();
}
$('#traceSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setTrace(b.dataset.trace); });

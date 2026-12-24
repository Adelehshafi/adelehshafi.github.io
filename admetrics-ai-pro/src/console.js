/* ---------- live log ---------- */
const logs = [];
const logView = { kind: 'all', query: '', paused: false };
let apiCalls = 0;
const latency = [];
function logMatches(l) {
  return (logView.kind === 'all' || l.kind === logView.kind) && `${l.tag} ${l.text}`.toLowerCase().includes(logView.query);
}
function logRow(l) {
  const row = document.createElement('div');
  row.className = l.kind;
  for (const [tag, text, cls] of [['time', l.time], ['em', l.tag], ['span', l.text], ['span', l.ms ? `${l.ms}ms` : '', 'ms']]) {
    const el = document.createElement(tag);
    el.textContent = text;
    if (cls) el.className = cls;
    row.append(el);
  }
  return row;
}
let lastLogAt = 0;
const clockText = ms => new Date(ms + HOME_OFFSET).toISOString().slice(11, 19);
function logLine(kind, tag, text, ms = kind === 'api' ? Math.round(55 + Math.random() * 90) : 0, at) {
  const line = { kind, tag, text, ms, time: '' };
  lastLogAt = at || Math.max(lastLogAt + 300 + Math.random() * 1800, now());
  line.time = clockText(lastLogAt);
  logs.push(line);
  if (logs.length > 600) logs.shift();
  if (ms) { apiCalls += 1; latency.push(ms); if (latency.length > 200) latency.shift(); }
  if (!logView.paused && logMatches(line)) {
    const box = $('#log');
    const stick = box.scrollHeight - box.scrollTop - box.clientHeight < 60;
    box.append(logRow(line));
    while (box.children.length > 300) box.firstChild.remove();
    if (stick) box.scrollTop = box.scrollHeight;
  }
  const p95 = [...latency].sort((a, b) => a - b)[Math.floor(latency.length * .95)] || 0;
  $('#logStats').textContent = T(`${num(apiCalls)} requests, p95: ${num(p95)} ms`, `${num(apiCalls)} درخواست، p95: ${num(p95)} میلی‌ثانیه`);
  return line;
}
/* One simulated call. It is written to the engine log as a line and kept whole for the JSON view. */
const API = T('/api/v2/ads', '/api/v2/telegram-ads');
let trace = [], traceId = 0;
const newKey = () => (crypto.randomUUID ? crypto.randomUUID() : `demo-${Date.now()}-${Math.random().toString(16).slice(2)}`);
function api(method, path, body = {}, { status = 200, response, headers, ms, at, note = '', key } = {}) {
  const failed = status >= 400, info = Object.entries(body).map(([k, v]) => `${k}: ${v !== null && typeof v === 'object' ? JSON.stringify(v) : v}`).join(', ');
  const line = logLine(failed ? 'alert' : 'api', failed ? String(status) : method, `${failed ? `${method} ` : ''}${API}${path}${info ? ` (${info})` : ''}${note ? ` ${note}` : ''}`, ms || Math.round(55 + Math.random() * 90), at);
  const read = method === 'GET';
  trace.unshift({
    id: ++traceId, at: `${line.time} ${T('New York', 'Tehran')}`, method, path: API + path, status, ms: line.ms, note,
    requestHeaders: { Accept: 'application/json', ...(read ? {} : { 'Content-Type': 'application/json', 'Idempotency-Key': key || newKey() }), ...(headers?.request || {}) },
    requestBody: read ? null : body,
    responseHeaders: { 'Content-Type': 'application/json', ...(headers?.response || {}) },
    responseBody: response ?? (read ? { data: body } : { data: { accepted: true, ...body } })
  });
  if (trace.length > 80) trace.length = 80;
  if (traceView && !$('#pane-log').hidden) traceView.refresh();
  return line;
}
let traceView = null;
function drawLog() {
  $('#log').replaceChildren(...logs.filter(logMatches).slice(-300).map(logRow));
  if (!$('#log').children.length) $('#log').textContent = T('No matching lines', 'خطی پیدا نشد');
  $('#log').scrollTop = $('#log').scrollHeight;
}
const MONEY_CURRENCY = T('USD', 'IRT');
const moneyJson = n => T(Number((n / TOMAN_PER_USD).toFixed(2)), Math.round(n));
function logEvent(e, at) {
  if (e.type === 'bid') api('POST', `/campaigns/${e.campaign}/set-cpm`, { cpm: bidJson(e.next), was: bidJson(e.old), currency: BID_CURRENCY }, { at });
  if (e.type === 'budget') { logLine('event', 'EVENT', `rule_triggered: scale_winner ${e.campaign} (cpa: ${T(usd(e.cpa || 0), `${Math.round((e.cpa || 0) / 1000)}k T`)})`, 0, at); api('POST', `/campaigns/${e.campaign}/budget`, { daily: moneyJson(e.budget), currency: MONEY_CURRENCY }, { at }); }
  if (e.type === 'pause') logLine('alert', 'ALERT', `channel_paused: ${e.handle} (CPA reached ${T(usd(e.cpa), `${Math.round(e.cpa / 1000)}k T`)}${e.views ? `, ${e.joins.toFixed(1)} joins / ${Math.round(e.views)} views` : ''})`, 0, at);
  if (e.type === 'rebuild') { logLine('event', 'EVENT', `rule_triggered: audience_exhausted ${e.from}`, 0, at); api('POST', '/campaigns', { copy_of: e.from, new_id: e.campaign }, { status: 201, at }); }
  if (e.type === 'night') logLine('event', 'EVENT', `rule_triggered: night_mode_${e.on ? `applied (cpm: -${e.cut}%, latency: 89ms)` : 'released (latency: 76ms)'}`, 0, at);
}
afterStep.push(events => {
  logLine('event', 'CRON', `bid_engine run #${state.step} started (every 15m)`);
  events.forEach(e => logEvent(e));
  logLine('event', 'CRON', `bid_engine run #${state.step} done (campaigns: ${state.campaigns.filter(c => c.status !== 'paused').length}, changes: ${events.length})`);
});
setInterval(() => {
  if (!clock.playing || document.hidden) return;
  const live = state.campaigns.filter(c => c.status !== 'paused');
  const c = live[Math.floor(Math.random() * live.length)];
  if (c) api('GET', `/campaigns/${c.id}/stats`, { views: Math.round(c.history[c.history.length - 1].views), cpm: bidJson(c.target), currency: BID_CURRENCY });
}, 2600);
$('#logSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { logView.kind = b.dataset.log; press($('#logSeg'), b); drawLog(); } });
$('#logSearch').addEventListener('input', e => { logView.query = e.target.value.trim().toLowerCase(); drawLog(); });
$('#logPause').addEventListener('click', () => {
  logView.paused = !logView.paused;
  $('#logPause').setAttribute('aria-pressed', String(logView.paused));
  $('#logPause').textContent = logView.paused ? T('Resume log', 'ادامهٔ پخش') : T('Pause log', 'توقف پخش');
  if (!logView.paused) drawLog();
});
function download(name, parts, type) {
  const url = URL.createObjectURL(new Blob(parts, { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
$('#logSave').addEventListener('click', () => download('admetrics-engine.log', [logs.filter(logMatches).map(l => `${l.time} ${l.tag.padEnd(6)} ${l.text}${l.ms ? ` ${l.ms}ms` : ''}`).join('\n')], 'text/plain'));

/* ---------- scenarios ---------- */
const DAY_LABEL = T('Compare: the same event with the protection off', 'مقایسه: همین اتفاق وقتی محافظ خاموش باشد');
let run = 0;        // changes on every start, so an older run stops by itself
let simChart = null;
const SPEED = calm ? .15 : 1;
const wait = (ms, id) => new Promise((resolve, reject) => setTimeout(() => (id === run ? resolve() : reject(new Error('stopped'))), ms * SPEED));
const steps = list => { $('#steps').innerHTML = list.map(([text, code]) => `<li><span>${text}${code ? `<small>${code}</small>` : ''}</span></li>`).join(''); };
const mark = (i, bad) => { const li = $$('#steps li')[i]; if (li) li.className = bad ? 'bad-step' : 'done'; };
const result = items => { $('#simResult').innerHTML = `<dl class="result">${items.map(([k, v, tone]) => `<div><dt>${k}</dt><dd class="${tone || ''}">${v}</dd></div>`).join('')}</dl>`; };
const after = text => { $('#simAfter').textContent = text; };
const visual = html => { $('#visual').innerHTML = html; };
function addSaved(amount, wasted = 0) {
  const last = state.totals[state.totals.length - 1];
  last.saved += amount;
  last.bots += wasted;
  last.spend += wasted;
}
const toman = eur => eur * state.fx;

const SCENARIOS = {
  bots: {
    icon: 'shield-alert', rule: 'shield', title: T('Detecting a bot and fake-click attack', 'شناسایی حملهٔ کلیک فیک و بات'), tag: 'Bot Traffic Surge / 403', sub: T('5,000 invalid clicks in 2 minutes from several IP ranges', '۵٬۰۰۰ کلیک نامعتبر در ۲ دقیقه از چند خوشهٔ آی‌پی'),
    async run(id, safe) {
      const c = state.campaigns.find(x => x.status !== 'paused' && x.cat === 'news') || state.campaigns[0];
      const VIEWS_PER_CLICK = 3, WINDOWS = 24, TOTAL = 5000;
      const price = c.target / 1000;
      const nets = [['203.0.113.0/24', .46], ['198.51.100.0/24', .33], ['192.0.2.0/24', .21]];
      visual(`<div class="legend"><span>${T(`<i style="--c:var(--cyan)"></i>Real clicks</span><span><i style="--c:var(--rose)"></i>Invalid clicks accepted</span><span><i style="--c:#5b6b76"></i>Blocked with 403</span>`, `<i style="--c:var(--cyan)"></i>کلیک واقعی</span><span><i style="--c:var(--rose)"></i>کلیک نامعتبر پذیرفته‌شده</span><span><i style="--c:#5b6b76"></i>بسته‌شده با ۴۰۳</span>`)}</div><div class="canvas"><canvas id="simCanvas" role="img" ${T(`aria-label="Clicks every 5 seconds"`, `aria-label="کلیک در هر ۵ ثانیه"`)}></canvas></div>
        <table class="net"><thead><tr>${T(`<th>IP range</th><th>Clicks</th><th>Sign-ups</th><th>Status</th>`, `<th>خوشهٔ آی‌پی</th><th>کلیک</th><th>عضویت</th><th>وضعیت</th>`)}</tr></thead><tbody id="nets"></tbody></table>`);
      steps(safe
        ? [[T('An unusual spike in clicks was recorded', 'جهش غیرعادی کلیک ثبت شد'), 'clicks_per_5s z-score &gt; 6'], [T('Three windows in a row with no sign-ups: attack confirmed', 'سه پنجرهٔ پشت‌سرهم با عضویت صفر؛ حمله تأیید شد'), 'anomaly_confirmed'], [T('Bidding was frozen, and the IP ranges were blocked', 'مزایدهٔ کمپین یخ زد و خوشه‌ها بسته شدند'), `POST /campaigns/${c.id}/freeze, 403 for 3 subnets`], [T('The evidence was sent with a refund request', 'پروندهٔ شواهد برای درخواست اعتبار برگشتی فرستاده شد'), 'POST /refund-requests (status: pending)'], [T('The wave ended, and the campaign resumed at its previous bid', 'موج تمام شد و کمپین با قیمت قبلی برگشت'), 'campaign_resumed']]
        : [[T('Clicks spike, but nobody is watching', 'جهش کلیک رخ داد ولی کسی نگاه نمی‌کند')], [T('Every fake view eats into the budget', 'بودجه با هر نمایش فیک کم می‌شود')], [T('The attack is over, and the full cost was paid', 'حمله تمام شد؛ هزینه کامل پرداخت شد')]]);
      simChart = new Chart($('#simCanvas'), { type: 'bar', data: { labels: Array.from({ length: WINDOWS }, (_, i) => T(`${num(i * 5)} s`, `${num(i * 5)} ثانیه`)), datasets: [[T('Real clicks', 'کلیک واقعی'), css('--cyan')], [T('Invalid, accepted', 'نامعتبر پذیرفته‌شده'), css('--rose')], [T('Blocked', 'بسته‌شده'), '#5b6b76']].map(([label, color]) => ({ label, data: [], backgroundColor: color, maxBarThickness: 22, borderWidth: { top: 2 }, borderColor: css('--panel') })) },
        options: { interaction: hover, animation: false, scales: axes(v => num(v), { stacked: true, grid: { display: false } }, { stacked: true, suggestedMax: 330, ticks: { maxTicksLimit: 5, callback: v => num(v) } }), plugins: { crosshair: { off: true }, tooltip: { callbacks: { label: x => ` ${num(x.parsed.y)}  ${x.dataset.label}` } } } } });
      /* running mean and deviation from calm windows, then a z-score on each new window */
      const calmWindows = Array.from({ length: 12 }, (_, i) => 8 + (i * 7) % 5);
      const mean = calmWindows.reduce((a, b) => a + b) / 12;
      const dev = Math.sqrt(calmWindows.reduce((a, b) => a + (b - mean) ** 2, 0) / 12);
      let passed = 0, blocked = 0, strikes = 0, frozen = false, sent = 0;
      logLine('event', 'EVENT', `traffic_probe: ${c.id} baseline ${mean.toFixed(1)} clicks/5s`);
      for (let w = 0; w < WINDOWS; w++) {
        await wait(230, id);
        const real = 8 + (w * 5) % 6;
        const weight = w < 2 ? 0 : Math.min(1, (w - 1) / 4);
        const fake = w === WINDOWS - 1 ? TOTAL - sent : Math.min(TOTAL - sent, Math.round(weight * 250));
        sent += fake;
        const [a, b, d] = simChart.data.datasets;
        a.data.push(frozen ? 0 : real);
        b.data.push(frozen ? 0 : fake);
        d.data.push(frozen ? fake : 0);
        if (frozen) blocked += fake; else passed += fake;
        simChart.update();
        $('#nets').innerHTML = nets.map(([net, share]) => `<tr><td class="ltr">${net}</td><td>${num(sent * share)}</td><td>${num(0)}</td><td class="${frozen ? 'good' : 'bad'}">${frozen ? T('Blocked', 'بسته شد') : sent ? T('Suspicious', 'مشکوک') : T('No activity', 'بدون فعالیت')}</td></tr>`).join('');
        if (safe && !frozen) {
          const z = (real + fake - mean) / dev;
          strikes = z > 6 ? strikes + 1 : 0;
          if (strikes === 1) { mark(0); logLine('alert', 'ALERT', `traffic_anomaly: ${c.id} z=${z.toFixed(1)} joins=0`); }
          if (strikes === 3) {
            frozen = true;
            mark(1); mark(2);
            c.frozenUntil = state.step + 1;
            c.status = 'frozen';
            renderCampaigns();
            logLine('alert', 'ALERT', `bot_attack_confirmed: ${c.id} after ${sent} clicks`);
            api('POST', `/campaigns/${c.id}/freeze`, { reason: 'bot_traffic' });
            nets.forEach(([net]) => api('GET', `/tracking/${c.id}/click`, { from: net }, { status: 403, response: { code: 'BOT_TRAFFIC_BLOCKED', message: 'Clicks from this range are blocked.', network: net } }));
          }
        }
        if (!safe) { if (w === 4) mark(0, true); if (w === 12) mark(1, true); }
      }
      const cost = n => toman(n * VIEWS_PER_CLICK * price);
      if (safe) {
        await wait(500, id);
        mark(3);
        api('POST', '/refund-requests', { campaign: c.id, invalid_clicks: passed }, { status: 202, response: { data: { status: 'pending' } } });
        await wait(700, id);
        mark(4);
        c.frozenUntil = state.step;
        c.status = 'active';
        logLine('event', 'EVENT', `campaign_resumed: ${c.id}`);
        addSaved(cost(blocked), cost(passed));
        addFeed({ type: 'attack', at: now(), campaign: c.id, name: c.name, blocked, total: TOTAL }, true);
        result([[T('Clicks blocked', 'کلیک بسته‌شده'), T(`${num(blocked)} of ${num(TOTAL)}`, `${num(blocked)} از ${num(TOTAL)}`), 'good'], [T('Budget saved', 'بودجهٔ نجات‌یافته'), `${million(cost(blocked))}${UNIT}`, 'good'], [T('Refund pending', 'در انتظار بازگشت'), `${amount(cost(passed), 1000)}${UNIT}`]]);
      } else {
        mark(2, true);
        addSaved(0, cost(TOTAL));
        logLine('alert', 'ALERT', `spend_spike: ${c.id} ${TOTAL} clicks, 0 joins, shield is off`);
        result([[T('Clicks blocked', 'کلیک بسته‌شده'), num(0), 'bad'], [T('Budget burned', 'بودجهٔ سوخته'), `${million(cost(TOTAL))}${UNIT}`, 'bad'], [T('New sign-ups', 'عضو جدید'), num(0), 'bad']]);
      }
      after(T('This model bills by impression, so the cost is based on 3 views per click. The ad platform decides whether to grant a refund.', 'تلگرام ادز بابت نمایش پول می‌گیرد، نه کلیک. برای همین هزینه با ۳ نمایش به ازای هر کلیک حساب شده است. رد یا قبول اعتبار برگشتی با شبکهٔ تبلیغاتی است.'));
      renderAll();
    }
  },
  rate: {
    icon: 'timer', rule: null, title: T('Ad platform rate limit', 'محدودیت تعداد درخواست تلگرام ادز'), tag: 'Rate Limit 429', sub: T('40 bid changes at once hit the API limit', '۴۰ تغییر قیمت هم‌زمان به سقف مجاز API می‌خورد'),
    async run(id) {
      const N = 40, RATE = 5, CAP = 10, TICK = .1;
      const kinds = Array.from({ length: N }, (_, i) => (i % 8 === 5 ? 0 : i % 3 === 0 ? 1 : 2));
      const lane = (key, title) => `<div class="lane"><h4>${title}<span id="${key}Info"></span></h4><div class="cells" id="${key}">${'<i></i>'.repeat(N)}</div></div>`;
      visual(`<div class="legend"><span>${T(`<i style="--c:#0b7a56"></i>Done</span><span><i style="--c:#c22b4d"></i>Error 429</span><span><i style="--c:#8a5f06"></i>Queued or waiting</span>`, `<i style="--c:#0b7a56"></i>انجام شد</span><span><i style="--c:#c22b4d"></i>خطای ۴۲۹</span><span><i style="--c:#8a5f06"></i>در صف یا در انتظار</span>`)}</div><div class="lanes">${lane('naive', T('All at once, no queue', 'ارسال هم‌زمان، بدون صف'))}${lane('queued', T('AdMetrics queue', 'صف AdMetrics'))}</div>
        <p class="muted" style="margin-top:14px">${T(`Tokens ready to send:`, `ژتون‌های آماده برای ارسال:`)} <b id="tokenText"></b> <span id="retryAfter" class="warn"></span></p><div class="meter" style="margin-block:6px"><i id="tokenBar" style="transition:none"></i></div>`);
      steps([[T('40 requests arrived at the same moment', '۴۰ درخواست در یک لحظه رسید'), 'POST ×40 /set-cpm'], [T('429 came back, and the queue backed off with random delays', 'پاسخ ۴۲۹ آمد؛ صف با فاصلهٔ تصادفی عقب نشست'), 'backoff 1s, 2s, 4s + jitter'], [T('Campaign pauses were sent before bid changes', 'توقف کمپین‌ها زودتر از تغییر قیمت فرستاده شد'), 'priority: pause &gt; lower &gt; raise'], [T('Every request was completed; none were lost', 'همهٔ درخواست‌ها بدون جاافتادن انجام شد'), 'queue_depth: 0']]);
      const paint = (key, i, cls, text) => { const el = $(`#${key}`).children[i]; el.className = cls; el.textContent = text; };
      await wait(400, id);
      mark(0);
      const network = Engine.tokenBucket(RATE, CAP);
      let failed = 0;
      for (let i = 0; i < N; i++) { const ok = network.take(0); if (!ok) failed += 1; paint('naive', i, ok ? 'ok' : 'no', ok ? '' : num(429)); }
      $('#naiveInfo').textContent = T(`${num(failed)} requests lost`, `${num(failed)} درخواست گم شد`);
      logLine('alert', 'ALERT', `http_429: ${failed} of ${N} set-cpm calls rejected (naive mode)`);
      const RETRY_AFTER = 6;       // seconds until 30 waiting calls fit in 5 per second
      api('POST', '/campaigns/batch/set-cpm', { changes: N }, { status: 429, headers: { response: { 'Retry-After': String(RETRY_AFTER), 'X-RateLimit-Limit': '10', 'X-RateLimit-Remaining': '0' } }, response: { code: 'RATE_LIMITED', message: 'Too many requests.', retry_after: RETRY_AFTER } });
      kinds.forEach((_, i) => paint('queued', i, 'wait', ''));
      /* our bucket starts out faster than the network allows, learns from the first 429s, then settles */
      const server = Engine.tokenBucket(RATE, CAP);
      const jobs = kinds.map((kind, i) => ({ i, kind, tries: 0, at: 0 })).sort((a, b) => a.kind - b.kind || a.i - b.i);
      let mine = Engine.tokenBucket(RATE, CAP + 3), t = 0, done = 0, hits = 0, seed = 7;
      const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      let pausesDone = false;
      while (jobs.length) {
        for (;;) {
          const next = jobs.findIndex(j => j.at <= t);
          if (next < 0 || !mine.take(t)) break;
          const job = jobs[next];
          if (server.take(t)) {
            jobs.splice(next, 1);
            done += 1;
            paint('queued', job.i, 'ok', '');
          } else {
            hits += 1;
            job.tries += 1;
            const delay = Math.min(60, 2 ** (job.tries - 1)) * (.5 + random());
            job.at = t + delay;
            paint('queued', job.i, 'no', num(429));
            mark(1);
            logLine('alert', '429', `Too Many Requests, retry ${job.tries} in ${delay.toFixed(2)}s (full queue kept)`);
            const el = $('#queued').children[job.i];
            setTimeout(() => { if (id === run && el.className === 'no') { el.className = 'wait'; el.textContent = ''; } }, 700 * SPEED);
          }
        }
        if (!pausesDone && !jobs.some(j => j.kind === 0)) { pausesDone = true; mark(2); logLine('event', 'EVENT', 'queue: all pause jobs sent first'); }
        $('#tokenText').textContent = num(Math.floor(server.level()));
        $('#tokenBar').style.width = `${server.level() / CAP * 100}%`;
        $('#queuedInfo').textContent = T(`${num(done)} of ${num(N)}, ${num(t, 1)} s`, `${num(done)} از ${num(N)}، زمان ${num(t, 1)} ثانیه`);
        const left = Math.max(0, Math.ceil(RETRY_AFTER - t));
        $('#retryAfter').textContent = left ? T(`Retry-After: ${num(left)} s`, `Retry-After: ${num(left)} ثانیه`) : T('Limit is open again', 'سقف دوباره باز شد');
        await wait(70, id);
        t += TICK;
      }
      mark(1); mark(3);
      api('POST', '/campaigns/batch/set-cpm', { changes: N, sent_from: 'queue' }, { note: 'after Retry-After' });
      logLine('event', 'EVENT', `queue_drained: ${done}/${N} in ${t.toFixed(1)}s, retries: ${hits}`);
      result([[T('Done with the queue', 'انجام‌شده با صف'), T(`${num(done)} of ${num(N)}`, `${num(done)} از ${num(N)}`), 'good'], [T('Done without it', 'انجام‌شده بدون صف'), T(`${num(N - failed)} of ${num(N)}`, `${num(N - failed)} از ${num(N)}`), 'bad'], [T('Total queue time', 'زمان کل صف'), T(`${num(t, 1)} s`, `${num(t, 1)} ثانیه`)]]);
      after(T('Sample limit: 10 requests at once and 5 per second. The same logic, with Redis and automated tests, is in the project’s server folder.', 'سقف نمونه: ۱۰ درخواست هم‌زمان و ۵ درخواست در ثانیه. همین منطق با Redis و تست خودکار در پوشهٔ server پروژه هست.'));
    }
  },
  war: {
    icon: 'swords', rule: 'ceiling', title: T('Bidding war and sudden competitor raise', 'جنگ مزایده و افزایش ناگهانی رقبا'), tag: 'Bid War / High CPM Guard', sub: T('A competitor bids 2.5 times as much to take the ad set', 'رقیب قیمتش را ۲٫۵ برابر می‌کند تا کانال را بگیرد'),
    async run(id, safe) {
      const c = state.campaigns.find(x => x.baseId === 'CMP-882');
      const MIN = 24, max = rules.ceiling.max, base = c.market, start = Math.min(c.target, max);
      const history = { rival: [], ours: [], blind: [] };
      let ours = start, blind = start, cost = 0, blindCost = 0;
      visual(`<div class="canvas"><canvas id="simCanvas" role="img" aria-label="${T(`Our bid and the competitor’s over time`, `قیمت ما و رقیب در زمان`)}"></canvas></div>`);
      steps(safe
        ? [[T('The competitor raised its bid 2.5 times', 'رقیب قیمت را ۲٫۵ برابر کرد'), `market: ${bidLog(base)} to ${bidLog((base * 2.5))}`], [T('Our bid rose and stopped at the ceiling', 'قیمت ما بالا رفت و پشت سقف مجاز ایستاد'), `max_bid: ${bidLog(max)}`], [T('The budget moved to cheaper ad sets for now', 'بودجه موقتاً به کانال‌های ارزان‌تر رفت'), 'reallocate: cpa_first'], [T('The competitor gave up, and prices returned to normal', 'رقیب خسته شد و قیمت به حالت عادی برگشت'), 'bid_war_over']]
        : [[T('The competitor raised its bid 2.5 times', 'رقیب قیمت را ۲٫۵ برابر کرد'), `market: ${bidLog(base)} to ${bidLog((base * 2.5))}`], [T('The ceiling is off, so the bot chased the competitor', 'سقف خاموش است؛ ربات دنبال رقیب بالا رفت')], [T('The war is over, and you paid for it', 'جنگ تمام شد و پولش از حساب شما رفت')]]);
      simChart = new Chart($('#simCanvas'), { type: 'line', data: { labels: [], datasets: [lineSet(T('Competitor', 'رقیب'), [], css('--rose'), { stepped: true }), lineSet(safe ? T('Our bid', 'قیمت ما') : T('Our bid, no ceiling', 'قیمت ما بدون سقف'), [], safe ? css('--cyan') : css('--amber'), { cubicInterpolationMode: 'default' })] },
        options: { interaction: hover, animation: false, scales: axes(v => T(`${bidText(v, 1)}`, `${num(v, 1)} €`), {}, { min: 0, suggestedMax: base * 2.9 }), plugins: { legend: { display: true, rtl: isFa, textDirection: T('ltr', 'rtl'), align: 'start', labels: { boxWidth: 16, boxHeight: 2 } }, refLine: safe ? { value: max, label: T(`Ceiling ${bidText(max, 2)}`, `سقف مجاز ${num(max, 2)} یورو`) } : {}, tooltip: { callbacks: { label: x => T(` ${bidText(x.parsed.y, 2)}  ${x.dataset.label}`, ` ${num(x.parsed.y, 2)} یورو  ${x.dataset.label}`) } } } } });
      for (let m = 0; m < MIN; m++) {
        await wait(230, id);
        const war = m >= 4 && m < 19 ? 2.5 : 1;
        const rival = base * war * (1 + ((m * 7) % 5 - 2) * .012);
        const chase = p => (war > 1 ? Math.min(rival * 1.04, p * 1.18) : Math.max(start, p * .82));
        blind = chase(blind);
        ours = Math.min(max, chase(ours));
        const viewsAt = bid => 60 * bid ** 3 / (bid ** 3 + rival ** 3);
        if (m >= 4 && m < 19) { cost += viewsAt(ours) * ours / 1000; blindCost += viewsAt(blind) * blind / 1000; history.ours.push(viewsAt(ours)); history.blind.push(viewsAt(blind)); }
        simChart.data.labels.push(T(`Min ${num(m)}`, `دقیقهٔ ${num(m)}`));
        simChart.data.datasets[0].data.push(rival);
        simChart.data.datasets[1].data.push(safe ? ours : blind);
        simChart.update();
        if (m === 4) { mark(0); logLine('alert', 'ALERT', `bid_war: ${c.handle} market x2.5 (${bidLog(rival)})`); }
        if (safe && m > 4 && ours === max && !$$('#steps li')[1].className) { mark(1); logLine('event', 'EVENT', `rule_triggered: max_bid_guard ${c.id} held at ${bidLog(max)}`); }
        if (safe && m === 11) { mark(2); logLine('event', 'EVENT', `budget_reallocated: ${c.id} to lower CPA channels`); }
        if (!safe && m > 4 && m < 19) { if (m === 8) mark(1, true); api('POST', `/campaigns/${c.id}/set-cpm`, { cpm: bidJson(blind), currency: BID_CURRENCY }, { note: 'chasing' }); }
      }
      const add = list => list.reduce((a, b) => a + b, 0);
      const perView = (total, views) => total / views * 1000;
      const oursCpm = perView(cost, add(history.ours)), blindCpm = perView(blindCost, add(history.blind));
      if (safe) {
        mark(1); mark(3);
        logLine('event', 'EVENT', `bid_war_over: ${c.id} back to ${bidLog(start)}`);
        addFeed({ type: 'war', at: now(), campaign: c.id, name: c.name, max }, true);
        result([[T('Spent in this war', 'خرج در این جنگ'), `${amount(toman(cost), 1000)}${UNIT}`, 'good'], [T('Without a ceiling', 'خرج اگر سقف نبود'), `${amount(toman(blindCost), 1000)}${UNIT}`, 'bad'], [T('Price per 1,000 views', 'قیمت هر ۱۰۰۰ نمایش'), T(`${bidText(oursCpm, 2)}, not ${bidText(blindCpm, 2)}`, `${num(oursCpm, 2)} به‌جای ${num(blindCpm, 2)} یورو`), 'good']]);
      } else {
        mark(1, true); mark(2, true);
        result([[T('Spent in this war', 'خرج در این جنگ'), `${amount(toman(blindCost), 1000)}${UNIT}`, 'bad'], [T('With the ceiling', 'خرج با سقف مجاز'), `${amount(toman(cost), 1000)}${UNIT}`, 'good'], [T('Price per 1,000 views', 'قیمت هر ۱۰۰۰ نمایش'), T(`${bidText(blindCpm, 2)}`, `${num(blindCpm, 2)} یورو`), 'bad']]);
      }
      after(T('A ceiling means fewer views in that ad set for a while, but the price never goes above your limit. Change the ceiling in the rules section and run this again.', 'سقف مجاز یعنی مدتی نمایش کمتر در آن کانال، در عوض قیمت هیچ‌وقت از حد مجاز شما رد نمی‌شود. سقف را از بخش قوانین عوض کنید و دوباره اجرا کنید.'));
    }
  },
  rebuild: {
    icon: 'copy-plus', rule: 'rebuild', title: T('Exhausted audience and automatic rebuild', 'پایان زودهنگام کمپین و بازسازی خودکار'), tag: 'Auto-Rebuild Exhausted Campaign', sub: T('The campaign has run out of audience, and the ad is no longer seen', 'مخاطب کمپین تمام شده و آگهی دیگر دیده نمی‌شود'),
    async run(id, safe) {
      const c = state.campaigns.find(x => x.baseId === 'CMP-887');
      const DAYS = 14, oldId = c.id, nextId = `${c.baseId}-R${c.generation + 1}`;
      const audience = c.audience, daily = audience * .15;
      visual(`<div class="legend"><span><i style="--c:var(--cyan)"></i>${T(`${safe ? 'Current campaign' : 'Campaign'}`, `${safe ? T('Current campaign', 'کمپین فعلی') : 'کمپین'}`)} <span class="ltr">${oldId}</span></span>${safe ? `<span><i style="--c:var(--green)">${T(`</i>New copy`, `</i>نسخهٔ تازه`)} <span class="ltr">${nextId}</span></span>` : ''}</div><div class="canvas"><canvas id="simCanvas" role="img" aria-label="${T(`Daily views of the old and new campaigns`, `بازدید روزانهٔ کمپین قدیمی و تازه`)}"></canvas></div><p class="muted">${T(`Audience left:`, `مخاطب باقی‌مانده:`)} <b id="leftText"></b></p><div class="meter" style="margin-block:6px"><i id="leftBar" style="width:100%"></i></div>`);
      steps(safe
        ? [[T('Less than 20% of the audience is left', 'مخاطب باقی‌مانده به زیر ۲۰٪ رسید'), `audience_left &lt; 20% on ${oldId}`], [T('Similar ad sets with no overlap were chosen', 'کانال‌های مشابه بدون هم‌پوشانی انتخاب شد'), 'target_bucket: auto-lookalike-b (18 channels)'], [T('A new copy was created with the same text', 'کپی تازه با همان متن ساخته شد'), `POST /campaigns (copy_of: ${oldId})`], [T('The remaining budget was moved, and the old campaign was archived', 'بودجهٔ مانده منتقل و کمپین قدیمی بایگانی شد'), `archive ${oldId}, start ${nextId}`]]
        : [[T('Less than 20% of the audience is left', 'مخاطب باقی‌مانده به زیر ۲۰٪ رسید')], [T('Rebuilding is off, and views drop every day', 'بازسازی خاموش است؛ بازدید هر روز کمتر می‌شود')], [T('The campaign died without any warning', 'کمپین بدون خبر خاموش ماند')]]);
      simChart = new Chart($('#simCanvas'), { type: 'bar', data: { labels: Array.from({ length: DAYS }, (_, i) => T(`Day ${num(i + 1)}`, `روز ${num(i + 1)}`)), datasets: [{ label: T('Current campaign', 'کمپین فعلی'), data: [], backgroundColor: css('--cyan'), maxBarThickness: 22, borderWidth: { top: 2 }, borderColor: css('--panel') }, { label: T('New copy', 'نسخهٔ تازه'), data: [], backgroundColor: css('--green'), maxBarThickness: 22, borderRadius: { topLeft: 4, topRight: 4 } }] },
        options: { interaction: hover, animation: false, scales: axes(v => num(v), { stacked: true, grid: { display: false } }, { stacked: true, suggestedMax: daily * 1.15, ticks: { maxTicksLimit: 5, callback: v => num(v) } }), plugins: { crosshair: { off: true }, tooltip: { callbacks: { label: x => T(` ${num(x.parsed.y)} views  ${x.dataset.label}`, ` ${num(x.parsed.y)} بازدید  ${x.dataset.label}`) } } } } });
      let left = audience, total = 0, alone = 0, rebuilt = -1;
      for (let d = 0; d < DAYS; d++) {
        await wait(330, id);
        const reach = daily * Math.min(1, (left / audience) / .35);
        const archived = rebuilt >= 0 && d > rebuilt;
        const fresh = archived ? daily * Math.min(1, .55 + (d - rebuilt) * .15) : 0;
        left -= reach;
        alone += reach;
        total += archived ? fresh : reach;
        simChart.data.datasets[0].data.push(archived ? 0 : reach);
        simChart.data.datasets[1].data.push(fresh);
        simChart.update();
        const shown = archived ? 1 - (d - rebuilt) * .08 : left / audience;
        $('#leftBar').style.width = `${shown * 100}%`;
        $('#leftText').textContent = `${num(shown * 100)}${PCT}${archived ? T(' of the new audience', ' از مخاطب تازه') : ''}`;
        if (left / audience < .2 && rebuilt < 0) {
          rebuilt = d;
          if (safe) {
            mark(0);
            await wait(500, id); mark(1);
            await wait(500, id); mark(2);
            Engine.rebuild(state, c);
            state.events.splice(0).forEach(e => { e.at = now(); addFeed(e, true); logEvent(e); });
            await wait(500, id); mark(3);
            logLine('event', 'EVENT', `campaign_archived: ${oldId}, budget moved to ${c.id}`);
          } else { mark(0, true); rebuilt = 99; }
        }
        if (!safe && d === 9) mark(1, true);
      }
      if (!safe) mark(2, true);
      result(safe
        ? [[T('Views in 14 days', 'بازدید در ۱۴ روز'), num(roundTo(total, 100)), 'good'], [T('Views without a rebuild', 'بازدید بدون بازسازی'), num(roundTo(alone, 100)), 'bad'], [T('New copy', 'نسخهٔ تازه'), `<span class="ltr">${c.id}</span>`, 'good']]
        : [[T('Views in 14 days', 'بازدید در ۱۴ روز'), num(roundTo(alone, 100)), 'bad'], [T('Views on the last day', 'بازدید روز آخر'), num(roundTo(simChart.data.datasets[0].data[DAYS - 1], 10)), 'bad'], [T('Alerts sent to you', 'هشدار به شما'), T('None', 'هیچ'), 'bad']]);
      after(T('On many ad platforms, changing the audience of a live ad restarts its learning phase or is not allowed at all. The safer fix is a similar ad with a new audience, not an edit.', 'در تلگرام ادز کانال‌های هدف بعد از ساخت آگهی قابل ویرایش نیست؛ به همین دلیل راه درست، ساخت آگهی مشابه با هدف تازه است، نه ویرایش قبلی.'));
      renderAll();
    }
  },
  conflict: {
    icon: 'users', rule: null, title: T('Two people change the same bid', 'تغییر هم‌زمان یک قیمت توسط دو نفر'), tag: 'Edit Conflict 409', sub: T('A colleague saves first, and your page still has the old version', 'همکار شما زودتر ذخیره می‌کند و صفحهٔ شما هنوز نسخهٔ قدیمی را دارد'),
    async run(id) {
      const c = state.campaigns.find(x => x.baseId === 'CMP-885'), path = `/campaigns/${c.id}/bid`;
      const seen = c.target, theirs = Math.min(rules.ceiling.on ? rules.ceiling.max : 3, seen * 1.12), mine = seen * .9, key = newKey();
      const card = (title, bid, version, won) => `<div class="${won ? 'won' : ''}">${title}<b>${euro(bid)}</b><span class="muted">${T(`version ${num(version)}`, `نسخهٔ ${num(version)}`)}</span></div>`;
      const draw = (server, version) => visual(`<div class="versions">${card(T('Saved on the server', 'ذخیره‌شده در سرور'), server, version, true)}${card(T('Your change', 'تغییر شما'), mine, 12)}</div><div class="stage-act" id="choice"></div>`);
      steps([[T('You opened the campaign and saw version 12', 'کمپین را باز کردید و نسخهٔ ۱۲ را دیدید'), 'ETag: "12"'], [T('A colleague saved a new bid first', 'همکارتان زودتر قیمت تازه ثبت کرد'), 'version: 13'], [T('Your change was refused, and nothing was overwritten', 'تغییر شما رد شد و چیزی پاک نشد'), '409 Conflict'], [T('You decide which bid stays', 'خودتان تصمیم می‌گیرید کدام بماند'), 'If-Match: "13"']]);
      draw(seen, 12); mark(0);
      await wait(900, id);
      c.target = theirs; draw(theirs, 13); mark(1); renderCampaigns();
      api('PUT', path, { cpm: bidJson(theirs), currency: BID_CURRENCY, by: 'colleague' }, { headers: { request: { 'If-Match': '"12"' }, response: { ETag: '"13"' } } });
      await wait(900, id);
      mark(2);
      api('PUT', path, { cpm: bidJson(mine), currency: BID_CURRENCY, by: 'you' }, { key, status: 409, headers: { request: { 'If-Match': '"12"' }, response: { ETag: '"13"' } }, response: { code: 'VERSION_CONFLICT', message: 'This bid was changed after you opened it.', current: { cpm: bidJson(theirs), version: 13 } } });
      result([[T('Server answer', 'پاسخ سرور'), num(409).replace(/[,٬]/g, ''), 'bad'], [T('Changes lost', 'تغییر گم‌شده'), num(0), 'good'], [T('Waiting for', 'منتظر'), T('Your decision', 'تصمیم شما')]]);
      const finish = (bid, label) => {
        c.target = bid; c.auto = false; mark(3);
        if (bid === mine) { api('PUT', path, { cpm: bidJson(mine), currency: BID_CURRENCY, by: 'you' }, { headers: { request: { 'If-Match': '"13"' }, response: { ETag: '"14"' } } }); draw(mine, 14); }
        $('#choice').innerHTML = '';
        result([[T('Final bid', 'قیمت نهایی'), euro(bid), 'good'], [T('Kept', 'انتخاب'), label], [T('Changes lost', 'تغییر گم‌شده'), num(0), 'good']]);
        addFeed({ type: 'conflict', at: now(), campaign: c.id, name: c.name, next: bid }, true);
        renderCampaigns();
      };
      $('#choice').innerHTML = `<button class="btn primary" type="button">${T('Use my bid', 'قیمت من ثبت شود')}</button><button class="btn" type="button">${T('Keep the colleague’s bid', 'قیمت همکار بماند')}</button>`;
      const [own, other] = $$('#choice button');
      own.addEventListener('click', () => finish(mine, T('Yours', 'قیمت شما')));
      other.addEventListener('click', () => finish(theirs, T('Your colleague’s', 'قیمت همکار')));
      after(T('Without the version check, the last person to press Save would silently erase the other change.', 'بدون بررسی نسخه، هر کس دیرتر «ذخیره» را بزند، تغییر نفر قبلی بی‌صدا پاک می‌شود.'));
    }
  },
  invalid: {
    icon: 'text-cursor-input', rule: null, title: T('Invalid campaign settings', 'تنظیمات نامعتبر کمپین'), tag: 'Validation 422', sub: T('A negative bid and an empty budget reach the server', 'قیمت منفی و بودجهٔ خالی به سرور می‌رسد'),
    async run(id) {
      const c = state.campaigns.find(x => x.baseId === 'CMP-888'), path = `/campaigns/${c.id}/settings`;
      const before = c.target;
      const good = { bid: bidJson(c.target), budget: T(Math.round(c.budget / TOMAN_PER_USD), Math.round(c.budget / 1e5) * 1e5) };
      visual(`<form class="fields" id="badForm" novalidate>
        <label>${T('Bid per 1,000 views (USD)', 'قیمت هر ۱۰۰۰ نمایش (یورو)')}<input name="bid" inputmode="decimal" dir="ltr" value="-5" aria-describedby="e-bid"><small class="bad" id="e-bid"></small></label>
        <label>${T('Daily budget (USD)', 'بودجهٔ روزانه (تومان)')}<input name="budget" inputmode="numeric" dir="ltr" value="" aria-describedby="e-budget"><small class="bad" id="e-budget"></small></label>
        <div class="stage-act"><button class="btn primary" type="submit">${T('Send', 'ارسال')}</button><button class="btn" type="button" id="fillGood">${T('Fill in valid values', 'مقدار درست بگذار')}</button></div></form>`);
      steps([[T('The form was sent with wrong values', 'فرم با مقدار غلط فرستاده شد'), `PATCH ${path}`], [T('The server named every wrong field at once', 'سرور همهٔ فیلدهای غلط را یک‌جا گفت'), '422 Unprocessable Content'], [T('The saved campaign was not touched', 'کمپین ذخیره‌شده دست نخورد'), 'rollback: nothing written'], [T('The corrected form was accepted', 'فرم اصلاح‌شده پذیرفته شد'), '200 OK']]);
      const form = $('#badForm');
      const send = () => {
        const bid = parseNumber(form.bid.value), budget = parseNumber(form.budget.value), top = bidJson(3), errors = {};
        if (!(bid > 0 && bid <= top)) errors.bid = [T(`The bid must be between 0 and ${num(top, 2)}.`, `قیمت باید بین ۰ و ${num(top, 2)} باشد.`)];
        if (!(budget > 0)) errors.budget = [T('Enter a daily budget above zero.', 'بودجهٔ روزانه را بیشتر از صفر وارد کنید.')];
        const bad = Object.keys(errors).length > 0, body = { bid: Number.isNaN(bid) ? null : bid, budget: Number.isNaN(budget) ? null : budget };
        api('PATCH', path, body, bad ? { status: 422, response: { code: 'VALIDATION_FAILED', message: 'The given data was invalid.', errors } } : {});
        for (const name of ['bid', 'budget']) { form[name].setAttribute('aria-invalid', String(Boolean(errors[name]))); $(`#e-${name}`).textContent = errors[name]?.[0] || ''; }
        mark(0);
        if (bad) { mark(1); mark(2); result([[T('Server answer', 'پاسخ سرور'), num(422), 'bad'], [T('Wrong fields', 'فیلد غلط'), num(Object.keys(errors).length), 'bad'], [T('Campaign bid', 'قیمت کمپین'), T(`${bidText(before)}, unchanged`, `${bidText(before)}، بدون تغییر`), 'good']]); return; }
        c.target = bid / T(USD_PER_BID, 1); c.budget = budget * T(TOMAN_PER_USD, 1); mark(3);
        result([[T('Server answer', 'پاسخ سرور'), num(200), 'good'], [T('Campaign bid', 'قیمت کمپین'), euro(c.target), 'good'], [T('Daily budget', 'بودجهٔ روزانه'), `${million(c.budget)}${UNIT}`, 'good']]);
        renderCampaigns();
      };
      form.addEventListener('submit', event => { event.preventDefault(); send(); });
      $('#fillGood').addEventListener('click', () => { form.bid.value = good.bid; form.budget.value = good.budget; form.bid.focus(); });
      await wait(700, id);
      send();
      after(T('Fix the values and send the form again. The server checks everything, even if the browser already did.', 'مقدارها را درست کنید و دوباره بفرستید. سرور همه‌چیز را خودش هم بررسی می‌کند، حتی اگر مرورگر قبلاً بررسی کرده باشد.'));
    }
  },
  outage: {
    icon: 'cloud-off', rule: null, title: T('The ad platform goes down', 'قطع شدن سرویس تبلیغات'), tag: 'Outage 503, offline queue', sub: T('Bid changes keep coming while every call fails', 'تغییر قیمت‌ها ادامه دارد ولی هیچ درخواستی جواب نمی‌گیرد'),
    async run(id) {
      const list = state.campaigns.filter(c => c.status !== 'paused').slice(0, 5).map(c => ({ c, key: newKey(), state: 'wait' }));
      const LABEL = { wait: [T('Waiting', 'در صف'), 'warn'], sent: [T('Sent once', 'یک بار ارسال شد'), 'good'] };
      visual(`<p id="outState" class="bad" role="status"></p><ul class="jobs" id="jobs"></ul>`);
      const draw = shown => { $('#jobs').innerHTML = list.slice(0, shown).map(j => `<li><span>${j.c.name} <span class="muted ltr">${j.c.id}</span></span><span class="${LABEL[j.state][1]}">${LABEL[j.state][0]}</span></li>`).join(''); };
      steps([[T('The platform answers 503', 'سرویس پاسخ ۵۰۳ می‌دهد'), '503 Service Unavailable'], [T('Changes wait in a queue on our side', 'تغییرها در صف خودمان منتظر می‌مانند'), 'outbox: 5 pending'], [T('Retries slow down: 2, 4, then 8 seconds', 'فاصلهٔ تلاش‌ها بیشتر می‌شود: ۲، ۴ و ۸ ثانیه'), 'exponential backoff'], [T('The platform is back, and each change is sent once', 'سرویس برگشت و هر تغییر یک بار فرستاده شد'), 'Idempotency-Key per change']]);
      $('#outState').textContent = T('The ad platform is not answering. Your dashboard keeps working.', 'سرویس تبلیغات جواب نمی‌دهد. داشبورد شما کار می‌کند.');
      mark(0);
      for (let i = 0; i < list.length; i++) { await wait(320, id); draw(i + 1); }
      mark(1);
      const send = (j, status) => api('POST', `/campaigns/${j.c.id}/set-cpm`, { cpm: bidJson(j.c.target), currency: BID_CURRENCY }, { key: j.key, status, ...(status === 503 ? { headers: { response: { 'Retry-After': '2' } }, response: { code: 'UPSTREAM_DOWN', message: 'The ad platform is not available.' } } : { note: 'from the queue' }) });
      for (const delay of [2, 4, 8]) {
        send(list[0], 503);
        for (let left = delay; left > 0; left -= 1) { $('#outState').textContent = T(`Still down. Next try in ${num(left)} s.`, `هنوز قطع است. تلاش بعدی تا ${num(left)} ثانیه.`); await wait(260, id); }
      }
      mark(2);
      $('#outState').className = 'good';
      $('#outState').textContent = T('The platform is back.', 'سرویس برگشت.');
      for (const j of list) { await wait(260, id); send(j, 200); j.state = 'sent'; draw(list.length); }
      mark(3);
      addFeed({ type: 'outage', at: now(), count: list.length }, true);
      result([[T('Changes sent', 'تغییر ارسال‌شده'), T(`${num(list.length)} of ${num(list.length)}`, `${num(list.length)} از ${num(list.length)}`), 'good'], [T('Sent twice', 'ارسال تکراری'), num(0), 'good'], [T('Failed tries', 'تلاش ناموفق'), num(3), 'warn']]);
      after(T('A real queue is stored in the database, so it also survives a restart of our own server. Time is shortened here.', 'صف واقعی در پایگاه داده ذخیره می‌شود و با راه‌اندازی دوبارهٔ سرور خودمان هم از بین نمی‌رود. اینجا زمان کوتاه شده است.'));
    }
  }
};

let current = 'bots';
$('#simList').innerHTML = Object.entries(SCENARIOS).map(([id, s]) => `<button type="button" data-sim="${id}" aria-pressed="false">${icon(s.icon)}<b>${s.title}</b><small>${s.sub}<br><span class="ltr">${s.tag}</span></small></button>`).join('');
async function startScenario(id) {
  current = id;
  const mine = ++run, s = SCENARIOS[id], safe = s.rule ? rules[s.rule].on : true;
  if (simChart) { simChart.destroy(); simChart = null; }
  state.campaigns.forEach(c => { if (c.status === 'frozen') { c.status = 'active'; c.frozenUntil = -1; } });
  press($('#simList'), $(`[data-sim=${id}]`));
  $('#stage').innerHTML = `<div class="stage-head"><div><h3>${s.title}</h3><p class="muted">${s.sub}</p></div><div class="guard">${s.rule ? `<span>${safe ? T('Protection on', 'محافظ روشن') : T('Protection off', 'محافظ خاموش')}</span><button type="button" class="switch" role="switch" id="guardBtn" aria-checked="${safe}" aria-label="${T(`Protection for this crisis`, `محافظ این بحران`)}"></button>` : ''}<button class="mini" type="button" id="againBtn">${icon('refresh-cw')}<span>${T(`Run again`, `اجرای دوباره`)}</span></button></div></div>
    <div class="stage-body"><div><div id="visual"></div><div id="simResult" aria-live="polite"></div><p class="after" id="simAfter"></p></div><ol class="steps" id="steps"></ol></div>`;
  $('#againBtn').addEventListener('click', () => startScenario(id));
  if (s.rule) {
    $('#guardBtn').title = DAY_LABEL;
    $('#guardBtn').addEventListener('click', () => { toggleRule(s.rule); startScenario(id).catch(() => {}); $('#guardBtn').focus(); });
  }
  try { await s.run(mine, safe); } catch (error) { if (error.message !== 'stopped') throw error; }
}
$('#simList').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { startScenario(b.dataset.sim); if (innerWidth <= 900) $('#stage').scrollIntoView({ block: 'start' }); } });

/* ---------- code comparison ---------- */
const DIFFS = [
  { file: 'rate_limiter', tab: T('Request queue and error 429', 'صف درخواست‌ها و خطای ۴۲۹'), why: T('Sending every bid change at once leaves the account stuck behind error 429. The token bucket in Redis is shared by all servers, campaign pauses go first, and no request is lost.', 'ارسال هم‌زمان همهٔ تغییر قیمت‌ها حساب را پشت خطای ۴۲۹ نگه می‌دارد. سطل ژتون در Redis بین همهٔ سرورها مشترک است، توقف کمپین جلوتر از بقیه می‌رود و هیچ درخواستی گم نمی‌شود.'),
    button: T('Send 40 requests', '۴۰ درخواست بفرست'), proof: () => { const b = Engine.tokenBucket(5, 10); let ok = 0; for (let i = 0; i < 40; i++) ok += b.take(0) ? 1 : 0; return T(`Wrong code: <b class="bad">${num(40 - ok)} calls rejected with 429</b>. Fixed code: <b class="good">no lost requests</b>, in about ${num((40 - 10) / 5)} seconds.`, `کد اشتباه: <b class="bad">${num(40 - ok)} خطای ۴۲۹</b>. کد اصلاح‌شده: <b class="good">صفر درخواست گم‌شده</b> در حدود ${num((40 - 10) / 5)} ثانیه.`); } },
  { file: 'fx_guard', tab: T('Euro rate', 'نرخ یورو'), why: T('With a hard-coded rate, the CPA slowly becomes wrong, and expensive campaigns look cheap. The exchange rate is cached for 5 minutes. If it jumps by more than 5%, automation waits for a person to approve it.', 'با نرخ ثابت، CPA کم‌کم غلط می‌شود و کمپین گران ارزان به نظر می‌رسد. نرخ صرافی ۵ دقیقه کش می‌شود و اگر بیش از ۵٪ بپرد، اتوماسیون تا تأیید یک نفر صبر می‌کند.'),
    button: T('Send a new rate', 'یک نرخ تازه بفرست'), proof: () => { DIFFS[1].n = ((DIFFS[1].n || 0) + 1) % 4; const jump = [.012, .07, -.02, .31][DIFFS[1].n]; const g = Engine.guardRate(Engine.BASE_FX, Engine.BASE_FX * (1 + jump)); return T(`New rate: ${rateText(Engine.BASE_FX * (1 + jump))} (${jump > 0 ? 'up' : 'down'} ${num(Math.abs(jump) * 100, 1)}%). ${g.accepted ? '<b class="good">Accepted.</b>' : `<b class="bad">Locked.</b> The safe rate of ${rateText(g.rate)} stays in place, and an alert was sent.`}`, `نرخ تازه: ${rateText(Engine.BASE_FX * (1 + jump))}${UNIT} (${jump > 0 ? 'رشد' : 'افت'} ${num(Math.abs(jump) * 100, 1)}${PCT}). ${g.accepted ? '<b class="good">پذیرفته شد.</b>' : `<b class="bad">قفل شد.</b> نرخ امن ${rateText(g.rate)}${UNIT} ماند و هشدار رفت.`}`); } },
  { file: T('report_day', 'tehran_time'), tab: T('Time zones and report days', 'ساعت و تقویم تهران'), why: T('When the server runs on UTC, sign-ups from the evening in New York end up in the next day’s report. Times are stored with their time zone, and the day always follows the time zone of the ad account.', 'وقتی سرور در اروپا یا روی UTC است، عضویت‌های بعد از نیمه‌شب تهران در گزارش روز قبل می‌نشیند. زمان با منطقهٔ زمانی ذخیره و روز همیشه با ساعت تهران حساب می‌شود.'),
    button: T('Test an evening sign-up', 'یک عضویت بامداد بسنج'), proof: () => { const at = OPEN_AT + T(1, 4.75) * 3600000; const utc = new Intl.DateTimeFormat(T('en-US', 'fa-IR-u-ca-persian'), { timeZone: 'UTC', day: 'numeric', month: 'long' }).format(at); return T(`A sign-up at ${fmtTime(at)} New York time: a UTC server records it on <b class="bad">${utc}</b>, the fixed code on <b class="good">${fmtDate(at)}</b>.`, `عضویت ساعت ${fmtTime(at)} به وقت تهران: سرور UTC آن را <b class="bad">${utc}</b> ثبت می‌کند، کد اصلاح‌شده <b class="good">${fmtDate(at)}</b>.`); } }
];
const escapeHtml = s => String(s).replace(/[&<>"']/g, ch => `&#${ch.charCodeAt(0)};`);
function paintCode(code) {
  const pattern = /("""[\s\S]*?"""|f?"[^"\n]*")|(#[^\n]*)|\b(async|await|def|class|return|if|else|for|in|while|raise|import|from|not|is|None|True|continue|with|as)\b/g;
  let out = '', last = 0;
  for (const m of code.matchAll(pattern)) {
    out += escapeHtml(code.slice(last, m.index)) + `<span class="${m[1] ? 's' : m[2] ? 'c' : 'k'}">${escapeHtml(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  return out + escapeHtml(code.slice(last));
}
function showDiff(i) {
  const d = DIFFS[i];
  press($('#diffSeg'), $$('#diffSeg button')[i]);
  $('#diff').innerHTML = `<p class="diff-why">${d.why}</p><div class="proof"><button class="btn" type="button" id="proofBtn">${d.button}</button><p id="proof" aria-live="polite" class="muted">${T(`See the result of this logic live.`, `نتیجهٔ همین منطق را زنده ببینید.`)}</p></div>
    <div class="diff-cols"><div class="code wrong"><h4><span class="bad">${icon('circle-x')}${T(`</span>Wrong code</h4>`, `</span>کد اشتباه</h4>`)}<pre tabindex="0">${paintCode(CODE[d.file].bad)}</pre></div><div class="code right"><h4><span class="good">${icon('circle-check')}${T(`</span>Fixed code <span`, `</span>کد اصلاح‌شده <span`)} class="muted ltr">server/${d.file}.py</span></h4><pre tabindex="0">${paintCode(CODE[d.file].good)}</pre></div></div>`;
  $('#proofBtn').addEventListener('click', () => { $('#proof').className = ''; $('#proof').innerHTML = d.proof(); });
}
$('#diffSeg').innerHTML = DIFFS.map((d, i) => `<button type="button" data-i="${i}" aria-pressed="${!i}">${d.tab}</button>`).join('');
$('#diffSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) showDiff(Number(b.dataset.i)); });

/* ---------- dialogs and tabs ---------- */
const tabs = $$('#console [role=tab]');
let audit = null;
function openTab(id) {
  tabs.forEach(t => {
    const on = t.id === id;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
    $(`#${t.getAttribute('aria-controls')}`).hidden = !on;
  });
  if (id === 'tab-log') { drawLog(); traceView.refresh(); }
  if (id === 'tab-audit') { if (audit) audit.refresh(); else audit = kit.mountAudit($('#pane-audit')); }
}
tabs.forEach(t => t.addEventListener('click', () => openTab(t.id)));
$('.tabs').addEventListener('keydown', e => {
  const move = { ArrowLeft: T(-1, 1), ArrowRight: T(1, -1) }[e.key];
  if (!move) return;
  const next = tabs[(tabs.indexOf(document.activeElement) + move + tabs.length) % tabs.length];
  openTab(next.id);
  next.focus();
});
function openConsole(scenario) {
  $('#console').showModal();
  if (scenario) { openTab('tab-sim'); startScenario(scenario); }
}
document.addEventListener('click', e => {
  const open = e.target.closest('[data-open]');
  if (open) { if (open.dataset.open === 'console') openConsole($('#stage').innerHTML ? null : current); else openReport(); }
  if (e.target.closest('[data-close]')) e.target.closest('dialog').close();
  if (e.target.tagName === 'DIALOG') e.target.close();
});
$('#console').addEventListener('close', () => { renderAll(); });
$('#heroAttack').addEventListener('click', () => openConsole('bots'));

/* ---------- short tour ---------- */
const TOUR = [
  ['.kpis', T('The big picture', 'وضعیت در یک نگاه'), T('Your budget, the cost per sign-up, and the money saved from bots. The time range above the cards changes every number.', 'بودجه، هزینهٔ هر عضو و پولی که از بات نجات پیدا کرده. بازهٔ زمانی بالای کارت‌ها همهٔ عددها را عوض می‌کند.')],
  ['.feed-panel', T('The bot explains itself', 'ربات دلیل می‌آورد'), T('Every bid change or pause is recorded with its reason and time. At the top of the page, you can skip to midnight and watch the night rule at work.', 'هر تغییر قیمت یا توقف، با علت و ساعت ثبت می‌شود. بالای صفحه می‌توانید ساعت را به نیمه‌شب ببرید و قانون شبانه را زنده ببینید.')],
  ['#bidder', T('Move the bid yourself', 'قیمت را خودتان جابه‌جا کنید'), T('Drag the slider to forecast daily views and the cost per sign-up before you spend anything.', 'با کشیدن نوار، بازدید روزانه و هزینهٔ هر عضو قبل از خرج‌کردن پیش‌بینی می‌شود.')],
  ['.rules-split', T('Test a rule before you use it', 'قانون را قبل از اجرا آزمایش کنید'), T('Turn off or change any rule to see its effect on the past 7 days. You can also build your own.', 'هر قانون را خاموش یا عوض کنید تا اثرش روی ۷ روز گذشته حساب شود. قانون تازه هم می‌توانید بسازید.')],
  ['.dock-main', T('Cause a crisis', 'بحران بسازید'), T('Use this console to run a bot attack, a 429 error, a bidding war, and an exhausted audience, and see what happens with the protection off.', 'از این کنسول حملهٔ بات، خطای ۴۲۹، جنگ قیمت و پایان مخاطب را اجرا کنید و ببینید با محافظ خاموش چه می‌شود.')]
];
let tourAt = -1;
function tourGo(i) {
  $$('.spot').forEach(el => el.classList.remove('spot'));
  tourAt = i;
  $('#tour').hidden = i < 0 || i >= TOUR.length;
  if ($('#tour').hidden) { tourAt = -1; $('#tourBtn').focus({ preventScroll: true }); return; }
  const [target, title, text] = TOUR[i];
  $('#tourStep').textContent = T(`${num(i + 1)} of ${num(TOUR.length)}`, `${num(i + 1)} از ${num(TOUR.length)}`);
  $('#tourTitle').textContent = title;
  $('#tourText').textContent = text;
  $('#tourNext').textContent = i === TOUR.length - 1 ? T('Open the console', 'باز کردن کنسول') : T('Next', 'بعدی');
  $(target).classList.add('spot');
  if (target !== '.dock-main') $(target).scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: innerHeight < 900 ? 'start' : 'center' });
  $('#tourNext').focus({ preventScroll: true });
}
$('#tourBtn').addEventListener('click', () => kit.startTour());
$('#tourNext').addEventListener('click', () => { const last = tourAt === TOUR.length - 1; tourGo(tourAt + 1); if (last) openConsole('bots'); });
$('#tourEnd').addEventListener('click', () => tourGo(-1));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && tourAt >= 0) tourGo(-1); });

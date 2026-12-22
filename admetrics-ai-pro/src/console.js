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
const clockText = ms => new Date(ms + 3.5 * 3600000).toISOString().slice(11, 19);
function logLine(kind, tag, text, ms = kind === 'api' ? Math.round(55 + Math.random() * 90) : 0, at) {
  const line = { kind, tag, text, ms, time: '' };
  lastLogAt = at || Math.max(lastLogAt + 300 + Math.random() * 1800, now());
  line.time = clockText(lastLogAt);
  logs.push(line);
  if (logs.length > 600) logs.shift();
  if (kind === 'api') { apiCalls += 1; latency.push(ms); if (latency.length > 200) latency.shift(); }
  if (!logView.paused && logMatches(line)) {
    const box = $('#log');
    const stick = box.scrollHeight - box.scrollTop - box.clientHeight < 60;
    box.append(logRow(line));
    while (box.children.length > 300) box.firstChild.remove();
    if (stick) box.scrollTop = box.scrollHeight;
  }
  const p95 = [...latency].sort((a, b) => a - b)[Math.floor(latency.length * .95)] || 0;
  $('#logStats').textContent = `${fa(apiCalls)} درخواست، p95: ${fa(p95)} میلی‌ثانیه`;
}
function drawLog() {
  $('#log').replaceChildren(...logs.filter(logMatches).slice(-300).map(logRow));
  if (!$('#log').children.length) $('#log').textContent = 'No matching lines';
  $('#log').scrollTop = $('#log').scrollHeight;
}
function logEvent(e, at) {
  if (e.type === 'bid') logLine('api', 'POST', `/api/v2/telegram-ads/campaigns/${e.campaign}/set-cpm (new: ${e.next.toFixed(2)}€, old: ${e.old.toFixed(2)}€)`, undefined, at);
  if (e.type === 'budget') { logLine('event', 'EVENT', `rule_triggered: scale_winner ${e.campaign} (cpa: ${Math.round((e.cpa || 0) / 1000)}k T)`, 0, at); logLine('api', 'POST', `/api/v2/telegram-ads/campaigns/${e.campaign}/budget (daily: ${(e.budget / 1e6).toFixed(1)}M T)`, undefined, at); }
  if (e.type === 'pause') logLine('alert', 'ALERT', `channel_paused: ${e.handle} (CPA reached ${Math.round(e.cpa / 1000)}k T${e.views ? `, ${e.joins.toFixed(1)} joins / ${Math.round(e.views)} views` : ''})`, 0, at);
  if (e.type === 'rebuild') { logLine('event', 'EVENT', `rule_triggered: audience_exhausted ${e.from}`, 0, at); logLine('api', 'POST', `/api/v2/telegram-ads/campaigns (copy_of: ${e.from}, new_id: ${e.campaign})`, undefined, at); }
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
  if (c) logLine('api', 'GET', `/api/v2/telegram-ads/campaigns/${c.id}/stats (views: ${Math.round(c.history[c.history.length - 1].views)}, cpm: ${c.target.toFixed(2)}€)`);
}, 2600);
$('#logSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { logView.kind = b.dataset.log; press($('#logSeg'), b); drawLog(); } });
$('#logSearch').addEventListener('input', e => { logView.query = e.target.value.trim().toLowerCase(); drawLog(); });
$('#logPause').addEventListener('click', () => {
  logView.paused = !logView.paused;
  $('#logPause').setAttribute('aria-pressed', String(logView.paused));
  $('#logPause').textContent = logView.paused ? 'ادامهٔ پخش' : 'توقف پخش';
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
const DAY_LABEL = 'مقایسه: همین اتفاق وقتی محافظ خاموش باشد';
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
    icon: 'shield-alert', rule: 'shield', title: 'شناسایی حملهٔ کلیک فیک و بات', tag: 'Bot Traffic Surge / 403', sub: '۵٬۰۰۰ کلیک نامعتبر در ۲ دقیقه از چند خوشهٔ آی‌پی',
    async run(id, safe) {
      const c = state.campaigns.find(x => x.status !== 'paused' && x.cat === 'news') || state.campaigns[0];
      const VIEWS_PER_CLICK = 3, WINDOWS = 24, TOTAL = 5000;
      const price = c.target / 1000;
      const nets = [['203.0.113.0/24', .46], ['198.51.100.0/24', .33], ['192.0.2.0/24', .21]];
      visual(`<div class="legend"><span><i style="--c:var(--cyan)"></i>کلیک واقعی</span><span><i style="--c:var(--rose)"></i>کلیک نامعتبر پذیرفته‌شده</span><span><i style="--c:#5b6b76"></i>بسته‌شده با ۴۰۳</span></div><div class="canvas"><canvas id="simCanvas" role="img" aria-label="کلیک در هر ۵ ثانیه"></canvas></div>
        <table class="net"><thead><tr><th>خوشهٔ آی‌پی</th><th>کلیک</th><th>عضویت</th><th>وضعیت</th></tr></thead><tbody id="nets"></tbody></table>`);
      steps(safe
        ? [['جهش غیرعادی کلیک ثبت شد', 'clicks_per_5s z-score &gt; 6'], ['سه پنجرهٔ پشت‌سرهم با عضویت صفر؛ حمله تأیید شد', 'anomaly_confirmed'], ['مزایدهٔ کمپین یخ زد و خوشه‌ها بسته شدند', `POST /campaigns/${c.id}/freeze, 403 for 3 subnets`], ['پروندهٔ شواهد برای درخواست اعتبار برگشتی فرستاده شد', 'POST /refund-requests (status: pending)'], ['موج تمام شد و کمپین با قیمت قبلی برگشت', 'campaign_resumed']]
        : [['جهش کلیک رخ داد ولی کسی نگاه نمی‌کند'], ['بودجه با هر نمایش فیک کم می‌شود'], ['حمله تمام شد؛ هزینه کامل پرداخت شد']]);
      simChart = new Chart($('#simCanvas'), { type: 'bar', data: { labels: Array.from({ length: WINDOWS }, (_, i) => `${fa(i * 5)} ثانیه`), datasets: [['کلیک واقعی', css('--cyan')], ['نامعتبر پذیرفته‌شده', css('--rose')], ['بسته‌شده', '#5b6b76']].map(([label, color]) => ({ label, data: [], backgroundColor: color, maxBarThickness: 22, borderWidth: { top: 2 }, borderColor: css('--panel') })) },
        options: { interaction: hover, animation: false, scales: axes(v => fa(v), { stacked: true, grid: { display: false } }, { stacked: true, suggestedMax: 330, ticks: { maxTicksLimit: 5, callback: v => fa(v) } }), plugins: { crosshair: { off: true }, tooltip: { callbacks: { label: x => ` ${fa(x.parsed.y)}  ${x.dataset.label}` } } } } });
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
        $('#nets').innerHTML = nets.map(([net, share]) => `<tr><td class="ltr">${net}</td><td>${fa(sent * share)}</td><td>${fa(0)}</td><td class="${frozen ? 'good' : 'bad'}">${frozen ? 'بسته شد' : sent ? 'مشکوک' : 'بدون فعالیت'}</td></tr>`).join('');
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
            logLine('api', 'POST', `/api/v2/telegram-ads/campaigns/${c.id}/freeze (reason: bot_traffic)`);
            nets.forEach(([net]) => logLine('event', 'EVENT', `tracking_link: 403 for ${net}`));
          }
        }
        if (!safe) { if (w === 4) mark(0, true); if (w === 12) mark(1, true); }
      }
      const cost = n => toman(n * VIEWS_PER_CLICK * price);
      if (safe) {
        await wait(500, id);
        mark(3);
        logLine('api', 'POST', `/api/v2/telegram-ads/refund-requests (campaign: ${c.id}, invalid_clicks: ${passed}, status: pending)`);
        await wait(700, id);
        mark(4);
        c.frozenUntil = state.step;
        c.status = 'active';
        logLine('event', 'EVENT', `campaign_resumed: ${c.id}`);
        addSaved(cost(blocked), cost(passed));
        addFeed({ at: now(), icon: 'shield-check', tone: 'good', text: `حملهٔ بات به «${c.name}» بسته شد`, why: `${fa(blocked)} کلیک نامعتبر از ${fa(TOTAL)} تا` }, true);
        result([['کلیک بسته‌شده', `${fa(blocked)} از ${fa(TOTAL)}`, 'good'], ['بودجهٔ نجات‌یافته', `${million(cost(blocked))} تومان`, 'good'], ['در انتظار بازگشت', `${fa(roundTo(cost(passed), 1000))} تومان`]]);
      } else {
        mark(2, true);
        addSaved(0, cost(TOTAL));
        logLine('alert', 'ALERT', `spend_spike: ${c.id} ${TOTAL} clicks, 0 joins, shield is off`);
        result([['کلیک بسته‌شده', fa(0), 'bad'], ['بودجهٔ سوخته', `${million(cost(TOTAL))} تومان`, 'bad'], ['عضو جدید', fa(0), 'bad']]);
      }
      after('تلگرام ادز بابت نمایش پول می‌گیرد، نه کلیک. برای همین هزینه با ۳ نمایش به ازای هر کلیک حساب شده است. رد یا قبول اعتبار برگشتی با شبکهٔ تبلیغاتی است.');
      renderAll();
    }
  },
  rate: {
    icon: 'timer', rule: null, title: 'محدودیت تعداد درخواست تلگرام ادز', tag: 'Rate Limit 429', sub: '۴۰ تغییر قیمت هم‌زمان به سقف مجاز API می‌خورد',
    async run(id) {
      const N = 40, RATE = 5, CAP = 10, TICK = .1;
      const kinds = Array.from({ length: N }, (_, i) => (i % 8 === 5 ? 0 : i % 3 === 0 ? 1 : 2));
      const lane = (key, title) => `<div class="lane"><h4>${title}<span id="${key}Info"></span></h4><div class="cells" id="${key}">${'<i></i>'.repeat(N)}</div></div>`;
      visual(`<div class="legend"><span><i style="--c:#0b7a56"></i>انجام شد</span><span><i style="--c:#c22b4d"></i>خطای ۴۲۹</span><span><i style="--c:#8a5f06"></i>در صف یا در انتظار</span></div><div class="lanes">${lane('naive', 'ارسال هم‌زمان، بدون صف')}${lane('queued', 'صف AdMetrics')}</div>
        <p class="muted" style="margin-top:14px">ژتون‌های آماده برای ارسال: <b id="tokenText"></b></p><div class="meter" style="margin-block:6px"><i id="tokenBar" style="transition:none"></i></div>`);
      steps([['۴۰ درخواست در یک لحظه رسید', 'POST ×40 /set-cpm'], ['پاسخ ۴۲۹ آمد؛ صف با فاصلهٔ تصادفی عقب نشست', 'backoff 1s, 2s, 4s + jitter'], ['توقف کمپین‌ها زودتر از تغییر قیمت فرستاده شد', 'priority: pause &gt; lower &gt; raise'], ['همهٔ درخواست‌ها بدون جاافتادن انجام شد', 'queue_depth: 0']]);
      const paint = (key, i, cls, text) => { const el = $(`#${key}`).children[i]; el.className = cls; el.textContent = text; };
      await wait(400, id);
      mark(0);
      const network = Engine.tokenBucket(RATE, CAP);
      let failed = 0;
      for (let i = 0; i < N; i++) { const ok = network.take(0); if (!ok) failed += 1; paint('naive', i, ok ? 'ok' : 'no', ok ? '' : '۴۲۹'); }
      $('#naiveInfo').textContent = `${fa(failed)} درخواست گم شد`;
      logLine('alert', 'ALERT', `http_429: ${failed} of ${N} set-cpm calls rejected (naive mode)`);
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
            paint('queued', job.i, 'no', '۴۲۹');
            mark(1);
            logLine('alert', '429', `Too Many Requests, retry ${job.tries} in ${delay.toFixed(2)}s (full queue kept)`);
            const el = $('#queued').children[job.i];
            setTimeout(() => { if (id === run && el.className === 'no') { el.className = 'wait'; el.textContent = ''; } }, 700 * SPEED);
          }
        }
        if (!pausesDone && !jobs.some(j => j.kind === 0)) { pausesDone = true; mark(2); logLine('event', 'EVENT', 'queue: all pause jobs sent first'); }
        $('#tokenText').textContent = fa(Math.floor(server.level()));
        $('#tokenBar').style.width = `${server.level() / CAP * 100}%`;
        $('#queuedInfo').textContent = `${fa(done)} از ${fa(N)}، زمان ${fa(t, 1)} ثانیه`;
        await wait(70, id);
        t += TICK;
      }
      mark(1); mark(3);
      logLine('event', 'EVENT', `queue_drained: ${done}/${N} in ${t.toFixed(1)}s, retries: ${hits}`);
      result([['انجام‌شده با صف', `${fa(done)} از ${fa(N)}`, 'good'], ['انجام‌شده بدون صف', `${fa(N - failed)} از ${fa(N)}`, 'bad'], ['زمان کل صف', `${fa(t, 1)} ثانیه`]]);
      after('سقف نمونه: ۱۰ درخواست هم‌زمان و ۵ درخواست در ثانیه. همین منطق با Redis و تست خودکار در پوشهٔ server پروژه هست.');
    }
  },
  war: {
    icon: 'swords', rule: 'ceiling', title: 'جنگ مزایده و افزایش ناگهانی رقبا', tag: 'Bid War / High CPM Guard', sub: 'رقیب قیمتش را ۲٫۵ برابر می‌کند تا کانال را بگیرد',
    async run(id, safe) {
      const c = state.campaigns.find(x => x.baseId === 'CMP-882');
      const MIN = 24, max = rules.ceiling.max, base = c.market, start = Math.min(c.target, max);
      const history = { rival: [], ours: [], blind: [] };
      let ours = start, blind = start, cost = 0, blindCost = 0;
      visual(`<div class="canvas"><canvas id="simCanvas" role="img" aria-label="قیمت ما و رقیب در زمان"></canvas></div>`);
      steps(safe
        ? [['رقیب قیمت را ۲٫۵ برابر کرد', `market: ${base.toFixed(2)}€ to ${(base * 2.5).toFixed(2)}€`], ['قیمت ما بالا رفت و پشت سقف مجاز ایستاد', `max_bid: ${max.toFixed(2)}€`], ['بودجه موقتاً به کانال‌های ارزان‌تر رفت', 'reallocate: cpa_first'], ['رقیب خسته شد و قیمت به حالت عادی برگشت', 'bid_war_over']]
        : [['رقیب قیمت را ۲٫۵ برابر کرد', `market: ${base.toFixed(2)}€ to ${(base * 2.5).toFixed(2)}€`], ['سقف خاموش است؛ ربات دنبال رقیب بالا رفت'], ['جنگ تمام شد و پولش از حساب شما رفت']]);
      simChart = new Chart($('#simCanvas'), { type: 'line', data: { labels: [], datasets: [lineSet('رقیب', [], css('--rose'), { stepped: true }), lineSet(safe ? 'قیمت ما' : 'قیمت ما بدون سقف', [], safe ? css('--cyan') : css('--amber'), { cubicInterpolationMode: 'default' })] },
        options: { interaction: hover, animation: false, scales: axes(v => `${fa(v, 1)} €`, {}, { min: 0, suggestedMax: base * 2.9 }), plugins: { legend: { display: true, rtl: true, textDirection: 'rtl', align: 'start', labels: { boxWidth: 16, boxHeight: 2 } }, refLine: safe ? { value: max, label: `سقف مجاز ${fa(max, 2)} یورو` } : {}, tooltip: { callbacks: { label: x => ` ${fa(x.parsed.y, 2)} یورو  ${x.dataset.label}` } } } } });
      for (let m = 0; m < MIN; m++) {
        await wait(230, id);
        const war = m >= 4 && m < 19 ? 2.5 : 1;
        const rival = base * war * (1 + ((m * 7) % 5 - 2) * .012);
        const chase = p => (war > 1 ? Math.min(rival * 1.04, p * 1.18) : Math.max(start, p * .82));
        blind = chase(blind);
        ours = Math.min(max, chase(ours));
        const viewsAt = bid => 60 * bid ** 3 / (bid ** 3 + rival ** 3);
        if (m >= 4 && m < 19) { cost += viewsAt(ours) * ours / 1000; blindCost += viewsAt(blind) * blind / 1000; history.ours.push(viewsAt(ours)); history.blind.push(viewsAt(blind)); }
        simChart.data.labels.push(`دقیقهٔ ${fa(m)}`);
        simChart.data.datasets[0].data.push(rival);
        simChart.data.datasets[1].data.push(safe ? ours : blind);
        simChart.update();
        if (m === 4) { mark(0); logLine('alert', 'ALERT', `bid_war: ${c.handle} market x2.5 (${rival.toFixed(2)}€)`); }
        if (safe && m > 4 && ours === max && !$$('#steps li')[1].className) { mark(1); logLine('event', 'EVENT', `rule_triggered: max_bid_guard ${c.id} held at ${max.toFixed(2)}€`); }
        if (safe && m === 11) { mark(2); logLine('event', 'EVENT', `budget_reallocated: ${c.id} to lower CPA channels`); }
        if (!safe && m > 4 && m < 19) { if (m === 8) mark(1, true); logLine('api', 'POST', `/api/v2/telegram-ads/campaigns/${c.id}/set-cpm (new: ${blind.toFixed(2)}€) chasing`); }
      }
      const add = list => list.reduce((a, b) => a + b, 0);
      const perView = (total, views) => total / views * 1000;
      const oursCpm = perView(cost, add(history.ours)), blindCpm = perView(blindCost, add(history.blind));
      if (safe) {
        mark(1); mark(3);
        logLine('event', 'EVENT', `bid_war_over: ${c.id} back to ${start.toFixed(2)}€`);
        addFeed({ at: now(), icon: 'gauge', tone: 'good', text: `«${c.name}» وارد جنگ قیمت نشد`, why: `سقف ${fa(max, 2)} یورو نگه داشت` }, true);
        result([['خرج در این جنگ', `${fa(roundTo(toman(cost), 1000))} تومان`, 'good'], ['خرج اگر سقف نبود', `${fa(roundTo(toman(blindCost), 1000))} تومان`, 'bad'], ['قیمت هر ۱۰۰۰ نمایش', `${fa(oursCpm, 2)} به‌جای ${fa(blindCpm, 2)} یورو`, 'good']]);
      } else {
        mark(1, true); mark(2, true);
        result([['خرج در این جنگ', `${fa(roundTo(toman(blindCost), 1000))} تومان`, 'bad'], ['خرج با سقف مجاز', `${fa(roundTo(toman(cost), 1000))} تومان`, 'good'], ['قیمت هر ۱۰۰۰ نمایش', `${fa(blindCpm, 2)} یورو`, 'bad']]);
      }
      after('سقف مجاز یعنی مدتی نمایش کمتر در آن کانال، در عوض قیمت هیچ‌وقت از حد مجاز شما رد نمی‌شود. سقف را از بخش قوانین عوض کنید و دوباره اجرا کنید.');
    }
  },
  rebuild: {
    icon: 'copy-plus', rule: 'rebuild', title: 'پایان زودهنگام کمپین و بازسازی خودکار', tag: 'Auto-Rebuild Exhausted Campaign', sub: 'مخاطب کمپین تمام شده و آگهی دیگر دیده نمی‌شود',
    async run(id, safe) {
      const c = state.campaigns.find(x => x.baseId === 'CMP-887');
      const DAYS = 14, oldId = c.id, nextId = `${c.baseId}-R${c.generation + 1}`;
      const audience = c.audience, daily = audience * .15;
      visual(`<div class="legend"><span><i style="--c:var(--cyan)"></i>${safe ? 'کمپین فعلی' : 'کمپین'} <span class="ltr">${oldId}</span></span>${safe ? `<span><i style="--c:var(--green)"></i>نسخهٔ تازه <span class="ltr">${nextId}</span></span>` : ''}</div><div class="canvas"><canvas id="simCanvas" role="img" aria-label="بازدید روزانهٔ کمپین قدیمی و تازه"></canvas></div><p class="muted">مخاطب باقی‌مانده: <b id="leftText"></b></p><div class="meter" style="margin-block:6px"><i id="leftBar" style="width:100%"></i></div>`);
      steps(safe
        ? [['مخاطب باقی‌مانده به زیر ۲۰٪ رسید', `audience_left &lt; 20% on ${oldId}`], ['کانال‌های مشابه بدون هم‌پوشانی انتخاب شد', 'target_bucket: auto-lookalike-b (18 channels)'], ['کپی تازه با همان متن ساخته شد', `POST /campaigns (copy_of: ${oldId})`], ['بودجهٔ مانده منتقل و کمپین قدیمی بایگانی شد', `archive ${oldId}, start ${nextId}`]]
        : [['مخاطب باقی‌مانده به زیر ۲۰٪ رسید'], ['بازسازی خاموش است؛ بازدید هر روز کمتر می‌شود'], ['کمپین بدون خبر خاموش ماند']]);
      simChart = new Chart($('#simCanvas'), { type: 'bar', data: { labels: Array.from({ length: DAYS }, (_, i) => `روز ${fa(i + 1)}`), datasets: [{ label: 'کمپین فعلی', data: [], backgroundColor: css('--cyan'), maxBarThickness: 22, borderWidth: { top: 2 }, borderColor: css('--panel') }, { label: 'نسخهٔ تازه', data: [], backgroundColor: css('--green'), maxBarThickness: 22, borderRadius: { topLeft: 4, topRight: 4 } }] },
        options: { interaction: hover, animation: false, scales: axes(v => fa(v), { stacked: true, grid: { display: false } }, { stacked: true, suggestedMax: daily * 1.15, ticks: { maxTicksLimit: 5, callback: v => fa(v) } }), plugins: { crosshair: { off: true }, tooltip: { callbacks: { label: x => ` ${fa(x.parsed.y)} بازدید  ${x.dataset.label}` } } } } });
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
        $('#leftText').textContent = `${fa(shown * 100)}٪${archived ? ' از مخاطب تازه' : ''}`;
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
        ? [['بازدید در ۱۴ روز', fa(roundTo(total, 100)), 'good'], ['بازدید بدون بازسازی', fa(roundTo(alone, 100)), 'bad'], ['نسخهٔ تازه', `<span class="ltr">${c.id}</span>`, 'good']]
        : [['بازدید در ۱۴ روز', fa(roundTo(alone, 100)), 'bad'], ['بازدید روز آخر', fa(roundTo(simChart.data.datasets[0].data[DAYS - 1], 10)), 'bad'], ['هشدار به شما', 'هیچ', 'bad']]);
      after('در تلگرام ادز کانال‌های هدف بعد از ساخت آگهی قابل ویرایش نیست؛ به همین دلیل راه درست، ساخت آگهی مشابه با هدف تازه است، نه ویرایش قبلی.');
      renderAll();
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
  $('#stage').innerHTML = `<div class="stage-head"><div><h3>${s.title}</h3><p class="muted">${s.sub}</p></div><div class="guard">${s.rule ? `<span>${safe ? 'محافظ روشن' : 'محافظ خاموش'}</span><button type="button" class="switch" role="switch" id="guardBtn" aria-checked="${safe}" aria-label="محافظ این بحران"></button>` : ''}<button class="mini" type="button" id="againBtn">${icon('refresh-cw')}<span>اجرای دوباره</span></button></div></div>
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
  { file: 'rate_limiter', tab: 'صف درخواست‌ها و خطای ۴۲۹', why: 'ارسال هم‌زمان همهٔ تغییر قیمت‌ها حساب را پشت خطای ۴۲۹ نگه می‌دارد. سطل ژتون در Redis بین همهٔ سرورها مشترک است، توقف کمپین جلوتر از بقیه می‌رود و هیچ درخواستی گم نمی‌شود.',
    button: '۴۰ درخواست بفرست', proof: () => { const b = Engine.tokenBucket(5, 10); let ok = 0; for (let i = 0; i < 40; i++) ok += b.take(0) ? 1 : 0; return `کد اشتباه: <b class="bad">${fa(40 - ok)} خطای ۴۲۹</b>. کد اصلاح‌شده: <b class="good">صفر درخواست گم‌شده</b> در حدود ${fa((40 - 10) / 5)} ثانیه.`; } },
  { file: 'fx_guard', tab: 'نرخ یورو', why: 'با نرخ ثابت، CPA کم‌کم غلط می‌شود و کمپین گران ارزان به نظر می‌رسد. نرخ صرافی ۵ دقیقه کش می‌شود و اگر بیش از ۵٪ بپرد، اتوماسیون تا تأیید یک نفر صبر می‌کند.',
    button: 'یک نرخ تازه بفرست', proof: () => { DIFFS[1].n = ((DIFFS[1].n || 0) + 1) % 4; const jump = [.012, .07, -.02, .31][DIFFS[1].n]; const g = Engine.guardRate(Engine.BASE_FX, Engine.BASE_FX * (1 + jump)); return `نرخ تازه: ${fa(Engine.BASE_FX * (1 + jump))} تومان (${jump > 0 ? 'رشد' : 'افت'} ${fa(Math.abs(jump) * 100, 1)}٪). ${g.accepted ? '<b class="good">پذیرفته شد.</b>' : `<b class="bad">قفل شد.</b> نرخ امن ${fa(g.rate)} تومان ماند و هشدار رفت.`}`; } },
  { file: 'tehran_time', tab: 'ساعت و تقویم تهران', why: 'وقتی سرور در اروپا یا روی UTC است، عضویت‌های بعد از نیمه‌شب تهران در گزارش روز قبل می‌نشیند. زمان با منطقهٔ زمانی ذخیره و روز همیشه با ساعت تهران حساب می‌شود.',
    button: 'یک عضویت بامداد بسنج', proof: () => { const at = OPEN_AT + 4.75 * 3600000; const utc = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { timeZone: 'UTC', day: 'numeric', month: 'long' }).format(at); return `عضویت ساعت ${fmtTime(at)} به وقت تهران: سرور UTC آن را <b class="bad">${utc}</b> ثبت می‌کند، کد اصلاح‌شده <b class="good">${fmtDate(at)}</b>.`; } }
];
const escapeHtml = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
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
  $('#diff').innerHTML = `<p class="diff-why">${d.why}</p><div class="proof"><button class="btn" type="button" id="proofBtn">${d.button}</button><p id="proof" aria-live="polite" class="muted">نتیجهٔ همین منطق را زنده ببینید.</p></div>
    <div class="diff-cols"><div class="code wrong"><h4><span class="bad">${icon('circle-x')}</span>کد اشتباه</h4><pre tabindex="0">${paintCode(CODE[d.file].bad)}</pre></div><div class="code right"><h4><span class="good">${icon('circle-check')}</span>کد اصلاح‌شده <span class="muted ltr">server/${d.file}.py</span></h4><pre tabindex="0">${paintCode(CODE[d.file].good)}</pre></div></div>`;
  $('#proofBtn').addEventListener('click', () => { $('#proof').className = ''; $('#proof').innerHTML = d.proof(); });
}
$('#diffSeg').innerHTML = DIFFS.map((d, i) => `<button type="button" data-i="${i}" aria-pressed="${!i}">${d.tab}</button>`).join('');
$('#diffSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) showDiff(Number(b.dataset.i)); });

/* ---------- dialogs and tabs ---------- */
const tabs = $$('[role=tab]');
function openTab(id) {
  tabs.forEach(t => {
    const on = t.id === id;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
    $(`#${t.getAttribute('aria-controls')}`).hidden = !on;
  });
  if (id === 'tab-log') drawLog();
}
tabs.forEach(t => t.addEventListener('click', () => openTab(t.id)));
$('.tabs').addEventListener('keydown', e => {
  const move = { ArrowLeft: 1, ArrowRight: -1 }[e.key];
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
  ['.kpis', 'وضعیت در یک نگاه', 'بودجه، هزینهٔ هر عضو و پولی که از بات نجات پیدا کرده. بازهٔ زمانی بالای کارت‌ها همهٔ عددها را عوض می‌کند.'],
  ['.feed-panel', 'ربات دلیل می‌آورد', 'هر تغییر قیمت یا توقف، با علت و ساعت ثبت می‌شود. بالای صفحه می‌توانید ساعت را به نیمه‌شب ببرید و قانون شبانه را زنده ببینید.'],
  ['#bidder', 'قیمت را خودتان جابه‌جا کنید', 'با کشیدن نوار، بازدید روزانه و هزینهٔ هر عضو قبل از خرج‌کردن پیش‌بینی می‌شود.'],
  ['.rules-split', 'قانون را قبل از اجرا آزمایش کنید', 'هر قانون را خاموش یا عوض کنید تا اثرش روی ۷ روز گذشته حساب شود. قانون تازه هم می‌توانید بسازید.'],
  ['.fab', 'بحران بسازید', 'از این کنسول حملهٔ بات، خطای ۴۲۹، جنگ قیمت و پایان مخاطب را اجرا کنید و ببینید با محافظ خاموش چه می‌شود.']
];
let tourAt = -1;
function tourGo(i) {
  $$('.spot').forEach(el => el.classList.remove('spot'));
  tourAt = i;
  $('#tour').hidden = i < 0 || i >= TOUR.length;
  if ($('#tour').hidden) { tourAt = -1; $('#tourBtn').focus({ preventScroll: true }); return; }
  const [target, title, text] = TOUR[i];
  $('#tourStep').textContent = `${fa(i + 1)} از ${fa(TOUR.length)}`;
  $('#tourTitle').textContent = title;
  $('#tourText').textContent = text;
  $('#tourNext').textContent = i === TOUR.length - 1 ? 'باز کردن کنسول' : 'بعدی';
  $(target).classList.add('spot');
  if (target !== '.fab') $(target).scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: innerHeight < 900 ? 'start' : 'center' });
  $('#tourNext').focus({ preventScroll: true });
}
$('#tourBtn').addEventListener('click', () => tourGo(0));
$('#tourNext').addEventListener('click', () => { const last = tourAt === TOUR.length - 1; tourGo(tourAt + 1); if (last) openConsole('bots'); });
$('#tourEnd').addEventListener('click', () => tourGo(-1));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && tourAt >= 0) tourGo(-1); });

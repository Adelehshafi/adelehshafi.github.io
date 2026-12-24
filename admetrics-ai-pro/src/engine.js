/*
 * AdMetrics AI Pro: auction and automation engine.
 * Pure logic, no DOM. One step = 15 minutes. Noise is derived from the campaign and the step
 * number, so the same rules always give the same week. That is what makes the backtest fair.
 */
const Engine = (() => {
  const STEPS_PER_DAY = 96;
  const HISTORY = 7 * STEPS_PER_DAY;
  const START_HOUR = 20;             // the demo opens at 20:00 in the account's time zone
  const TARGET_CPA = 83000;          // toman
  const WEEK_BUDGET = 240000000;     // toman
  const BASE_FX = 311830;            // toman per euro, sample rate
  const MIN_BID = 0.3;
  const MAX_BID = 3;

  /* The page has T from lang.js; the tests load this file alone and get English. */
  const say = typeof T === 'function' ? T : en => en;

  const CATEGORIES = { finance: say('Finance', 'مالی'), tech: say('Tech', 'فناوری'), auto: say('Auto', 'خودرو'), news: say('News', 'اخبار') };

  /* bid and market in euro per 1000 views; inv = views per step on offer; cr = joins per view;
     turn = the step where a channel burns out */
  const CAMPAIGNS = [
    { id: 'CMP-881', platform: 'google', name: say('Market Analysis Sign-Ups', 'عضوگیری تحلیل بازار'), channel: say('Active investors, 30+', 'اقتصاد روز'), handle: say('google/investors-30', '@eghtesad_rooz_demo'), cat: 'finance', bid: 1.90, market: 1.15, inv: 170, cr: .0066, ctr: .049, value: 262000, bot: .13, audience: 61000, share: 1.15 },
    { id: 'CMP-882', platform: 'meta', name: say('Investing Webinar', 'وبینار سرمایه‌گذاری'), channel: say('Stock news readers', 'بورس‌نامه'), handle: say('meta/stock-readers', '@boors_name_demo'), cat: 'finance', bid: 2.20, market: 1.40, inv: 130, cr: .0071, ctr: .052, value: 291000, bot: .11, audience: 52000, share: 1.0 },
    { id: 'CMP-883', platform: 'tiktok', name: say('Crypto Newsletter', 'خبرنامهٔ رمزارز'), channel: say('Crypto interest', 'خبر رمزارز'), handle: say('tiktok/crypto-interest', '@crypto_news_demo'), cat: 'finance', bid: 1.90, market: 1.30, inv: 230, cr: .0062, ctr: .061, value: 148000, bot: .24, audience: 48000, share: .8, turn: { step: 520, cr: .0013 } },
    { id: 'CMP-884', platform: 'meta', name: say('AI Course', 'دورهٔ هوش مصنوعی'), channel: say('Software professionals', 'فناوری‌نگار'), handle: say('meta/software-pros', '@fanavari_negar_demo'), cat: 'tech', bid: 1.80, market: 1.05, inv: 120, cr: .0118, ctr: .068, value: 246000, bot: .08, audience: 21000, share: .55 },
    { id: 'CMP-885', platform: 'google', name: say('Cloud Service Launch', 'معرفی سرویس ابری'), channel: say('Backend developers', 'کدنویس'), handle: say('google/backend-devs', '@code_nevis_demo'), cat: 'tech', bid: 2.10, market: 1.25, inv: 125, cr: .0068, ctr: .047, value: 252000, bot: .10, audience: 47000, share: .9 },
    { id: 'CMP-886', platform: 'tiktok', name: say('Gadget of the Month', 'فروش گجت ماه'), channel: say('Gadget fans, 18 to 34', 'گجت‌لند'), handle: say('tiktok/gadget-fans', '@gadget_land_demo'), cat: 'tech', bid: 1.75, market: 1.10, inv: 165, cr: .0055, ctr: .043, value: 176000, bot: .16, audience: 66000, share: .9 },
    { id: 'CMP-887', platform: 'google', name: say('Car Price Alerts', 'قیمت روز خودرو'), channel: say('In-market car buyers', 'بازار خودرو'), handle: say('google/car-buyers', '@bazar_khodro_demo'), cat: 'auto', bid: 1.70, market: .95, inv: 135, cr: .0110, ctr: .059, value: 231000, bot: .09, audience: 98000, share: .6 },
    { id: 'CMP-888', platform: 'meta', name: say('On-Site Car Inspection', 'کارشناسی خودرو در محل'), channel: say('Used-car shoppers', 'فنی خودرو'), handle: say('meta/used-car-shoppers', '@fanni_khodro_demo'), cat: 'auto', bid: 1.85, market: 1.10, inv: 120, cr: .0064, ctr: .044, value: 214000, bot: .10, audience: 45000, share: .85 },
    { id: 'CMP-889', platform: 'meta', name: say('Online Car Insurance', 'بیمهٔ آنلاین خودرو'), channel: say('Drivers, 25 to 54', 'رانندگان ایران'), handle: say('meta/drivers-25-54', '@ranandegan_demo'), cat: 'auto', bid: 1.80, market: 1.12, inv: 150, cr: .0057, ctr: .038, value: 238000, bot: .14, audience: 58000, share: .9 },
    { id: 'CMP-890', platform: 'telegram', name: say('Morning Newsletter', 'خبرنامهٔ صبحگاهی'), channel: say('Daily news readers', 'خبر امروز'), handle: say('telegram/daily-news', '@khabar_emrooz_demo'), cat: 'news', bid: 1.60, market: .98, inv: 260, cr: .0063, ctr: .036, value: 108000, bot: .19, audience: 90000, share: 1.2 },
    { id: 'CMP-891', platform: 'tiktok', name: say('Weekly Podcast', 'پادکست هفتگی'), channel: say('Podcast listeners', 'تیتر یک'), handle: say('tiktok/podcast-listeners', '@titr_yek_demo'), cat: 'news', bid: 1.70, market: 1.04, inv: 190, cr: .0056, ctr: .041, value: 143000, bot: .15, audience: 84000, share: 1.0 },
    { id: 'CMP-892', platform: 'telegram', name: say('Weather App', 'اپلیکیشن هواشناسی'), channel: say('Commuters', 'شهر خبر'), handle: say('telegram/commuters', '@shahr_khabar_demo'), cat: 'news', bid: 1.50, market: .92, inv: 180, cr: .0052, ctr: .039, value: 128000, bot: .17, audience: 78000, share: .85 }
  ];
  const SHARE_SUM = CAMPAIGNS.reduce((sum, c) => sum + c.share, 0);

  /* calibration of the sample account */
  const K = { views: 0.7110291533365891, clicks: 1.027324226049622, joins: 1.168783754886487, value: 1.0791999809398214, bots: 1.4969028320679565 };

  const RULES = {
    night: { on: true, from: 0, to: 7, cut: 35 },
    burnout: { on: true, views: 1000, joins: 3 },
    scale: { on: true, cpa: 50000, boost: 50 },
    shield: { on: true },
    ceiling: { on: true, max: 2.1 },
    rebuild: { on: true, frequency: 1 },
    custom: []
  };
  const cloneRules = rules => JSON.parse(JSON.stringify(rules));

  function noise(seed, step, spread) {
    let x = Math.imul(seed + 101, 374761393) + Math.imul(step + 7, 668265263) | 0;
    x = Math.imul(x ^ (x >>> 13), 1274126177);
    x = (x ^ (x >>> 16)) >>> 0;
    return 1 - spread + (x / 4294967296) * spread * 2;
  }

  const hourOf = step => (((START_HOUR * 4 - HISTORY + step) % STEPS_PER_DAY) + STEPS_PER_DAY) % STEPS_PER_DAY / 4;
  const activity = h => .22 + .55 * Math.exp(-((h - 13) ** 2) / 14) + 1.05 * Math.exp(-((h - 21.5) ** 2) / 9) + .5 * Math.exp(-((h + 2.5) ** 2) / 9);
  const quality = h => (h < 7 ? .5 : h < 10 ? .93 : h > 18 ? 1.08 : 1);
  const pressure = h => (h < 7 ? .82 : h > 18 ? 1.1 : 1);
  const inNight = (rule, h) => (rule.from <= rule.to ? h >= rule.from && h < rule.to : h >= rule.from || h < rule.to);

  function createCampaign(spec, index) {
    return {
      ...spec, index, baseId: spec.id, generation: 1, target: spec.bid, auto: true,
      status: 'active', note: '', changedAt: -99, frozenUntil: -1, war: 1, warUntil: -1,
      budget: WEEK_BUDGET / 7 * spec.share / SHARE_SUM, baseBudget: WEEK_BUDGET / 7 * spec.share / SHARE_SUM,
      spentToday: 0, scaledToday: false, seen: 0, window: { views: 0, joins: 0 }, cooldown: {},
      avg: { views: 0, clicks: 0, joins: 0, spend: 0, value: 0, fairJoins: 0 }, history: []
    };
  }

  const createState = () => ({ step: 0, fx: BASE_FX, campaigns: CAMPAIGNS.map(createCampaign), totals: [], events: [] });

  /* What the campaign would really bid now, after the active rules. */
  function effectiveBid(c, rules, hour) {
    let bid = c.target;
    if (rules.night.on && inNight(rules.night, hour)) bid *= 1 - rules.night.cut / 100;
    if (rules.ceiling.on) bid = Math.min(bid, rules.ceiling.max);
    return Math.max(.1, bid);
  }

  /* Expected result of one step for a bid, before budget limits. */
  function auction(c, bid, hour, step, war = 1) {
    const market = c.market * pressure(hour) * war;
    const win = bid ** 3 / (bid ** 3 + market ** 3);
    const frequency = c.seen / c.audience;
    const freshness = 1 / (1 + .22 * frequency ** 2);
    const views = c.inv * activity(hour) * win * K.views;
    const rate = c.turn && c.generation === 1 && step >= c.turn.step ? c.turn.cr : c.cr;
    return { win, views, clicks: views * c.ctr * K.clicks, joins: views * rate * quality(hour) * freshness * K.joins };
  }

  const metric = {
    cpa: a => (a.joins > 0 ? a.spend / a.joins : Infinity),
    ctr: a => (a.views > 0 ? a.clicks / a.views * 100 : 0),
    joinRate: a => (a.views > 0 ? a.joins / a.views * 100 : 0),
    cpm: a => (a.views > 0 ? a.spend / a.views * 1000 : 0),
    roas: a => (a.spend > 0 ? a.value / a.spend : 0)
  };

  function rebuild(state, c) {
    c.generation += 1;
    c.id = `${c.baseId}-R${c.generation}`;
    c.seen = 0;
    c.window = { views: 0, joins: 0 };
    c.changedAt = state.step;
    c.status = 'optimizing';
    c.note = say('New copy with a fresh audience', 'نسخهٔ تازه با مخاطب جدید');
    state.events.push({ type: 'rebuild', campaign: c.id, from: c.baseId, name: c.name });
  }

  function pause(state, c, note, detail) {
    c.status = 'paused';
    c.note = note;
    state.events.push({ type: 'pause', campaign: c.id, name: c.name, handle: c.handle, note, ...detail });
  }

  function setTarget(state, c, next, reason, max) {
    const old = c.target;
    c.target = Math.min(max, Math.max(MIN_BID, next));
    if (Math.abs(c.target - old) < .004) return;
    c.changedAt = state.step;
    state.events.push({ type: 'bid', campaign: c.id, name: c.name, old, next: c.target, reason });
  }

  function applyCustom(state, c, rules, max) {
    for (const rule of rules.custom) {
      if (!rule.on || c.avg.views < rule.views || state.step < (c.cooldown[rule.id] || 0)) continue;
      const value = metric[rule.metric](c.avg);
      if (rule.op === 'gt' ? value <= rule.value : value >= rule.value) continue;
      c.cooldown[rule.id] = state.step + 24;
      const reason = say('Your rule', 'قانون شما');
      if (rule.action === 'pause') { pause(state, c, reason, { cpa: metric.cpa(c.avg) }); return; }
      if (rule.action === 'budget') {
        c.budget = Math.min(c.baseBudget * 2.25, c.budget * (1 + rule.amount / 100));
        state.events.push({ type: 'budget', campaign: c.id, name: c.name, budget: c.budget, reason });
      } else {
        setTarget(state, c, c.target * (1 + (rule.action === 'raise' ? 1 : -1) * rule.amount / 100), reason, max);
      }
    }
  }

  function advance(state, rules) {
    const hour = hourOf(state.step);
    const total = { views: 0, clicks: 0, joins: 0, spend: 0, value: 0, saved: 0, bots: 0 };
    if (hour === 0) state.campaigns.forEach(c => { c.spentToday = 0; c.scaledToday = false; });
    if (rules.night.on && hour === rules.night.from) state.events.push({ type: 'night', on: true, cut: rules.night.cut });
    if (rules.night.on && hour === rules.night.to) state.events.push({ type: 'night', on: false, cut: rules.night.cut });

    for (const c of state.campaigns) {
      const row = { views: 0, clicks: 0, joins: 0, spend: 0, value: 0, saved: 0, bots: 0, bid: 0 };
      const max = rules.ceiling.on ? rules.ceiling.max : MAX_BID;
      if (c.status !== 'paused' && state.step >= c.frozenUntil) {
        const bid = effectiveBid(c, rules, hour);
        const war = state.step < c.warUntil ? c.war : 1;
        const hit = auction(c, bid, hour, state.step, war);
        const wobble = noise(c.index, state.step, .16);
        const price = bid / 1000 * state.fx;
        const botViews = hit.views * wobble * c.bot * K.bots * (hour < 7 ? 1.5 : 1);
        const paidBots = rules.shield.on ? botViews * .06 : botViews;
        const left = Math.max(0, c.budget - c.spentToday);
        const wanted = (hit.views * wobble + paidBots) * price;
        const fill = wanted > 0 ? Math.min(1, left / wanted) : 0;
        row.bid = bid;
        row.views = hit.views * wobble * fill;
        row.clicks = hit.clicks * wobble * noise(c.index + 40, state.step, .12) * fill;
        row.joins = hit.joins * wobble * noise(c.index + 80, state.step, .2) * fill;
        row.bots = paidBots * price * fill;
        row.spend = wanted * fill;
        row.value = row.joins * c.value * K.value;
        row.saved = (botViews - paidBots) * price * fill;
        c.spentToday += row.spend;
        c.seen += row.views;

        /* fairJoins removes the hour-of-day effect, so quiet hours do not mislead the autopilot */
        const fair = { ...row, fairJoins: row.joins / quality(hour) };
        for (const key in c.avg) c.avg[key] = c.avg[key] * .972 + fair[key];
        c.window.views += row.views;
        c.window.joins += row.joins;

        if (c.window.views >= rules.burnout.views) {
          if (rules.burnout.on && c.window.joins < rules.burnout.joins) {
            pause(state, c, say('Low return', 'بازدهی پایین'), { views: c.window.views, joins: c.window.joins, cpa: metric.cpa(c.avg) });
          }
          c.window = { views: 0, joins: 0 };
        }
        if (c.status !== 'paused') applyCustom(state, c, rules, max);
        if (c.status !== 'paused') {
          const cpa = metric.cpa(c.avg);
          const fairCpa = c.avg.fairJoins > 0 ? c.avg.spend / c.avg.fairJoins : Infinity;
          const warm = c.avg.views > 300;
          if (c.auto && warm && hour % .5 === 0) {
            if (fairCpa > TARGET_CPA * .95) setTarget(state, c, Math.max(c.market * .6, c.target * .97), say('CPA above target', 'CPA بالاتر از هدف'), max);
            else if (fairCpa < TARGET_CPA * .82 && hit.win < .72 && fill === 1) setTarget(state, c, c.target * 1.02, say('Low CPA with room to grow', 'CPA پایین و جا برای رشد'), max);
          }
          if (rules.scale.on && warm && !c.scaledToday && cpa < rules.scale.cpa && c.budget < c.baseBudget * 2.2) {
            c.budget = Math.min(c.baseBudget * 2.25, c.budget * (1 + rules.scale.boost / 100));
            c.scaledToday = true;
            state.events.push({ type: 'budget', campaign: c.id, name: c.name, budget: c.budget, cpa, reason: say('Winning campaign', 'کمپین برنده') });
          }
          if (rules.rebuild.on && c.seen > c.audience * rules.rebuild.frequency) rebuild(state, c);
          c.status = state.step - c.changedAt < 8 ? 'optimizing' : 'active';
        }
      } else if (c.status !== 'paused') {
        c.status = 'frozen';
      }
      c.history.push(row);
      if (c.history.length > HISTORY) c.history.shift();
      for (const key in total) total[key] += row[key];
    }
    state.totals.push({ ...total, step: state.step });
    if (state.totals.length > HISTORY) state.totals.shift();
    for (const event of state.events) if (event.step === undefined) event.step = state.step;
    state.step += 1;
    return state;
  }

  /* autopilot = false gives the manual baseline: fixed bids that nobody touches for a week. */
  function runWeek(rules, autopilot = true) {
    const state = createState();
    state.campaigns.forEach(c => { c.auto = autopilot; });
    for (let i = 0; i < HISTORY; i++) advance(state, rules);
    return state;
  }

  const KEYS = ['views', 'clicks', 'joins', 'spend', 'value', 'saved', 'bots'];
  function sum(rows) {
    const out = Object.fromEntries(KEYS.map(k => [k, 0]));
    for (const row of rows) for (const k of KEYS) out[k] += row[k];
    return out;
  }

  /* 24-hour outlook for one campaign at a given bid, limited by its daily budget. */
  function forecast(state, c, bid, rules) {
    let views = 0, joins = 0, spend = 0, win = 0;
    for (let i = 0; i < STEPS_PER_DAY; i++) {
      const hour = hourOf(state.step + i);
      const price = effectiveBid({ ...c, target: bid }, rules, hour);
      const hit = auction(c, price, hour, state.step + i);
      const cost = hit.views * price / 1000 * state.fx;
      const fill = cost > 0 ? Math.min(1, Math.max(0, c.budget - spend) / cost) : 0;
      views += hit.views * fill; joins += hit.joins * fill; spend += cost * fill; win += hit.win / STEPS_PER_DAY;
    }
    return { views, joins, spend, win, cpa: joins ? spend / joins : 0 };
  }

  /* Token bucket used by the rate-limit scenario and the live proof in the code tab. */
  function tokenBucket(rate, capacity) {
    let tokens = capacity, last = 0;
    return {
      take(now) {
        tokens = Math.min(capacity, tokens + (now - last) * rate);
        last = now;
        if (tokens < 1) return false;
        tokens -= 1;
        return true;
      },
      level: () => tokens
    };
  }

  /* Exchange-rate guard: a move above the limit keeps the last safe rate. */
  function guardRate(current, incoming, limit = .05) {
    const change = (incoming - current) / current;
    const accepted = Math.abs(change) <= limit;
    return { accepted, change, rate: accepted ? incoming : current };
  }

  return { STEPS_PER_DAY, HISTORY, START_HOUR, TARGET_CPA, WEEK_BUDGET, BASE_FX, MIN_BID, MAX_BID, CATEGORIES, CAMPAIGNS, RULES, K,
    cloneRules, hourOf, createState, advance, runWeek, sum, metric, forecast, auction, effectiveBid, rebuild, pause, setTarget, tokenBucket, guardRate };
})();
if (typeof module !== 'undefined') module.exports = Engine;

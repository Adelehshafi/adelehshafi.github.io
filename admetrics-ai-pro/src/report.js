/* ---------- weekly report ---------- */
function reportData() {
  const total = Engine.sum(state.totals);
  const cats = Object.entries(Engine.CATEGORIES).map(([key, name]) => ({ name, spend: state.campaigns.filter(c => c.cat === key).reduce((s, c) => s + Engine.sum(c.history).spend, 0) })).sort((a, b) => b.spend - a.spend);
  const channels = state.campaigns.map(c => ({ c, s: Engine.sum(c.history) })).sort((a, b) => b.s.value / b.s.spend - a.s.value / a.s.spend);
  const cpa = total.spend / total.joins, roas = total.value / total.spend, botShare = total.bots / total.spend * 100;
  const paused = state.campaigns.filter(c => c.status === 'paused');
  const hand = Engine.sum(manual.totals);
  const best = channels[0].c;
  return {
    from: fmtDate(timeOf(state.totals[0].step)), to: fmtFull(now()), total, cats, channels, cpa, roas, hand,
    kpis: [[T('Total spend', 'کل هزینه'), `${million(total.spend)}${UNIT}`], [T('Value created', 'ارزش ایجادشده'), `${million(total.value)}${UNIT}`], [T('Return on investment', 'بازگشت سرمایه (ROI)'), `${num((roas - 1) * 100)}${PCT}`], [T('Cost per sign-up', 'هزینهٔ هر عضو'), `${amount(cpa, 100)}${UNIT}`]],
    checks: [
      [cpa <= Engine.TARGET_CPA, T(`Cost per sign-up is ${amount(cpa)}; the target is ${amount(Engine.TARGET_CPA)}`, `هزینهٔ هر عضو ${amount(cpa, 100)}${UNIT}، هدف ${amount(Engine.TARGET_CPA)}${UNIT}`)],
      [botShare < 3, T(`${num(botShare, 1)}% of spend went to bots; the limit is ${num(3)}%`, `سهم خرج روی بات ${num(botShare, 1)}${PCT}، حد مجاز ${num(3)}${PCT}`)],
      [total.spend <= Engine.WEEK_BUDGET, T(`${num(total.spend / Engine.WEEK_BUDGET * 100)}% of the weekly budget has been spent`, `${num(total.spend / Engine.WEEK_BUDGET * 100)}${PCT} از بودجهٔ هفته خرج شده است`)],
      [paused.length === 0, paused.length ? T(`Paused campaign${paused.length > 1 ? 's' : ''}: ${paused.map(c => c.name).join(T(', ', '، '))}`, `کمپین متوقف: ${paused.map(c => c.name).join(T(', ', '، '))}`) : T('No campaigns are paused', 'هیچ کمپینی متوقف نیست')]
    ],
    advice: [T(`There is room to raise the budget for “${best.name}.” The week’s best return came from the ${best.channel} ad set.`, `بودجهٔ «${best.name}» جای رشد دارد؛ بالاترین بازدهی هفته از کانال ${best.channel} آمده است.`), paused.length ? T(`For “${paused[0].name},” test new text and a new audience instead of turning it back on.`, `برای «${paused[0].name}» به‌جای روشن‌کردن دوباره، متن و کانال تازه آزمایش شود.`) : T('Keep the current rules for another week, then review them again.', 'قوانین فعلی را یک هفتهٔ دیگر نگه دارید و دوباره بسنجید.'), versusLine(total, hand)]
  };
}
const REPORT_NOTE = T('Demo report with simulated data', 'گزارش نمایشی با دادهٔ شبیه‌سازی‌شده');

function openReport() {
  const r = reportData(), top = r.cats[0].spend;
  $('#paper').innerHTML = `<div class="p-head"><div>${T(`<h3>Weekly Ads Report</h3>`, `<h3>گزارش هفتگی تبلیغات تلگرام</h3>`)}${T(`<p class="dim">${r.from} to ${r.to}</p>`, `<p class="dim">از ${r.from} تا ${r.to}</p>`)}</div><p class="dim ltr">AdMetrics AI Pro</p></div>
    <dl class="p-kpi">${r.kpis.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    ${T(`<h4>Campaign health</h4>`, `<h4>سلامت کمپین‌ها</h4>`)}<ul class="p-check">${r.checks.map(([ok, text]) => `<li><span class="${ok ? 'good' : 'warn'}">${icon(ok ? 'circle-check' : 'triangle-alert')}</span><span>${text}</span></li>`).join('')}</ul>
    ${T(`<h4>Spend by category</h4>`, `<h4>هزینه به تفکیک دسته</h4>`)}${r.cats.map(c => `<div class="p-bar"><span>${c.name}</span><div><i style="width:${c.spend / top * 60}%"></i><span>${million(c.spend)} (${num(c.spend / r.total.spend * 100)}${PCT})</span></div></div>`).join('')}
    ${T(`<h4>Top five ad sets</h4>`, `<h4>پنج کانال برتر</h4>`)}<table><thead><tr>${T(`<th>Ad set</th><th>Spend</th><th>Sign-ups</th>`, `<th>کانال</th><th>هزینه</th><th>عضو</th>`)}<th>CPA</th><th>ROAS</th></tr></thead><tbody>${r.channels.slice(0, 5).map(({ c, s }) => `<tr><td>${c.channel}</td><td>${million(s.spend)}</td><td>${num(s.joins)}</td><td>${amount(s.spend / s.joins, 100)}</td><td><span class="ltr">${num(s.value / s.spend, 1)}×</span></td></tr>`).join('')}</tbody></table>
    ${T(`<h4>Suggestions for next week</h4>`, `<h4>پیشنهاد برای هفتهٔ بعد</h4>`)}<ul>${r.advice.map(a => `<li>${a}</li>`).join('')}</ul>
    <p class="dim" style="margin-top:22px">${REPORT_NOTE}</p>`;
  $('#report').showModal();
  $('.paper-wrap').scrollTop = 0;
}
$('#printBtn').addEventListener('click', () => window.print());

/* The PDF is drawn on a canvas, so the browser shapes the Persian text and no PDF library is needed.
   Positions are measured for Persian, from the right; the English page mirrors them. */
async function reportCanvas() {
  await Promise.all([400, 700, 800].map(w => document.fonts.load(`${w} 20px ${FONT}`, T('Report 123 AdMetrics', 'گزارش ۱۲۳ AdMetrics'))));
  const r = reportData(), S = 2, W = 794, H = 1123, M = 52, R = W - M;
  const X = x => (isFa ? x : W - x);
  const canvas = Object.assign(document.createElement('canvas'), { width: W * S, height: H * S });
  const g = canvas.getContext('2d');
  g.scale(S, S);
  g.fillStyle = '#fff';
  g.fillRect(0, 0, W, H);
  const text = (value, x, y, { size = 13.5, weight = 400, color = '#14191d', align = T('left', 'right'), dir = T('ltr', 'rtl') } = {}) => { g.font = `${weight} ${size}px ${FONT}`; g.fillStyle = color; g.textAlign = align; g.direction = dir; g.fillText(value, X(x), y); };
  const rule = (y, color = '#dde3e6', h = 1) => { g.fillStyle = color; g.fillRect(M, y, W - 2 * M, h); };
  const dim = { color: '#56636c', size: 12.5 };
  const wrap = (value, x, y, width) => {
    g.font = `400 13.5px ${FONT}`;
    let line = '';
    for (const word of value.split(' ')) {
      if (g.measureText(`${line} ${word}`).width > width) { text(line, x, y); y += 23; line = word; } else line = line ? `${line} ${word}` : word;
    }
    text(line, x, y);
    return y + 26;
  };
  text(T('Weekly Ads Report', 'گزارش هفتگی تبلیغات تلگرام'), R, 74, { size: 23, weight: 800 });
  text(T(`${r.from} to ${r.to}`, `از ${r.from} تا ${r.to}`), R, 100, dim);
  text('AdMetrics AI Pro', M, 100, { ...dim, align: T('right', 'left'), dir: 'ltr' });
  rule(114, '#14191d', 2);
  r.kpis.forEach(([k, v], i) => { const x = R - i * 174; text(k, x, 148, dim); text(v, x, 176, { size: 17.5, weight: 700 }); });
  let y = 222;
  const head = title => { text(title, R, y, { size: 15.5, weight: 700 }); y += 28; };
  head(T('Campaign health', 'سلامت کمپین‌ها'));
  for (const [ok, label] of r.checks) {
    const color = ok ? '#08744f' : '#8f5a00';
    g.strokeStyle = color; g.lineWidth = 1.8; g.beginPath(); const cx = X(R - 7); g.arc(cx, y - 5, 7, 0, 7);
    if (ok) { g.moveTo(cx - 3.5, y - 5); g.lineTo(cx - 1, y - 2.5); g.lineTo(cx + 3.5, y - 7.5); } else { g.moveTo(cx, y - 9); g.lineTo(cx, y - 4.5); g.moveTo(cx, y - 2.2); g.lineTo(cx, y - 1.6); }
    g.stroke();
    text(label, R - 24, y);
    rule(y + 9);
    y += 29;
  }
  y += 16;
  head(T('Spend by category', 'هزینه به تفکیک دسته'));
  for (const c of r.cats) {
    const w = c.spend / r.cats[0].spend * 400;
    text(c.name, R, y);
    g.fillStyle = '#0b7f99'; g.beginPath(); g.roundRect(isFa ? R - 74 - w : M + 74, y - 12, w, 14, T([0, 4, 4, 0], [4, 0, 0, 4])); g.fill();
    text(`${million(c.spend)} (${num(c.spend / r.total.spend * 100)}${PCT})`, R - 84 - w, y);
    y += 26;
  }
  y += 18;
  head(T('Top five ad sets', 'پنج کانال برتر'));
  const cols = [R, R - 230, R - 370, R - 470, R - 600];
  [T('Ad set', 'کانال'), T('Spend', 'هزینه'), T('Sign-ups', 'عضو'), 'CPA', 'ROAS'].forEach((h, i) => text(h, cols[i], y, dim));
  rule(y + 9);
  y += 28;
  for (const { c, s } of r.channels.slice(0, 5)) {
    [c.channel, million(s.spend), num(s.joins), amount(s.spend / s.joins, 100), T(`${num(s.value / s.spend, 1)}×`, `${num(s.value / s.spend, 1)} برابر`)].forEach((v, i) => text(v, cols[i], y));
    rule(y + 9);
    y += 28;
  }
  y += 18;
  head(T('Suggestions for next week', 'پیشنهاد برای هفتهٔ بعد'));
  for (const line of r.advice) { g.fillStyle = '#14191d'; g.beginPath(); g.arc(X(R - 4), y - 5, 2.4, 0, 7); g.fill(); y = wrap(line, R - 18, y, W - 2 * M - 20); }
  text(REPORT_NOTE, R, H - 44, dim);
  return canvas;
}
function pdfFromJpeg(jpeg, width, height) {
  const encoder = new TextEncoder(), parts = [], offsets = [];
  let size = 0;
  const put = data => { const bytes = typeof data === 'string' ? encoder.encode(data) : data; parts.push(bytes); size += bytes.length; };
  const object = (n, body) => { offsets[n] = size; put(`${n} 0 obj\n`); body.forEach(put); put('\nendobj\n'); };
  const draw = 'q 595.28 0 0 841.89 0 0 cm /Page1 Do Q';
  put('%PDF-1.4\n');
  object(1, ['<< /Type /Catalog /Pages 2 0 R >>']);
  object(2, ['<< /Type /Pages /Kids [3 0 R] /Count 1 >>']);
  object(3, ['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Page1 4 0 R >> >> /Contents 5 0 R >>']);
  object(4, [`<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`, jpeg, '\nendstream']);
  object(5, [`<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`]);
  const xref = size;
  put(`xref\n0 6\n0000000000 65535 f \n${offsets.slice(1).map(o => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return parts;
}
$('#pdfBtn').addEventListener('click', async () => {
  const canvas = await reportCanvas();
  const binary = atob(canvas.toDataURL('image/jpeg', .93).split(',')[1]);
  download(T('admetrics-weekly-report-en.pdf', 'admetrics-weekly-report.pdf'), pdfFromJpeg(Uint8Array.from(binary, ch => ch.charCodeAt(0)), canvas.width, canvas.height), 'application/pdf');
  toast(T('PDF downloaded.', 'فایل PDF دانلود شد.'));
});
$('#csvBtn').addEventListener('click', () => {
  const rows = [[T('ID', 'کد'), T('Campaign', 'کمپین'), T('Ad set', 'کانال'), ...T(['Platform'], []), T('Category', 'دسته'), T('Spend (USD)', 'هزینه (تومان)'), T('Views', 'نمایش'), T('Clicks', 'کلیک'), T('Sign-ups', 'عضو'), 'CPA', 'ROAS'], ...reportData().channels.map(({ c, s }) => [c.id, c.name, c.channel, ...T([platformOf(c)], []), Engine.CATEGORIES[c.cat], T((s.spend / TOMAN_PER_USD).toFixed(2), Math.round(s.spend)), Math.round(s.views), Math.round(s.clicks), Math.round(s.joins), T((s.spend / s.joins / TOMAN_PER_USD).toFixed(2), Math.round(s.spend / s.joins)), (s.value / s.spend).toFixed(2)])];
  download(T('admetrics-weekly-report-en.csv', 'admetrics-weekly-report.csv'), ['\ufeff', rows.map(r => r.map(csvCell).join(',')).join('\r\n')], 'text/csv');
  toast(T('CSV downloaded. You can open it in Excel.', 'فایل CSV دانلود شد؛ با اکسل باز می‌شود.'));
});

/* ---------- start ---------- */
const restored = restoreSession();
if (!restored) {
  pastEvents.slice(-14).forEach(e => { addFeed(e); });
  pastEvents.slice(-40).forEach((e, i) => logEvent(e, timeOf(e.step) + (i * 7919) % 60000));
  if (!$$('#feed .bad').length) pastEvents.filter(e => e.type === 'pause').slice(-1).forEach(e => { $('#feed').append((addFeed(e), $('#feed').firstChild)); });
}
showDiff(0);
renderClock();
renderCalc();
renderAllSafe();
function renderAllSafe() { renderBidder(); renderAll(); renderRules(); }
document.fonts.ready.then(() => Object.values(Chart.instances).forEach(c => c.update('none')));
finishRestore();

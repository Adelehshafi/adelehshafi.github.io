/* ───────────── DATA: fictional catalogue, roles, rates and seed history. Text pairs are [English, Persian]. ───────────── */
const CATS = [
  ['Architectural Lighting', 'نورپردازی معماری'],
  ['Smart Electrical', 'برق هوشمند'],
  ['Industrial Hardware', 'یراق صنعتی'],
  ['Home Automation', 'خانهٔ هوشمند'],
  ['Export Packaging', 'بسته‌بندی صادراتی'],
];
const BRANDS = [['Aldren', 'آلدرن'], ['Tessel', 'تسل'], ['Korvik', 'کورویک'], ['Hausen & Lie', 'هاوزن و لی'], ['Packhall', 'پک‌هال']];
/* Finish key → [light plane, dark plane, accent plane] used by the product drawings. */
const FINISH = {
  bronze: ['#C99A62', '#7E5227', '#E9CFA6'], black: ['#4A4E54', '#1C1F23', '#7A8088'], steel: ['#D3D7DB', '#868D95', '#F4F6F7'],
  brass: ['#E0BC6A', '#987224', '#F5E3B0'], white: ['#FBFAF7', '#C9C5BC', '#FFFFFF'], slate: ['#7B8894', '#3E4954', '#AAB5BF'],
  kraft: ['#D2A877', '#9C7143', '#E8CCA6'], clear: ['#DCE8EA', '#9DB6BB', '#F5FBFB'], red: ['#C8564B', '#7E2A23', '#E9A59E'],
};
const V = (n, fin, stock, px = 0) => ({ n, fin, stock, px });
/* moq and ctn are units; tr holds the T2, T3 and T4 thresholds; g = grams, cc = cubic centimetres per unit; pre = days until a pre-order ships. */
const P = [
  { id: 'MRD-1042', cat: 0, br: 0, art: 'pendant', n: ['Arc Linear Pendant 120', 'لوستر خطی آرک ۱۲۰'], msrp: 18900, moq: 6, ctn: 6, tr: [24, 72, 144], g: 2400, cc: 9600, ct: 13200,
    v: [V(['Bronze, 3000 K', 'برنزی، ۳۰۰۰ کلوین'], 'bronze', [240, 96, 48]), V(['Matte black, 3000 K', 'مشکی مات، ۳۰۰۰ کلوین'], 'black', [132, 60, 0]), V(['Steel, 4000 K', 'استیل، ۴۰۰۰ کلوین'], 'steel', [36, 0, 24], 400)] },
  { id: 'MRD-1048', cat: 0, br: 0, art: 'sconce', n: ['Orbit Wall Sconce', 'دیوارکوب اوربیت'], msrp: 9400, moq: 8, ctn: 8, tr: [32, 96, 192], g: 900, cc: 4200,
    v: [V(['Brass', 'برنجی'], 'brass', [160, 80, 120]), V(['Matte black', 'مشکی مات'], 'black', [88, 0, 40])] },
  { id: 'MRD-1055', cat: 0, br: 1, art: 'downlight', n: ['Recessed Downlight 10 W', 'هالوژن توکار ۱۰ وات'], msrp: 2150, moq: 24, ctn: 24, tr: [96, 288, 576], g: 260, cc: 900, ct: 1490,
    v: [V(['White, 3000 K', 'سفید، ۳۰۰۰ کلوین'], 'white', [1440, 960, 720]), V(['White, 4000 K', 'سفید، ۴۰۰۰ کلوین'], 'white', [1200, 480, 960]), V(['Black, 3000 K', 'مشکی، ۳۰۰۰ کلوین'], 'black', [240, 96, 0], 200)] },
  { id: 'MRD-1061', cat: 0, br: 1, art: 'track', n: ['Track Spot 20 W', 'اسپات ریلی ۲۰ وات'], msrp: 5900, moq: 12, ctn: 12, tr: [48, 144, 288], g: 640, cc: 2600,
    v: [V(['Black', 'مشکی'], 'black', [312, 144, 96]), V(['White', 'سفید'], 'white', [180, 72, 60])] },
  { id: 'MRD-1067', cat: 0, br: 1, art: 'strip', n: ['LED Strip 24 V, 5 m reel', 'نوار LED ‏۲۴ ولت، حلقهٔ ۵ متری'], msrp: 3400, moq: 20, ctn: 10, tr: [60, 200, 400], g: 310, cc: 1100,
    v: [V(['2700 K', '۲۷۰۰ کلوین'], 'brass', [20, 0, 10])] },
  { id: 'MRD-2010', cat: 1, br: 2, art: 'dimmer', n: ['Smart Rotary Dimmer', 'دیمر چرخان هوشمند'], msrp: 6800, moq: 10, ctn: 10, tr: [40, 120, 240], g: 180, cc: 520, ct: 4650,
    v: [V(['White, 230 V', 'سفید، ۲۳۰ ولت'], 'white', [420, 0, 260]), V(['White, 120 V', 'سفید، ۱۲۰ ولت'], 'white', [0, 380, 0]), V(['Slate, 230 V', 'طوسی، ۲۳۰ ولت'], 'slate', [150, 0, 90], 300)] },
  { id: 'MRD-2014', cat: 1, br: 2, art: 'outlet', n: ['Dual USB-C Wall Outlet', 'پریز دیواری با دو درگاه USB-C'], msrp: 4200, moq: 12, ctn: 12, tr: [48, 144, 360], g: 210, cc: 610,
    v: [V(['White, 230 V', 'سفید، ۲۳۰ ولت'], 'white', [660, 0, 420]), V(['Black, 230 V', 'مشکی، ۲۳۰ ولت'], 'black', [240, 0, 132])] },
  { id: 'MRD-2021', cat: 1, br: 2, art: 'meter', n: ['DIN-Rail Energy Meter', 'کنتور انرژی ریلی'], msrp: 11200, moq: 4, ctn: 4, tr: [16, 48, 96], g: 340, cc: 780,
    v: [V(['Single-phase', 'تک‌فاز'], 'white', [92, 40, 64]), V(['Three-phase', 'سه‌فاز'], 'slate', [28, 12, 20], 4500)] },
  { id: 'MRD-2026', cat: 1, br: 2, art: 'breaker', n: ['Smart Circuit Breaker', 'کلید مینیاتوری هوشمند'], msrp: 7900, moq: 6, ctn: 6, tr: [30, 90, 180], g: 240, cc: 430,
    v: [V(['16 A', '۱۶ آمپر'], 'white', [210, 90, 120]), V(['32 A', '۳۲ آمپر'], 'white', [126, 60, 84], 900)] },
  { id: 'MRD-2033', cat: 1, br: 1, art: 'driver', n: ['LED Driver 24 V', 'درایور LED ‏۲۴ ولت'], msrp: 3850, moq: 10, ctn: 10, tr: [50, 150, 300], g: 420, cc: 560,
    v: [V(['100 W', '۱۰۰ وات'], 'steel', [380, 220, 190]), V(['200 W', '۲۰۰ وات'], 'steel', [160, 80, 0], 3800)] },
  { id: 'MRD-3005', cat: 2, br: 3, art: 'hinge', n: ['Concealed Hinge 110°, pair', 'لولای مخفی ۱۱۰ درجه، جفت'], msrp: 690, moq: 50, ctn: 50, tr: [200, 600, 1200], g: 190, cc: 210,
    v: [V(['Soft-close', 'آرام‌بند'], 'steel', [3200, 1800, 2400])] },
  { id: 'MRD-3012', cat: 2, br: 3, art: 'slide', n: ['Ball-Bearing Drawer Slide', 'ریل ساچمه‌ای کشو'], msrp: 1480, moq: 20, ctn: 20, tr: [100, 300, 600], g: 980, cc: 1150,
    v: [V(['450 mm', '۴۵۰ میلی‌متر'], 'steel', [900, 440, 620]), V(['550 mm', '۵۵۰ میلی‌متر'], 'steel', [480, 200, 260], 260)] },
  { id: 'MRD-3018', cat: 2, br: 3, art: 'pull', n: ['Knurled Cabinet Pull', 'دستگیرهٔ آج‌دار کابینت'], msrp: 1260, moq: 24, ctn: 12, tr: [96, 288, 720], g: 150, cc: 180, ct: 860,
    v: [V(['Brass, 128 mm', 'برنجی، ۱۲۸ میلی‌متر'], 'brass', [1080, 420, 660]), V(['Black, 128 mm', 'مشکی، ۱۲۸ میلی‌متر'], 'black', [840, 300, 480]), V(['Bronze, 320 mm', 'برنزی، ۳۲۰ میلی‌متر'], 'bronze', [228, 60, 144], 980)] },
  { id: 'MRD-3024', cat: 2, br: 3, art: 'anchor', n: ['M8 Stainless Anchor, box of 50', 'رول‌بولت استیل M8، بستهٔ ۵۰ عددی'], msrp: 3650, moq: 10, ctn: 5, tr: [40, 120, 300], g: 2900, cc: 1300,
    v: [V(['75 mm', '۷۵ میلی‌متر'], 'steel', [340, 210, 180]), V(['100 mm', '۱۰۰ میلی‌متر'], 'steel', [150, 90, 75], 620)] },
  { id: 'MRD-3031', cat: 2, br: 3, art: 'caster', n: ['Heavy-Duty Caster 100 mm', 'چرخ صنعتی ۱۰۰ میلی‌متری'], msrp: 2280, moq: 16, ctn: 8, tr: [64, 192, 384], g: 860, cc: 1500,
    v: [V(['Swivel with brake', 'گردان ترمزدار'], 'steel', [24, 16, 0]), V(['Fixed', 'ثابت'], 'steel', [256, 128, 96], -260)] },
  { id: 'MRD-4003', cat: 3, br: 2, art: 'hub', n: ['Thread & Zigbee Hub', 'هاب Thread و Zigbee'], msrp: 12900, moq: 4, ctn: 4, tr: [16, 48, 120], g: 380, cc: 1400,
    v: [V(['White', 'سفید'], 'white', [144, 88, 72])] },
  { id: 'MRD-4009', cat: 3, br: 2, art: 'motion', n: ['Motion & Lux Sensor', 'سنسور حرکت و نور'], msrp: 3950, moq: 12, ctn: 12, tr: [60, 180, 360], g: 70, cc: 190,
    v: [V(['White', 'سفید'], 'white', [540, 324, 288]), V(['Black', 'مشکی'], 'black', [156, 0, 48])] },
  { id: 'MRD-4016', cat: 3, br: 2, art: 'contact', n: ['Door & Window Contact', 'سنسور در و پنجره'], msrp: 2600, moq: 20, ctn: 20, tr: [80, 240, 480], g: 40, cc: 110,
    v: [V(['White', 'سفید'], 'white', [860, 500, 420])] },
  { id: 'MRD-4022', cat: 3, br: 0, art: 'panel', n: ['Wall Touch Panel 7"', 'پنل لمسی دیواری ۷ اینچ'], msrp: 34900, moq: 2, ctn: 2, tr: [10, 30, 60], g: 720, cc: 1900, pre: 18,
    v: [V(['Black glass', 'شیشهٔ مشکی'], 'black', [0, 0, 0])] },
  { id: 'MRD-5002', cat: 4, br: 4, art: 'carton', n: ['Double-Wall Carton, bundle of 20', 'کارتن دولایه، بستهٔ ۲۰ تایی'], msrp: 3200, moq: 10, ctn: 5, tr: [40, 120, 240], g: 9800, cc: 26000,
    v: [V(['400 × 300 × 300 mm', '۴۰۰ × ۳۰۰ × ۳۰۰ میلی‌متر'], 'kraft', [420, 260, 310]), V(['600 × 400 × 400 mm', '۶۰۰ × ۴۰۰ × ۴۰۰ میلی‌متر'], 'kraft', [180, 95, 120], 1650)] },
  { id: 'MRD-5008', cat: 4, br: 4, art: 'film', n: ['Pallet Stretch Film 23 µm', 'استرچ پالت ۲۳ میکرون'], msrp: 1150, moq: 12, ctn: 6, tr: [48, 144, 360], g: 2300, cc: 5200,
    v: [V(['Clear', 'شفاف'], 'clear', [960, 540, 720]), V(['Black', 'مشکی'], 'black', [300, 120, 210], 120)] },
  { id: 'MRD-5013', cat: 4, br: 4, art: 'corner', n: ['Edge Protector 1.2 m, pack of 50', 'نبشی محافظ ۱٫۲ متری، بستهٔ ۵۰ تایی'], msrp: 4100, moq: 5, ctn: 5, tr: [25, 75, 150], g: 11500, cc: 21000,
    v: [V(['Kraft board', 'مقوای کرافت'], 'kraft', [130, 65, 90])] },
];
/* Flatten variants into orderable lines. The first variant keeps the parent SKU. EANs use the 20-29 in-store range, which is never issued to real products. */
const SKUS = [];
P.forEach((p, i) => p.v.forEach((v, j) => {
  Object.assign(v, { p, j, sku: j ? `${p.id}-${String.fromCharCode(65 + j)}` : p.id, list: p.msrp + v.px });
  const d = '20' + p.id.slice(4) + String(i * 7 + 10).padStart(3, '0') + String(j).padStart(3, '0');
  v.ean = d + (10 - [...d].reduce((s, c, k) => s + +c * (k % 2 ? 3 : 1), 0) % 10) % 10;
  SKUS.push(v);
}));
const SKU = Object.fromEntries(SKUS.map(v => [v.sku, v]));

const TIER_BP = [0, 600, 1400, 2000];
const ROLES = {
  guest: { n: ['Guest preview', 'مهمان'], s: ['List prices only', 'فقط قیمت مصرف‌کننده'], base: 0, extra: 0, limit: 0, net: 0 },
  buyer: { n: ['Buyer', 'خریدار'], s: ['Approval over $5,000', 'بالای ۵٬۰۰۰ دلار با تأیید'], base: 1000, extra: 0, limit: 1500000, net: 30, cap: 500000 },
  gold: { n: ['Gold distributor', 'توزیع‌کنندهٔ طلایی'], s: ['Contract prices, Net-30', 'قیمت قراردادی، اعتبار ۳۰ روزه'], base: 1800, extra: 0, limit: 3500000, net: 30, contract: true },
  vip: { n: ['VIP chain, VP admin', 'زنجیره‌ای، مدیر ارشد'], s: ['Net-60, approves orders', 'اعتبار ۶۰ روزه، تأیید سفارش'], base: 2400, extra: 300, limit: 12000000, net: 60, admin: true },
};
const ORG = { buyer: ['Finch & Rowe Interiors', 'دکوراسیون کاوان'], gold: ['Northquay Distribution', 'پخش بندر شمال'], vip: ['Halden Retail Group', 'فروشگاه‌های زنجیره‌ای هالدن'], guest: ['Guest', 'مهمان'] };
const HUBS = [
  { c: ['RTM', 'تهران'], n: ['Rotterdam Hub', 'انبار مرکزی تهران'] },
  { c: ['LAX', 'مشهد'], n: ['Los Angeles', 'انبار مشهد'] },
  { c: ['DXB', 'اصفهان'], n: ['Dubai Jebel Ali', 'انبار اصفهان'] },
];
/* fix = handling fee in cents, kg = cents per chargeable kilogram, days = delivery lead time. */
const INCO = {
  EXW: { fix: 0, kg: 0, ins: 0, duty: 0, vat: 0, days: 2, n: ['Ex Works: you collect from our hub', 'تحویل در انبار ما؛ حمل با شماست'] },
  FOB: { fix: 4500, kg: 22, ins: 0, duty: 0, vat: 0, days: 9, n: ['Free on Board: we deliver to the port', 'تحویل روی کشتی؛ حمل تا بندر با ماست'] },
  CIF: { fix: 9500, kg: 68, ins: 35, duty: 0, vat: 0, days: 21, n: ['Cost, Insurance, Freight to your port', 'کرایه و بیمه تا بندر شما با ماست'] },
  DDP: { fix: 14000, kg: 96, ins: 35, duty: 450, vat: 1000, days: 26, n: ['Delivered Duty Paid to your door', 'تحویل درِ انبار شما با پرداخت گمرک'] },
};
const PALLET = { cc: 1536000, g: 1000000, ltl: 900000, off: 2200 };
/* Units per 10,000 US dollars' worth of minor units. Toman has no minor unit in daily use. */
const CUR = { USD: { fx: 10000, dp: 2 }, EUR: { fx: 9200, dp: 2 }, GBP: { fx: 7900, dp: 2 }, IRT: { fx: 0, perUsd: 100000, dp: 0 } };
const PROMO = { WHOLESALE10: 1000, B2B1405: 1000 };
const PROMO_MIN = 100000;

const HIST = { // twelve months, oldest first; the last entry is the current month and grows with live orders
  spend: [1840000, 2010000, 1765000, 2240000, 2580000, 2395000, 2120000, 2660000, 2905000, 3120000, 2870000, 940000],
  budget: [2000000, 2000000, 2000000, 2400000, 2400000, 2400000, 2600000, 2600000, 2600000, 3000000, 3000000, 3000000],
  save: [180000, 214000, 171000, 262000, 331000, 296000, 243000, 352000, 401000, 447000, 389000, 118000],
  ontime: [91, 93, 90, 94, 95, 93, 96, 95, 97, 96, 98, 97],
  cat: [3400, 2600, 1700, 1500, 800],
};
const SEED_ORDERS = [
  { id: 'PO-24871', d: 1, role: 'buyer', st: 'pending', terms: 'net', inc: 'CIF', hub: 0, ref: 'FR-0918', l: [['MRD-1042-B', 36], ['MRD-2010', 20], ['MRD-1048', 16]], old: 10000 },
  { id: 'PO-24866', d: 2, role: 'buyer', st: 'pending', terms: 'wire', inc: 'DDP', hub: 2, ref: 'FR-0915', l: [['MRD-4003', 32], ['MRD-4009', 72]], old: 10000 },
  { id: 'PO-24852', d: 6, role: 'gold', st: 'shipped', terms: 'net', inc: 'FOB', hub: 0, ref: 'NQ-3307', l: [['MRD-1055', 192], ['MRD-1061', 48], ['MRD-2033', 50]], old: 9750 },
  { id: 'PO-24839', d: 13, role: 'vip', st: 'confirmed', terms: 'net', inc: 'DDP', hub: 0, ref: 'HRG-7721', l: [['MRD-1042', 144], ['MRD-2021', 48], ['MRD-3018', 288]], old: 9800 },
  { id: 'PO-24811', d: 20, role: 'gold', st: 'delivered', terms: 'net', inc: 'FOB', hub: 0, ref: 'NQ-3291', l: [['MRD-1042', 24], ['MRD-3018', 96], ['MRD-3012', 100]], old: 9600 },
  { id: 'PO-24790', d: 27, role: 'buyer', st: 'delivered', terms: 'net', inc: 'EXW', hub: 0, ref: 'FR-0897', l: [['MRD-1061', 24], ['MRD-3005', 100]], old: 9600 },
  { id: 'PO-24744', d: 48, role: 'gold', st: 'delivered', terms: 'net', inc: 'CIF', hub: 2, ref: 'NQ-3254', paid: 1, l: [['MRD-5002', 40], ['MRD-5008', 144], ['MRD-3024', 40]], old: 9400 },
  { id: 'PO-24702', d: 71, role: 'vip', st: 'delivered', terms: 'net', inc: 'FOB', hub: 1, ref: 'HRG-7660', paid: 1, l: [['MRD-2010-B', 120], ['MRD-4016', 240]], old: 9300 },
  { id: 'PO-24688', d: 83, role: 'gold', st: 'delivered', terms: 'wire', inc: 'FOB', hub: 0, ref: 'NQ-3198', paid: 1, l: [['MRD-1048', 32], ['MRD-2014', 48], ['MRD-4009', 60]], old: 9200 },
];
const SEED_CART = { 'MRD-1042': 18, 'MRD-1055': 288, 'MRD-2010': 40, 'MRD-3018': 264, 'MRD-5002': 10 };

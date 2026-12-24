/* ───────────── DATA: sample rates and all long copy. Money is integer cents, shares are basis points (10000 = 100%). ───────────── */
const MARKETS = {
  aus: { name: ['Austin, TX', 'آستین، تگزاس'], short: ['Austin', 'آستین'], zip: '787', eg: '78704', tz: 'America/Chicago', abbr: ['CT', 'به وقت مرکزی'], labor: 10000, disposal: 10000, material: 10000, permit: 24500, tax: 825, note: ['Hot sun and spring hail', 'آفتاب تند و تگرگ بهاری'] },
  den: { name: ['Denver, CO', 'دنور، کلرادو'], short: ['Denver', 'دنور'], zip: '802', eg: '80209', tz: 'America/Denver', abbr: ['MT', 'به وقت کوهستان'], labor: 10800, disposal: 11200, material: 10150, permit: 38500, tax: 915, note: ['Hail, snow load, and strong UV', 'تگرگ، بار برف و آفتاب شدید'] },
};
const PITCHES = [4, 6, 8, 10, 12], LOW = 2; // low-slope roofs are priced at 2/12
const FACTOR = { 2: 10138, 4: 10541, 6: 11180, 8: 12019, 10: 13017, 12: 14142 }; // √(1 + (pitch/12)²) × 10000
const STEEP = { 2: 0, 4: 0, 6: 400, 8: 1500, 10: 2800, 12: 4200 }, HIGH = { 1: 0, 2: 600, 3: 1500 };
const SHAPES = {
  gable: { name: ['Gable', 'دوطرفه'], waste: 1000, labor: 0 },
  hip: { name: ['Hip', 'چهارطرفه'], waste: 1400, labor: 500 },
  complex: { name: ['Multi-gable', 'چندشیروانی'], waste: 1800, labor: 1500 },
  flat: { name: ['Low-slope', 'کم‌شیب'], waste: 1000, labor: 0 },
};
const MATS = {
  arch: { name: ['Architectural asphalt', 'شینگل آسفالتی معماری'], short: ['Asphalt shingle', 'شینگل آسفالتی'], tag: ['Balanced value', 'به‌صرفه و متعادل'], mat: 19000, lab: 21000, lo: 9200, hi: 11200, wind: ['110–130 mph', '۱۷۷ تا ۲۰۹ کیلومتر بر ساعت'], hail: ['Class 3 typical', 'معمولاً کلاس ۳'], life: ['22–30 years', '۲۲ تا ۳۰ سال'], cool: ['0–5%', '۰ تا ۵٪'], war: ['30-year limited', '۳۰ سال محدود'], note: ['The most common choice, and the easiest to repair later.', 'رایج‌ترین انتخاب و ساده‌ترین برای تعمیر.'] },
  class4: { name: ['Class 4 impact shingle', 'شینگل ضدضربهٔ کلاس ۴'], short: ['Class 4 shingle', 'شینگل کلاس ۴'], tag: ['Made for hail', 'مناسب تگرگ'], mat: 27000, lab: 22000, lo: 9200, hi: 11200, wind: ['130 mph', '۲۰۹ کیلومتر بر ساعت'], hail: ['Class 4', 'کلاس ۴'], life: ['28–35 years', '۲۸ تا ۳۵ سال'], cool: ['5–8%', '۵ تا ۸٪'], war: ['50-year limited', '۵۰ سال محدود'], note: ['Some TX and CO insurers give a premium discount. Ask yours first.', 'بعضی بیمه‌های تگزاس و کلرادو تخفیف می‌دهند. اول از بیمهٔ خود بپرسید.'] },
  metal: { name: ['Standing seam steel', 'فولاد درزایستاده'], short: ['Standing seam', 'فولاد درزایستاده'], tag: ['Cool and long-lived', 'خنک و بادوام'], mat: 62000, lab: 48000, lo: 9000, hi: 11500, wind: ['140+ mph', 'بیش از ۲۲۵ کیلومتر بر ساعت'], hail: ['Class 4 (may dent)', 'کلاس ۴ (فرورفتگی ممکن است)'], life: ['50+ years', 'بیش از ۵۰ سال'], cool: ['10–25%', '۱۰ تا ۲۵٪'], war: ['35-year finish', '۳۵ سال روی رنگ'], note: ['Reflects summer heat. Many policies exclude cosmetic dents.', 'گرمای تابستان را برمی‌گرداند. خیلی از بیمه‌ها فرورفتگی ظاهری را پوشش نمی‌دهند.'] },
  tile: { name: ['Clay or concrete tile', 'سفال یا تایل بتنی'], short: ['Tile', 'سفال'], tag: ['Architectural classic', 'کلاسیک و ماندگار'], mat: 65000, lab: 54000, lo: 9000, hi: 11800, wind: ['125–150 mph', '۲۰۱ تا ۲۴۱ کیلومتر بر ساعت'], hail: ['Varies by tile', 'بسته به نوع سفال'], life: ['50+ years', 'بیش از ۵۰ سال'], cool: ['10–20%', '۱۰ تا ۲۰٪'], war: ['50-year limited', '۵۰ سال محدود'], note: ['Weighs 3 to 4 times more than shingles. The framing must be checked first.', 'سه تا چهار برابر شینگل وزن دارد. اول باید اسکلت سقف بررسی شود.'] },
};
const ADDONS = {
  ice: { name: ['Ice and water shield upgrade', 'ارتقای غشای ضدآب یخ و باران'], sub: ['Eaves, valleys, and around chimneys', 'لبه‌ها، دره‌ها و دور دودکش'] },
  gutter: { name: ['6" K-style gutters with leaf guards', 'ناودان ۶ اینچ یکپارچه با محافظ برگ'], sub: ['Seamless aluminum, full perimeter', 'آلومینیوم بدون درز، دور تا دور'] },
  vent: { name: ['Solar-ready ridge vent and intake', 'هواکش تاج و ورودی هوا، آمادهٔ پنل خورشیدی'], sub: ['Balanced airflow, clear south slope', 'جریان هوای متعادل، شیب جنوبی آزاد'] },
  sky: { name: ['Skylight flashing or replacement', 'درزبندی یا تعویض نورگیر'], sub: ['One standard skylight', 'یک نورگیر استاندارد'] },
  docs: { name: ['Class 4 discount paperwork', 'مدارک تخفیف بیمهٔ کلاس ۴'], sub: ['Photos and product labels for your insurer', 'عکس‌ها و برچسب محصول برای بیمه'] },
};
const TERMS = { 12: ['12 mo, 0% promo', '۱۲ ماه، بدون سود'], 60: ['60 mo', '۶۰ ماه'], 84: ['84 mo', '۸۴ ماه'], 120: ['120 mo', '۱۲۰ ماه'] };
const TIERS = { excellent: { name: ['Excellent', 'عالی'], apr: 799 }, good: { name: ['Good', 'خوب'], apr: 1149 }, fair: { name: ['Fair', 'متوسط'], apr: 1699 } };
const PROMO = { RIDGE250: 25000 };
const CHECK = [
  [['Date and time of the storm', 'تاریخ و ساعت طوفان'], ['Save a weather report for your ZIP. Insurers match damage to a date.', 'گزارش هواشناسی کد پستی خود را نگه دارید. بیمه آسیب را با یک تاریخ تطبیق می‌دهد.']],
  [['Photos of every roof slope', 'عکس از هر شیب سقف'], ['Shoot from the ground or a window. Add one wide and one close photo each.', 'از زمین یا پنجره عکس بگیرید. از هر شیب یک عکس باز و یک عکس نزدیک.']],
  [['Dents on soft metal', 'فرورفتگی فلزهای نرم'], ['Look at vents, gutters, and AC fins. They show hail size best.', 'هواکش‌ها، ناودان و پره‌های کولر را ببینید. اندازهٔ تگرگ را بهتر از همه نشان می‌دهند.']],
  [['Granules in the gutters', 'دانه‌های سنگ در ناودان'], ['A sudden pile after a storm means the shingles lost their cover.', 'تجمع ناگهانی بعد از طوفان یعنی شینگل پوشش خود را از دست داده.']],
  [['Attic moisture check', 'بررسی رطوبت زیرشیروانی'], ['Look for dark wood, wet insulation, or daylight around pipes.', 'چوب تیره، عایق خیس یا نور دور لوله‌ها را بررسی کنید.']],
  [['Ready for the adjuster visit', 'آمادگی برای بازدید کارشناس بیمه'], ['Print your photos and list. Ask your roofer to be there too.', 'عکس‌ها و فهرست را چاپ کنید. از سقف‌کار بخواهید همان‌جا باشد.']],
];
const LAYERS = [
  { name: ['Roof decking', 'تختهٔ زیرسازی'], spec: ['7/16" OSB or plywood', 'OSB یا تخته‌چندلا، ۷/۱۶ اینچ (۱۱ میلی‌متر)'], why: ['Every nail holds on to this board. If it is soft, nothing above it lasts.', 'همهٔ میخ‌ها به این تخته بند می‌شوند. اگر سست باشد، هیچ لایه‌ای روی آن دوام ندارد.'], risk: ['Rotten sheets get covered, and you learn about them at the next leak.', 'تخته‌های پوسیده پوشانده می‌شوند و با نشتی بعدی معلوم می‌شود.'], ours: ['Every sheet is checked. Replacement has a fixed price per sheet, with photos.', 'تک‌تک تخته‌ها بررسی می‌شود. قیمت تعویض هر تخته ثابت است و عکس دارد.'] },
  { name: ['Ice and water shield', 'غشای ضدآب یخ و باران'], spec: ['Self-sealing membrane', 'غشای خودچسب'], why: ['It seals around nails where water sits longest: eaves, valleys, and chimneys.', 'جاهایی که آب بیشتر می‌ماند را دور میخ‌ها می‌بندد: لبه، دره و دور دودکش.'], risk: ['Left out of valleys to save a few hundred dollars.', 'برای چند صد دلار صرفه‌جویی، در دره‌ها حذف می‌شود.'], ours: ['Valleys and penetrations always. Eaves when you pick the upgrade.', 'دره‌ها و دور لوله‌ها همیشه. لبه‌ها با انتخاب ارتقا.'] },
  { name: ['Synthetic underlayment', 'زیرلایهٔ مصنوعی'], spec: ['Breathable, tear-resistant', 'تنفس‌پذیر و مقاوم به پارگی'], why: ['It is the second roof. It keeps the house dry if wind lifts the surface.', 'سقف دوم خانه است. اگر باد رویه را بلند کند، خانه خشک می‌ماند.'], risk: ['Thin felt paper that wrinkles, tears, and shows through shingles.', 'نمد نازک که چروک و پاره می‌شود و زیر شینگل دیده می‌شود.'], ours: ['Synthetic on the full deck, fixed with cap nails.', 'زیرلایهٔ مصنوعی روی کل سقف، با میخ کلاهک‌دار.'] },
  { name: ['Drip edge and flashing', 'لبهٔ چکان و درزبند فلزی'], spec: ['Step and chimney metal', 'فلز پله‌ای و دور دودکش'], why: ['Most leaks start where the roof meets something else, not in the open field.', 'بیشتر نشتی‌ها از محل اتصال سقف به چیز دیگر شروع می‌شود، نه وسط سقف.'], risk: ['Old flashing is painted and used again.', 'درزبند قدیمی رنگ می‌شود و دوباره استفاده می‌شود.'], ours: ['New metal at every edge, wall, and chimney.', 'فلز نو در همهٔ لبه‌ها، دیوارها و دور دودکش.'] },
  { name: ['Roofing surface', 'رویهٔ سقف'], spec: null, why: ['This is the layer that takes the sun, wind, and hail.', 'این لایه آفتاب، باد و تگرگ را تحمل می‌کند.'], risk: ['Four nails per shingle where high wind needs six.', 'چهار میخ برای هر شینگل، جایی که باد شدید شش میخ می‌خواهد.'], ours: ['Fastened to the maker\'s high-wind pattern, with real starter strips.', 'نصب طبق الگوی باد شدید سازنده، با نوار شروع اصلی.'] },
  { name: ['Ridge vent and soffit intake', 'هواکش تاج و ورودی هوا'], spec: ['Balanced in and out', 'ورودی و خروجی متعادل'], why: ['Hot, damp air leaves at the top while cool air enters at the eaves.', 'هوای گرم و مرطوب از بالا خارج و هوای خنک از لبه وارد می‌شود.'], risk: ['A ridge vent with blocked soffits. It looks right and moves no air.', 'هواکش تاج با ورودی بسته. ظاهرش درست است ولی هوا جابه‌جا نمی‌شود.'], ours: ['Intake and exhaust are measured, and blocked soffits are cleared.', 'ورودی و خروجی اندازه‌گیری و ورودی‌های بسته باز می‌شود.'] },
];
/* cost = sample amount the low bid leaves out of a 27-square job; risk = it usually comes back later as a bill */
const SCOPE = [
  { k: ['Underlayment', 'زیرلایه'], low: ['15 lb felt paper', 'نمد نازک معمولی'], us: ['Synthetic, full deck', 'مصنوعی، روی کل سقف'], cost: 90000, risk: 1 },
  { k: ['Flashing', 'درزبند فلزی'], low: ['Old metal reused', 'استفادهٔ دوباره از فلز قدیمی'], us: ['All new step and chimney metal', 'فلز نو، پله‌ای و دور دودکش'], cost: 165000, risk: 1 },
  { k: ['Starter strips', 'نوار شروع'], low: ['Cut-up field shingles', 'شینگل معمولی بریده‌شده'], us: ['Factory starter with sealant', 'نوار کارخانه‌ای چسب‌دار'], cost: 48000, risk: 0 },
  { k: ['Nail pattern', 'الگوی میخ'], low: ['4 per shingle', '۴ میخ برای هر شینگل'], us: ['6 per shingle, high-wind', '۶ میخ، مخصوص باد شدید'], cost: 52000, risk: 0 },
  { k: ['Ridge ventilation', 'تهویهٔ تاج'], low: ['Old box vents stay', 'هواکش‌های قدیمی می‌ماند'], us: ['Ridge vent and soffit check', 'هواکش تاج و بررسی ورودی'], cost: 140000, risk: 1 },
  { k: ['Decking', 'تختهٔ زیرسازی'], low: ['"Extra if needed," no price', '«در صورت نیاز اضافه»، بدون قیمت'], us: ['Fixed price per sheet, with photos', 'قیمت ثابت هر تخته، با عکس'], cost: 190000, risk: 1 },
  { k: ['Permit', 'مجوز'], low: ['Not mentioned', 'اشاره نشده'], us: ['Checked, pulled if needed, inspected', 'بررسی، دریافت در صورت نیاز و بازرسی'], cost: 45000, risk: 1 },
  { k: ['Cleanup', 'پاک‌سازی'], low: ['Verbal promise', 'قول شفاهی'], us: ['Written, with two magnet sweeps', 'کتبی، با دو بار جمع‌آوری میخ'], cost: 90000, risk: 0 },
];
const U = 'https://images.unsplash.com/photo-';
const PHOTO = {
  hero: { id: '1568605114967-8130f3a36994', q: '', alt: ['House with a steep slate-colored roof, lit from inside at dusk', 'خانه‌ای با سقف شیب‌دار تیره که هنگام غروب از داخل روشن است'], fb: { shape: 'complex', p: 10, st: 2, mat: 'class4', sky: 'dusk' } },
  crew: { id: '1635424710928-0544e8512eae', q: '', alt: ['Roofer with a safety rope walking on a shingle roof', 'سقف‌کار با طناب ایمنی روی سقف شینگلی'], fb: { shape: 'gable', p: 6, st: 1, mat: 'arch', sky: 'day' } },
};
const PROJECTS = [
  { id: 'westlake', b: 1, img: '1583608205776-bfd35f0d9f83', q: 'rect=699,286,2554,1596&', mkt: 'aus', cat: 'metal', name: ['Westlake Hills standing seam', 'فولاد درزایستاده در وست‌لیک هیلز'], sq: 38, days: 6, cause: ['End of life, brittle shingles', 'پایان عمر، شینگل شکننده'], sum: ['24-gauge steel, high-temperature membrane, new step flashing at the stone chimney', 'فولاد گیج ۲۴، غشای مقاوم به گرما، درزبند نو دور دودکش سنگی'], alt: ['Gray house with dormers and a stone chimney under a pale metal roof', 'خانهٔ خاکستری با پنجره‌های سقفی و دودکش سنگی زیر سقف فلزی روشن'], fb: { shape: 'gable', p: 8, st: 2, mat: 'metal', sky: 'day' } },
  { id: 'mueller', b: 2, img: '1598228723793-52759bba239c', q: 'rect=571,1089,2419,1512&', mkt: 'aus', cat: 'class4', name: ['Mueller hail upgrade', 'بازسازی بعد از تگرگ در مولر'], sq: 34, days: 2, cause: ['Hail, emergency tarp on the main slope', 'تگرگ، چادر اضطراری روی شیب اصلی'], sum: ['Class 4 impact shingles, synthetic underlayment, ridge vent, discount paperwork', 'شینگل ضدضربهٔ کلاس ۴، زیرلایهٔ مصنوعی، هواکش تاج، مدارک تخفیف بیمه'], alt: ['Brick house with several gables and a brown shingle roof', 'خانهٔ آجری چندشیروانی با سقف شینگل قهوه‌ای'], fb: { shape: 'complex', p: 10, st: 2, mat: 'class4', sky: 'day' } },
  { id: 'washpark', b: 3, img: '1570129477492-45c003edd2be', q: 'rect=840,946,5096,3186&', mkt: 'den', cat: 'class4', name: ['Wash Park slate-look impact', 'شینگل ضدضربهٔ طرح سنگ در واش پارک'], sq: 29, days: 3, cause: ['Hail and wind, lost granules', 'تگرگ و باد، ریزش دانه‌ها'], sum: ['Slate-look Class 4 shingles, ice and water shield at eaves and valleys, new drip edge', 'شینگل کلاس ۴ طرح سنگ، غشای ضدآب در لبه و دره، لبهٔ چکان نو'], alt: ['Shingle-sided house with two gables and a wraparound porch', 'خانه‌ای با دو شیروانی و ایوان دور تا دور'], fb: { shape: 'complex', p: 10, st: 2, mat: 'class4', sky: 'day' } },
  { id: 'cherry', b: 4, img: '1763411324999-744e6ce0efb7', q: 'rect=0,2679,4420,2763&', mkt: 'den', cat: 'tile', name: ['Cherry Creek tile restoration', 'مرمت سقف سفالی در چری کریک'], sq: 31, days: 9, cause: ['Slipped tiles, worn underlayment', 'سفال‌های جابه‌جا، زیرلایهٔ فرسوده'], sum: ['Clay barrel tile, double underlayment, framing check, copper valley metal', 'سفال نیم‌لوله، زیرلایهٔ دوبل، بررسی اسکلت، درهٔ مسی'], alt: ['White stucco house with a red clay tile roof', 'خانهٔ سفید با سقف سفال قرمز'], fb: { shape: 'hip', p: 4, st: 2, mat: 'tile', sky: 'day' } },
];
const SERVICES = {
  replace: [['Full replacement quote', 'پیش‌فاکتور تعویض کامل'], ['Measure, photograph, and price the whole roof', 'اندازه‌گیری، عکس‌برداری و قیمت کل سقف']],
  storm: [['Hail or storm inspection', 'بررسی تگرگ یا طوفان'], ['Damage photos ready for your insurer', 'عکس آسیب، آماده برای بیمه']],
  leak: [['Active leak repair', 'تعمیر نشتی'], ['Find the source and stop the water', 'پیدا کردن منشأ و قطع آب']],
  tune: [['Annual maintenance', 'سرویس سالانه'], ['Sealants, fasteners, gutters, and vents', 'درزگیر، پیچ و میخ، ناودان و هواکش']],
};
const URG = { now: ['Active leak', 'نشتی فعال'], soon: ['Within 48 hours', 'تا ۴۸ ساعت'], flex: ['Flexible', 'عجله ندارم'] };
const HOMES = { single: ['Single-family', 'ویلایی'], town: ['Townhome', 'خانهٔ ردیفی'], multi: ['Multi-unit or commercial', 'چندواحدی یا تجاری'] };
const WINS = { am: { n: ['Morning', 'صبح'], a: 8, b: 11 }, mid: { n: ['Midday', 'ظهر'], a: 11, b: 14 }, pm: { n: ['Afternoon', 'عصر'], a: 14, b: 17 } };
const FAQ = [
  [['Do I need a permit?', 'مجوز لازم است؟'], ['It depends on the city and the job. Denver asks for one on most replacements. Austin exempts some like-for-like shingle jobs, but not every location. Your roofer should check with the city and put the answer in writing.', 'به شهر و نوع کار بستگی دارد. دنور برای بیشتر تعویض‌ها مجوز می‌خواهد. آستین بعضی تعویض‌های مشابه شینگل را معاف می‌کند، ولی نه همه‌جا. سقف‌کار باید از شهرداری بپرسد و جواب را کتبی بدهد.']],
  [['What about HOA approval?', 'تأیید هیئت‌مدیرهٔ محله چطور؟'], ['Ask before you sign. Most associations want the material, color, and a sample. Approval can take two to six weeks, so start early if you want metal or tile.', 'قبل از امضا بپرسید. بیشتر هیئت‌ها نوع متریال، رنگ و نمونه می‌خواهند. تأیید ممکن است دو تا شش هفته طول بکشد، پس برای فلز یا سفال زودتر شروع کنید.']],
  [['Will a Class 4 roof lower my insurance?', 'سقف کلاس ۴ حق بیمه را کم می‌کند؟'], ['It can. Many insurers in Texas and Colorado offer a discount, but the size varies and some add a cosmetic damage exclusion. Ask your agent for both numbers before you choose.', 'ممکن است. خیلی از بیمه‌های تگزاس و کلرادو تخفیف می‌دهند، ولی مقدارش فرق دارد و بعضی‌ها آسیب ظاهری را حذف می‌کنند. قبل از انتخاب، هر دو را از نمایندهٔ بیمه بپرسید.']],
  [['How long does it take?', 'چقدر طول می‌کشد؟'], ['Shingles usually take one to three days. Standing seam takes four to seven, and tile a week or more. Steep or multi-gable roofs add time.', 'شینگل معمولاً یک تا سه روز، فولاد درزایستاده چهار تا هفت روز و سفال یک هفته یا بیشتر. سقف تند یا چندشیروانی زمان را بیشتر می‌کند.']],
  [['What if it rains halfway?', 'اگر وسط کار باران بیاید؟'], ['Only the area that can be dried in the same day should be opened. Synthetic underlayment sheds water, and open edges get a tarp before the crew leaves.', 'فقط بخشی باید باز شود که همان روز ضدآب شود. زیرلایهٔ مصنوعی آب را رد می‌کند و لبه‌های باز قبل از رفتن گروه چادر می‌شود.']],
  [['Workmanship or manufacturer warranty?', 'ضمانت نصب یا ضمانت سازنده؟'], ['The manufacturer covers defects in the product. Workmanship covers mistakes in the installation, which cause most early leaks. Get both in writing, with years and exclusions.', 'سازنده ایراد خود محصول را پوشش می‌دهد. ضمانت نصب اشتباه اجرا را، که علت بیشتر نشتی‌های زودهنگام است. هر دو را کتبی، با مدت و استثناها بگیرید.']],
  [['Does checking financing hurt my credit?', 'استعلام وام امتیاز اعتباری را کم می‌کند؟'], ['Prequalification is often a soft check, which does not change your score. The final application is usually a hard check. The rates on this page are examples, not offers.', 'بررسی اولیه معمولاً استعلام نرم است و امتیاز را تغییر نمی‌دهد. درخواست نهایی معمولاً استعلام سخت است. نرخ‌های این صفحه مثال است، نه پیشنهاد وام.']],
  [['How loud and messy is a tear-off?', 'برداشتن سقف قدیمی چقدر سروصدا و کثیفی دارد؟'], ['Loud, from about 7:30 am. Move cars and wall pictures, and plan a quiet place for pets. Plants should be covered, and nails collected with a magnet each day.', 'پرسروصداست، از حدود ۷:۳۰ صبح. ماشین و قاب‌های دیوار را جابه‌جا کنید و برای حیوان خانگی جای آرام در نظر بگیرید. روی گیاهان باید پوشانده و میخ‌ها هر روز با آهن‌ربا جمع شود.']],
];
const TOUR = [
  ['estimate', ['Instant roof cost calculator', 'محاسبهٔ فوری هزینهٔ سقف'], ['Drag the footprint, change the pitch, and switch city. The drawing, squares, and four prices follow.', 'متراژ را بکشید، شیب و شهر را عوض کنید. نقشه، مقدار متریال و چهار قیمت همراهش تغییر می‌کند.']],
  ['anatomy', ['Roof layers and the low bid', 'لایه‌های سقف و پیشنهاد ارزان'], ['Click any layer to see what it does. Just below it, compare a low bid with the full scope.', 'روی هر لایه بزنید تا کارش را ببینید. کمی پایین‌تر، پیشنهاد ارزان را با کار کامل مقایسه کنید.']],
  ['inspect', ['Free inspection booking', 'رزرو بازدید رایگان'], ['Five short steps. You get a real calendar file, and you can move or cancel it in My inspections.', 'پنج مرحلهٔ کوتاه. فایل تقویم واقعی می‌گیرید و در «بازدیدهای من» جابه‌جا یا لغو می‌کنید.']],
  ['inspector', ['System inspector', 'بازرس سیستم'], ['Trigger five failures, read the code comparisons, and run a live check of this page.', 'پنج خطا را اجرا کنید، مقایسهٔ کدها را بخوانید و همین صفحه را زنده بررسی کنید.']],
];
const DIFFS = [
  { t: ['Pricing math', 'محاسبهٔ قیمت'], d: ['Decimals drift by a cent, so the lines stop adding up to the total. Integer cents always agree.', 'اعشار یک سنت جابه‌جا می‌شود و جمع ردیف‌ها با مبلغ کل نمی‌خواند. سنت صحیح همیشه می‌خواند.'],
    a: `const tax = subtotal * 0.0825;\nconst total = subtotal + tax;\n\n0.1 + 0.2\n// 0.30000000000000004\n\n1.005 * 100\n// 100.49999999999999`,
    b: `const bps = (cents, rate) =>\n  Math.round(cents * rate / 10000);\n\nconst tax = bps(materials, 825);\nconst total = lines\n  .reduce((sum, l) => sum + l.cents, 0);\n// every value is a whole cent` },
  { t: ['Booking races', 'رزرو هم‌زمان'], d: ['Two people can pass a check at the same moment. A unique index lets only one of them in.', 'دو نفر می‌توانند هم‌زمان از بررسی رد شوند. ایندکس یکتا فقط یکی را می‌پذیرد.'],
    a: `const taken = await db.query(\n  'SELECT 1 FROM inspections\n   WHERE slot = $1', [slot]);\n\nif (!taken.rows.length) {\n  // another request lands here\n  await db.query('INSERT ...');\n}`,
    b: `CREATE UNIQUE INDEX one_crew_per_slot\n  ON inspections (market, starts_at)\n  WHERE status <> 'cancelled';\n\nINSERT INTO inspections\n  (market, starts_at, idempotency_key)\nVALUES ($1, $2, $3)\nON CONFLICT DO NOTHING\nRETURNING id;  -- no row: 409` },
  { t: ['Lead and CSV safety', 'امنیت فرم و خروجی اکسل'], d: ['A name can carry a script or a spreadsheet formula. Show it as text, and defuse it on export.', 'یک نام می‌تواند اسکریپت یا فرمول داشته باشد. فقط به شکل متن نمایش بدهید و در خروجی خنثی کنید.'],
    a: `card.innerHTML =\n  '<b>' + lead.name + '</b>';\n\nrow = lead.name + ',' + lead.note;\n// =HYPERLINK("http://...")\n// runs when Excel opens it`,
    b: `card.textContent = lead.name;\n\nconst cell = v => {\n  let s = String(v);\n  if (/^[=+\\-@\\t\\r]/.test(s)) s = "'" + s;\n  return '"' + s.replace(/"/g, '""') + '"';\n};` },
];

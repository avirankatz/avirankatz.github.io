import { solve } from './solar-model.mjs';
const el = (id) => document.getElementById(id);
const number = (x) => String(+x.toFixed(1));
const clock = (h) => String((h + 6) % 24).padStart(2, '0') + ':00';
const labels = {
  en: {
    title: 'The night shift',
    question:
      'This roof generates 24 kWh a day. The building uses 24 kWh. How much electricity does it still buy?',
    modelNote: 'Illustrative day, kWh per hour',
    dayLabel: 'Day shift',
    nightLabel: 'Night shift',
    fromGrid: 'kWh from the grid',
    capacityLabel: 'Battery capacity',
    directLabel: 'Solar used',
    storedLabel: 'Battery',
    gridLabel: 'Grid',
    roofLabel: 'Solar output',
    how: 'See the assumptions and hourly data',
    method:
      'This example uses two fictional schedules. Each runs from 06:00 to 06:00 the next day. The work shift moves by 12 hours. Each hour the roof supplies demand first. Surplus charges an empty-at-sunrise battery, then flows to the grid. The battery covers later shortfalls before the grid does.',
    caution:
      'Capacity is usable energy. The model assumes 10% loss on charging and no discharge losses, power limits, tariffs or outages. These are illustrative numbers, independent of the Hot Sun model. All values are in kWh. Hourly figures are rounded separately.',
    call: 'Have a model people need to use?',
    bio: 'I’m Aviran Katz. I worked with NZO on a solar and storage simulation and led development of Hot Sun. I build tools like this with researchers and product teams.',
    portfolio: 'See my work',
    contact: 'Discuss a project',
    copyLabel: 'Share',
    headings: ['Hour', 'Solar', 'Use', 'Direct', 'Battery out', 'Grid in', 'Grid out', 'Loss', 'Stored at end'],
  },
  he: {
    title: 'משמרת לילה',
    question: 'הגג מייצר 24 קוט״ש ביום. הבניין צורך בדיוק 24 קוט״ש. כמה חשמל הוא עדיין קונה מהרשת?',
    modelNote: 'יום לדוגמה, קוט״ש בכל שעה',
    dayLabel: 'משמרת יום',
    nightLabel: 'משמרת לילה',
    fromGrid: 'קוט״ש מהרשת',
    capacityLabel: 'קיבולת הסוללה',
    directLabel: 'ישירות מהגג',
    storedLabel: 'מהסוללה',
    gridLabel: 'מהרשת',
    roofLabel: 'ייצור סולארי',
    how: 'איך זה עובד ונתונים לפי שעה',
    method:
      'שני תרחישים להמחשה, משש בבוקר ועד שש בבוקר למחרת. הזזנו את שעות העבודה ב־12 שעות. בכל שעה משתמשים קודם בחשמל מהגג. העודפים טוענים את הסוללה, שמתחילה את היום ריקה, והשאר עובר לרשת. כשהייצור לא מספיק, משתמשים קודם בחשמל מהסוללה ואחר כך קונים מהרשת.',
    caution:
      'הקיבולת היא כמות האנרגיה הזמינה לשימוש. הנחנו אובדן של 10% בטעינה ופריקה ללא הפסדים. התעלמנו ממגבלות הספק, מתעריפים ומהפסקות חשמל. הנתונים להמחשה בלבד ואינם מבוססים על המודל של Hot Sun. כל הערכים בקוט״ש, בעיגול נפרד לכל שעה.',
    call: 'יש לכם מודל שצריך להגיע לשטח?',
    bio: 'אני אבירן כץ. יחד עם צוות NZO תכננתי סימולציה של ייצור סולארי ואגירה והובלתי את הפיתוח של Hot Sun. אני עובד עם צוותי מחקר ומוצר על כלים שעוזרים לאנשים לקבל החלטות.',
    portfolio: 'לעוד פרויקטים',
    contact: 'נדבר על הפרויקט',
    copyLabel: 'שיתוף',
    headings: ['שעה', 'ייצור', 'צריכה', 'מהגג', 'מהסוללה', 'מהרשת', 'לרשת', 'אובדן', 'יתרה בסוף השעה'],
  },
};
const range = el('capacity');
let he, night;
function loadScenario() {
  const params = new URLSearchParams(location.hash.slice(1));
  he = params.get('lang') === 'he';
  night = params.get('shift') === 'night';
  range.value = Math.max(0, Math.min(Number(range.max), Math.round(Number(params.get('battery')) || 0)));
  render();
}
function plot({ hours }) {
  const compact = el('plot').clientWidth < 480;
  const W = compact ? 370 : 640,
    H = compact ? 178 : 235,
    left = 23,
    base = H - 28;
  const step = (W - left - 3) / 24,
    k = (base - 9) / 4.5;
  const x = (i) => left + i * step;
  const y = (n) => base - k * n;
  let s = '<g font-size="' + (compact ? 12 : 14) + '" font-family="DM, Arial, sans-serif" fill="currentColor">';
  for (let j = 0; j <= 4; j++) {
    s += `<path d="M${left} ${y(j)}H${W - 3}" stroke="var(--line)"/><text x="12" y="${y(j) + 4}" text-anchor="end">${j}</text>`;
  }
  for (let i = 0; i <= 24; i += 6) {
    const anchor = i === 0 ? 'start' : i === 24 ? 'end' : 'middle';
    s += `<text x="${x(i)}" y="${H - 7}" text-anchor="${anchor}">${clock(i)}</text>`;
  }
  let path = 'M' + left + ' ' + base;
  hours.forEach((h, i) => {
    let sum = 0;
    const tip = he
      ? `${clock(i)} · ייצור ${number(h.pv)} · צריכה ${number(h.use)} · מהרשת ${number(h.grid)}`
      : `${clock(i)} · Solar ${number(h.pv)} · Use ${number(h.use)} · Grid ${number(h.grid)} kWh`;
    s += '<g><title>' + tip + '</title>';
    for (const [n, color] of [
      [h.direct, 'sun'],
      [h.battery, 'cell'],
      [h.grid, 'grid'],
    ]) {
      if (n < 0.0001) continue;
      sum += n;
      s += `<rect x="${x(i) + step * 0.085}" y="${y(sum)}" width="${step * 0.83}" height="${k * n}" fill="var(--${color})"/>`;
    }
    s += `<rect x="${x(i)}" y="0" width="${step}" height="${base}" fill="transparent"/></g>`;
    if (i < 12) path += 'V' + y(h.pv) + 'H' + x(i + 1);
  });
  el('plot').setAttribute('viewBox', `0 0 ${W} ${H}`);
  el('plot').innerHTML =
    s +
    `<path d="${path}V${base}" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="4 3" pointer-events="none"/></g>`;
  el('plot').setAttribute(
    'aria-label',
    he
      ? 'צריכת חשמל וייצור סולארי לפי שעה. הנתונים המלאים בטבלה למטה.'
      : 'Hourly electricity use and solar output in kWh. Full table below.'
  );
}
function render() {
  const lang = he ? 'he' : 'en',
    L = labels[lang];
  document.documentElement.lang = lang;
  document.documentElement.dir = he ? 'rtl' : 'ltr';
  document.documentElement.classList.toggle('night', night);
  document.title = L.title + ' — Aviran Katz';
  for (const [id, value] of Object.entries(L)) if (id !== 'headings') el(id).textContent = value;
  el('language').lang = he ? 'en' : 'he';
  el('language').textContent = he ? 'English' : 'עברית';
  el('day').setAttribute('aria-pressed', String(!night));
  el('night').setAttribute('aria-pressed', String(night));
  document.querySelector('.choice').setAttribute('aria-label', he ? 'בחירת משמרת' : 'Work schedule');
  el('shareText').hidden = true;
  const cap = Number(range.value),
    result = solve(night, cap),
    t = result.totals;
  el('imported').textContent = number(t.grid);
  range.style.setProperty('--pct', (cap * 100) / Number(range.max) + '%');
  el('size').textContent = cap + (he ? ' קוט״ש' : ' kWh');
  range.setAttribute('aria-valuetext', el('size').textContent);
  const before = Math.round(solve(night, 0).totals.grid);
  const explanation = he
    ? cap
      ? cap > t.battery + 1e-6
        ? 'אין עודפי שמש נוספים לטעינה. סוללה גדולה יותר לא תעזור כאן.'
        : `בלי הסוללה קנינו ${before} קוט״ש. חסכנו ${number(t.battery)} קוט״ש מהרשת.`
      : night
        ? 'פי 5 ממשמרת היום, באותה צריכה יומית.'
        : 'מה יקרה אם נעביר את העבודה ללילה?'
    : cap
      ? cap > t.battery + 1e-6
        ? 'All surplus solar goes to storage. A bigger battery won’t help here.'
        : `Down from ${before} kWh. The battery supplies ${number(t.battery)} kWh after sunset.`
      : night
        ? '5× the day shift’s grid imports. Daily use is identical.'
        : 'Switch to the night shift. What changes?';
  el('insight').textContent = explanation;
  el('flow').textContent = !cap
    ? he
      ? `הגג סיפק ישירות ${number(t.direct)} קוט״ש. העברנו לרשת ${number(t.sold)} קוט״ש ביום וקנינו אותם בחזרה בלילה.`
      : `The roof supplied ${number(t.direct)} kWh directly. We exported ${number(t.sold)} kWh in daylight and bought the same amount back after dark.`
    : he
      ? `מתוך 24 קוט״ש, ${number(t.direct)} הגיעו ישירות מהגג ו־${number(t.battery)} מהסוללה. העברנו ${number(t.sold)} לרשת ואיבדנו ${number(t.loss)} בטעינה.`
      : `Of 24 kWh used, ${number(t.direct)} came straight from the roof and ${number(t.battery)} from storage. We exported ${number(t.sold)} kWh. Charging losses were ${number(t.loss)} kWh.`;
  plot(result);
  el('head').innerHTML = '<tr>' + L.headings.map((h) => '<th scope="col">' + h + '</th>').join('') + '</tr>';
  const line = (h, key) =>
    `<tr><th scope="row">${key}</th>` +
    Object.values(h)
      .map((n) => '<td>' + number(n) + '</td>')
      .join('') +
    '</tr>';
  el('hours').innerHTML = result.hours.map((h, i) => line(h, clock(i))).join('');
  el('sums').innerHTML = line(t, he ? 'סה״כ' : 'Total');
  el('contact').href =
    'mailto:aviran.katz@gmail.com?subject=' +
    encodeURIComponent(he ? 'פרויקט בעקבות משמרת לילה' : 'A project after The night shift') +
    '&body=' +
    encodeURIComponent(
      he ? 'היי אבירן,\nההחלטה שאנחנו רוצים להקל עליה היא ' : 'Hi Aviran,\nThe decision we want to make easier is '
    );
  const hash = new URLSearchParams({ shift: night ? 'night' : 'day', battery: String(cap), lang });
  if (location.hash !== '#' + hash) history.replaceState(null, '', '#' + hash);
}
el('language').onclick = () => {
  he = !he;
  render();
};
el('day').onclick = () => {
  night = false;
  render();
};
el('night').onclick = () => {
  night = true;
  render();
};
range.oninput = render;
let toast;
el('copy').onclick = async () => {
  const link = location.href;

  try {
    if (navigator.share) {
      await navigator.share({ title: document.title, url: link });
      return;
    }
    await navigator.clipboard.writeText(link);
    el('copyLabel').textContent = he ? 'הועתק' : 'Copied';
    clearTimeout(toast);
    toast = setTimeout(() => (el('copyLabel').textContent = he ? 'שיתוף' : 'Share'), 1800);
  } catch (e) {
    if (e.name === 'AbortError') return;
    const field = el('shareText');
    field.value = link;
    field.hidden = false;
    field.select();
  }
};
window.addEventListener('resize', () => plot(solve(night, Number(range.value))));
window.addEventListener('hashchange', loadScenario);
loadScenario();

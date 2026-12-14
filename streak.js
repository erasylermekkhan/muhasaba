// Data format and streak rules. No DOM here, so test.js can run it under node.
//
// Streak ("огонёк") rules, computed from history every time, never stored:
// - An item is "daily" when times >= number of its allowed weekdays: it is required on each allowed day.
// - Any value above 0 counts as done for that day. times = 0 means no requirement.
// - All daily items done: +1. Only something done: one such day a week is forgiven (if forgive is on).
//   Nothing done, or a second partial day: 0. A day with nothing required changes nothing.
// - Other items are judged once their last allowed day of the week is over: done on fewer than `times`
//   allowed days, or a weekly norm not reached on allowed days: 0.
// - Skip days ("пропуск по причине") neither grow nor break; weekly rules are not judged that week.
// - Today is never held against the user. Weekly rules skip a week that started before the history
//   or before the item was created.

const pad = n => String(n).padStart(2, '0');
const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromKey = k => new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10));
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const weekday = d => (d.getDay() + 6) % 7; // Monday = 0
const monday = d => addDays(d, -weekday(d));
const markOf = (data, day, id) => Number(data.days[day]?.[id]) || 0;
const isDaily = item => item.times > 0 && item.times >= item.days.length;

function streak(data, todayKey) {
  const first = Object.keys(data.days).filter(k => Object.values(data.days[k]).some(v => v > 0)).sort()[0];
  let current = 0, best = 0, forgiven = false;
  if (!first || first > todayKey) return { current, best };

  for (let d = fromKey(first); key(d) <= todayKey; d = addDays(d, 1)) {
    const k = key(d), wd = weekday(d), past = k < todayKey, start = key(monday(d));
    if (wd === 0) forgiven = false;
    const existing = data.items.filter(i => !i.createdAt || i.createdAt <= k);

    if (!data.excused[k]) {
      const daily = existing.filter(i => isDaily(i) && i.days.includes(wd));
      const done = daily.filter(i => markOf(data, k, i.id) > 0).length;
      if (daily.length && done === daily.length) current++;
      else if (daily.length && past) {
        const anything = existing.some(i => markOf(data, k, i.id) > 0);
        if (anything && data.forgive && !forgiven) forgiven = true;
        else current = 0;
      }
    }

    if (past && first <= start) {
      for (const item of existing) {
        if (Math.max(...item.days) !== wd || (item.createdAt && item.createdAt > start)) continue;
        const week = Array.from({ length: 7 }, (_, i) => key(addDays(monday(d), i))).slice(0, wd + 1);
        if (week.some(day => data.excused[day])) continue;
        const values = item.days.map(i => markOf(data, week[i], item.id));
        const tooFewDays = !isDaily(item) && values.filter(v => v > 0).length < item.times;
        const belowNorm = item.norm > 0 && values.reduce((a, b) => a + b, 0) < item.norm;
        if (tooFewDays || belowNorm) current = 0;
      }
    }
    best = Math.max(best, current);
  }
  return { current, best };
}

const ICONS = ['book', 'books', 'sun', 'sunset', 'moon', 'run', 'drop', 'heart', 'star', 'pencil'];
const guessIcon = name => [['коран', 'book'], ['книг', 'books'], ['утрен', 'sun'], ['вечер', 'sunset'],
  ['тахад', 'moon'], ['ораз', 'drop'], ['пост', 'drop'], ['спорт', 'run']]
  .find(([part]) => name.toLowerCase().includes(part))?.[1] ?? 'star';
const whole = (v, max) => Math.min(max, Math.max(0, Math.round(Number(v)) || 0));

// Accepts the first version ({type: 'pages', min}) and the current one; returns null for anything else.
// Used for stored data and for restored backups, so every field is checked.
function migrate(raw) {
  if (!raw || !Array.isArray(raw.items) || !raw.days || typeof raw.days !== 'object') return null;
  if (!raw.items.every(i => i && typeof i.id === 'string' && typeof i.name === 'string'
    && ['check', 'pages', 'count'].includes(i.type))) return null;
  const items = raw.items.map(i => {
    const type = i.type === 'check' ? 'check' : 'count';
    const days = [...new Set(Array.isArray(i.days) ? i.days : [0, 1, 2, 3, 4, 5, 6])]
      .filter(n => Number.isInteger(n) && n >= 0 && n < 7).sort();
    const item = {
      id: i.id, name: i.name, type,
      days: days.length ? days : [0, 1, 2, 3, 4, 5, 6],
      // Old check items kept "days per week" in min; old page items kept the weekly page norm there.
      times: whole(i.times ?? (type === 'check' ? i.min : 0), 7),
      norm: type === 'count' ? whole(i.norm ?? i.min, 99999) : 0,
      icon: ICONS.includes(i.icon) ? i.icon : guessIcon(i.name),
      unit: i.type === 'pages' || i.unit === 'стр.' ? 'стр.' : '',
    };
    item.times = Math.min(item.times, item.days.length);
    if (typeof i.createdAt === 'string') item.createdAt = i.createdAt;
    return item;
  });
  return {
    version: 2, items, days: raw.days,
    excused: raw.excused && typeof raw.excused === 'object' ? raw.excused : {},
    forgive: raw.forgive !== false,
    theme: ['light', 'dark'].includes(raw.theme) ? raw.theme : 'auto',
    lang: ['kk', 'en'].includes(raw.lang) ? raw.lang : 'ru',
  };
}

function defaults() {
  const items = [['Коран', 'count', 7, 'стр.'], ['Книги', 'count', 0, 'стр.'], ['Утренние азкары', 'check', 7],
    ['Вечерние азкары', 'check', 7], ['Тахаджуд', 'check', 2], ['Ораза', 'check', 2]]
    .map(([name, type, times, unit], n) => ({ id: 'i' + n, name, type, times, unit }));
  return migrate({ items, days: {} });
}

if (typeof module !== 'undefined') module.exports = { streak, migrate, defaults, key, addDays };

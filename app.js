const STORE = 'tracker-v1'; // same name as the first version, so its marks are picked up
const $ = id => document.getElementById(id);
let WEEKDAYS = [];

// Line icons drawn inside the app, so it works offline and asks no other site for anything.
const SVG = {
  book: '<path d="M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14"/>',
  books: '<path d="M4 4h4v16H4zM8 4h4v16H8zM14 5l4-1 3 15-4 1z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/>',
  sunset: '<path d="M7 17a5 5 0 0110 0M3 17h18M7 21h10M12 4v5M9 7l3 3 3-3"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.500z"/>',
  run: '<circle cx="14" cy="4.500" r="2"/><path d="M8 11l3-3 3 2 2 3 3 1M13 10l-2 5 3 3v4M11 15l-3 3H4"/>',
  drop: '<path d="M12 3s6 6.500 6 11a6 6 0 01-12 0c0-4.500 6-11 6-11z"/>',
  heart: '<path d="M12 20s-8-4.500-8-10.500A4.500 4.500 0 0112 7a4.500 4.500 0 018 2.500C20 15.500 12 20 12 20z"/>',
  star: '<path d="M12 3l2.700 5.700 6.300.800-4.600 4.300 1.200 6.200-5.600-3.100L6.400 20l1.200-6.200L3 9.500l6.300-.800z"/>',
  pencil: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
  flame: '<path d="M12 3c1 4 6 6 6 11a6 6 0 01-12 0c0-2 1-3.500 2-4.500 0 2 1 3 2 3 0-4 0-6.500 2-9.500z"/>',
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
  calendar: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>',
  chart: '<path d="M5 20V11M12 20V4M19 20v-6"/>',
  settings: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.500l3 3 5-6"/>',
  circle: '<circle cx="12" cy="12" r="9"/>',
  backup: '<path d="M12 3v11M7.500 10l4.500 4.500L16.500 10M5 20h14"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  left: '<path d="M15 5l-7 7 7 7"/>',
  right: '<path d="M9 5l7 7-7 7"/>',
};

// All user text goes through textContent, so names from a backup file cannot inject HTML.
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}
// Only the constant strings above are ever parsed as markup.
function icon(name) {
  const t = document.createElement('template');
  t.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${SVG[name]}</svg>`;
  return t.content.firstChild;
}

function load() {
  const raw = localStorage.getItem(STORE);
  if (!raw) return defaults();
  try {
    const old = JSON.parse(raw);
    const next = migrate(old);
    if (next) {
      if (!old.version) localStorage.setItem(STORE + '-first-version', raw); // untouched copy, just in case
      return next;
    }
  } catch {}
  localStorage.setItem(STORE + '-broken', raw); // keep the damaged data instead of overwriting it
  return defaults();
}

let data = load();

function save() {
  try { localStorage.setItem(STORE, JSON.stringify(data)); }
  catch { alert(t('saveFail')); }
}

const today = () => addDays(new Date(), 0);
const value = (day, id) => Number(data.days[day]?.[id]) || 0;
const fmt = formatDate;
const weekDates = d => Array.from({ length: 7 }, (_, i) => addDays(monday(d), i));
const amount = (item, v) => item.unit ? `${v} ${t('pages')}` : `${v}`;

let selected = today(), shownMonth, shownDay, shownWeek, screen = 'home';

function setValue(id, v) {
  const day = key(selected);
  data.days[day] ??= {};
  data.days[day][id] = Math.min(9999, Math.max(0, Math.round(v) || 0));
  save();
  render();
}

// ---------- Today ----------

function weekProgress(item) {
  const values = weekDates(selected).filter((_, i) => item.days.includes(i)).map(d => value(key(d), item.id));
  const sum = values.reduce((a, b) => a + b, 0);
  if (item.norm) return { text: t('weekOfNorm', { a: sum, b: amount(item, item.norm) }), part: sum / item.norm };
  const count = values.filter(v => v > 0).length;
  if (item.times) return { text: t('daysOf', { a: count, b: item.times }), part: count / item.times };
  return { text: t('weekTotal', { a: item.type === 'check' ? t('days', { n: count }) : amount(item, sum) }) };
}

function tile(item) {
  const v = value(key(selected), item.id);
  const name = el('span', { className: 'name' }, icon(item.icon), item.name);
  const { text, part } = weekProgress(item);
  const progress = el('span', { className: 'progress' }, el('div', { textContent: text }));
  if (part !== undefined) {
    const fill = el('i');
    fill.style.width = Math.min(100, part * 100) + '%';
    progress.append(el('div', { className: 'bar' }, fill));
  }
  const state = v ? 'tile on' : 'tile';

  if (item.type === 'check') {
    const button = el('button', { type: 'button', className: state, onclick: () => setValue(item.id, v ? 0 : 1) },
      name, el('span', { className: 'mark' }, icon(v ? 'check' : 'circle')), progress);
    button.setAttribute('aria-pressed', !!v);
    return button;
  }
  const input = el('input', { inputMode: 'numeric', maxLength: 4, value: v || '', placeholder: '0', onchange: e => setValue(item.id, e.target.value) });
  input.setAttribute('aria-label', item.name);
  return el('div', { className: state }, name, el('div', { className: 'entry' }, input), progress);
}

function renderHome() {
  const day = key(selected), isToday = day === key(today());
  $('dayTitle').textContent = fmt(selected, { weekday: isToday ? undefined : 'short', day: 'numeric', month: 'long' });
  const { current, best } = streak(data, key(today()));
  $('flame').className = current ? 'flame lit' : 'flame';
  $('flame').replaceChildren(icon('flame'), `${current}`, el('small', { textContent: ' ' + t('best', { n: best }) }));
  $('toToday').hidden = isToday;
  const empty = !data.items.length;
  $('hint').textContent = t('hint');
  $('hint').hidden = empty || data.items.some(i => i.times > 0);
  $('skip').hidden = empty;
  $('items').replaceChildren(...data.items.map(item => {
    const node = tile(item);
    node.dataset.id = item.id;
    return node;
  }));
  $('skip').setAttribute('aria-pressed', !!data.excused[day]);
  $('skip').textContent = t(data.excused[day] ? 'skipped' : 'skip');
}

// Press and hold a tile for half a second, then drag it to a new place. A short tap still marks the task.
const HOLD_MS = 500, MOVE_LIMIT = 10;
let dragging = null, justDragged = false;

function dragTiles(down) {
  const tile = down.target.closest('.tile');
  if (!tile || down.target.closest('input') || (down.pointerType === 'mouse' && down.button !== 0)) return;
  const first = tile.getBoundingClientRect();
  const grab = { x: down.clientX - first.left, y: down.clientY - first.top };
  let x = down.clientX, y = down.clientY, scroller = 0;

  const follow = () => {
    tile.style.transform = 'none'; // measure where the tile sits without the drag offset
    const at = tile.getBoundingClientRect();
    tile.style.transform = `translate(${x - grab.x - at.left}px, ${y - grab.y - at.top}px)`;
  };
  const autoScroll = () => {
    const speed = y < 90 ? -8 : y > innerHeight - 140 ? 8 : 0;
    if (speed) { scrollBy(0, speed); follow(); }
    scroller = requestAnimationFrame(autoScroll);
  };
  const stop = () => {
    clearTimeout(timer);
    cancelAnimationFrame(scroller);
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', up);
    removeEventListener('pointercancel', up);
  };
  const timer = setTimeout(() => {
    dragging = tile;
    tile.classList.add('lifted');
    navigator.vibrate?.(15);
    follow();
    autoScroll();
  }, HOLD_MS);

  function move(e) {
    x = e.clientX; y = e.clientY;
    if (!dragging) {
      // Moving before the hold is over means scrolling, not dragging.
      if (Math.hypot(x - down.clientX, y - down.clientY) > MOVE_LIMIT) stop();
      return;
    }
    const over = [...$('items').children].find(t => {
      const r = t.getBoundingClientRect();
      return t !== tile && x > r.left && x < r.right && y > r.top && y < r.bottom;
    });
    if (over) {
      const after = [...$('items').children].indexOf(over) > [...$('items').children].indexOf(tile);
      $('items').insertBefore(tile, after ? over.nextSibling : over);
    }
    follow();
  }
  function up() {
    stop();
    if (!dragging) return;
    dragging = null;
    tile.classList.remove('lifted');
    tile.style.transform = '';
    justDragged = true; // the release must not count as a tap
    setTimeout(() => { justDragged = false; }, 300);
    const order = [...$('items').children].map(t => t.dataset.id);
    data.items.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    save();
    render();
  }
  addEventListener('pointermove', move);
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
}
$('items').addEventListener('pointerdown', dragTiles);
$('items').addEventListener('click', e => { if (justDragged) { e.stopPropagation(); e.preventDefault(); } }, true);
$('items').addEventListener('contextmenu', e => e.preventDefault());
// While a tile is held, the page must not scroll with the finger.
addEventListener('touchmove', e => { if (dragging) e.preventDefault(); }, { passive: false });

// ---------- Calendar ----------

function renderCalendar() {
  const year = shownMonth.getFullYear(), m = shownMonth.getMonth();
  const dates = Array.from({ length: new Date(year, m + 1, 0).getDate() }, (_, i) => new Date(year, m, i + 1));
  const doneOn = d => data.items.filter(i => value(key(d), i.id) > 0);

  $('calTitle').textContent = fmt(shownMonth, { month: 'long', year: 'numeric' });
  $('calNext').disabled = key(new Date(year, m + 1, 1)) > key(today());
  $('calGrid').replaceChildren(
    ...WEEKDAYS.map(w => el('span', { className: 'muted', textContent: w })),
    ...Array.from({ length: weekday(dates[0]) }, () => el('span')),
    ...dates.map(d => {
      const done = doneOn(d).length;
      const expected = data.items.filter(i => i.days.includes(weekday(d))).length;
      const b = el('button', { type: 'button', textContent: d.getDate(), disabled: d > today(), onclick: () => { shownDay = d; renderCalendar(); } });
      b.dataset.level = done ? Math.min(4, Math.ceil(done / Math.max(1, expected) * 4)) : 0;
      b.classList.toggle('excused', !!data.excused[key(d)]);
      if (key(d) === key(shownDay)) b.setAttribute('aria-current', 'date');
      return b;
    }));

  $('calDayTitle').textContent = fmt(shownDay, { weekday: 'long', day: 'numeric', month: 'long' });
  const rows = doneOn(shownDay).map(item => el('div', { className: 'row' },
    el('span', { className: 'name' }, icon(item.icon), item.name),
    item.type === 'check' ? icon('check') : el('strong', { textContent: amount(item, value(key(shownDay), item.id)) })));
  if (data.excused[key(shownDay)]) rows.push(el('p', { className: 'muted', textContent: t('skip') }));
  $('calDay').replaceChildren(...(rows.length ? rows : [el('p', { className: 'muted', textContent: t('noMarks') })]));
}

function moveMonth(step) {
  shownMonth = new Date(shownMonth.getFullYear(), shownMonth.getMonth() + step, 1);
  const last = new Date(shownMonth.getFullYear(), shownMonth.getMonth() + 1, 0);
  shownDay = step < 0 || last < today() ? last : today();
  renderCalendar();
}

// ---------- Month: the seven columns of one week ----------

// Month view: one total per item, counted by calendar date, so weeks that cross months are split correctly.
function monthList(year, m) {
  const dates = Array.from({ length: new Date(year, m + 1, 0).getDate() }, (_, i) => new Date(year, m, i + 1));
  return el('div', { className: 'card' }, ...data.items.map(item => {
    const values = dates.map(d => value(key(d), item.id));
    const total = item.type === 'check'
      ? t('days', { n: values.filter(v => v > 0).length })
      : amount(item, values.reduce((a, b) => a + b, 0));
    return el('div', { className: 'row total' }, el('span', { className: 'name' }, icon(item.icon), item.name), el('strong', { textContent: total }));
  }));
}

let period = 'week';

function renderTotals() {
  const dates = weekDates(shownWeek);
  const middle = dates[3]; // a week belongs to the month its Thursday is in
  const short = { day: 'numeric', month: 'short' };
  $('monthTitle').textContent = fmt(middle, { month: 'long', year: 'numeric' });
  $('weekTitle').textContent = `${fmt(dates[0], short)} – ${fmt(dates[6], short)}`;
  $('weekNext').disabled = addDays(dates[0], 7) > today();
  $('monthNext').disabled = new Date(middle.getFullYear(), middle.getMonth() + 1, 1) > today();
  for (const b of $('period').children) b.setAttribute('aria-pressed', b.dataset.period === period);
  $('weekNav').hidden = period === 'month';
  if (period === 'month') return $('week').replaceChildren(monthList(middle.getFullYear(), middle.getMonth()));
  $('week').replaceChildren(...data.items.map(item => {
    const values = dates.map(d => value(key(d), item.id));
    const max = Math.max(1, ...values);
    const total = item.type === 'check'
      ? t('days', { n: values.filter(v => v > 0).length })
      : amount(item, values.reduce((a, b) => a + b, 0));
    const columns = values.map((v, i) => {
      const bar = el('i', { className: v ? 'full' : '' });
      if (v) bar.style.height = Math.max(8, v / max * 32) + 'px';
      return el('div', {}, el('b', { textContent: v ? (item.type === 'check' ? '✓' : v) : '' }), bar,
        el('span', { className: 'muted', textContent: WEEKDAYS[i] }));
    });
    return el('div', { className: 'card' },
      el('div', { className: 'row' }, el('span', { className: 'name' }, icon(item.icon), item.name), el('strong', { textContent: total })),
      el('div', { className: 'columns' }, ...columns));
  }));
}

function moveWeekMonth(step) {
  const middle = addDays(shownWeek, 3);
  // The week with the 4th of a month always has its Thursday in that month.
  const next = monday(new Date(middle.getFullYear(), middle.getMonth() + step, 4));
  shownWeek = next > today() ? monday(today()) : next;
  renderTotals();
}

// ---------- Settings ----------

function howOften(item) {
  const parts = [];
  if (item.times === 7) parts.push(t('everyDay'));
  else if (item.times) parts.push(t('perWeek', { n: item.times }));
  if (item.norm) parts.push(t('normWeek', { a: amount(item, item.norm) }));
  return parts.join(' · ') || t('notSet');
}

function renderSettings() {
  for (const name in PICKERS) {
    $(name + 'Value').replaceChildren(PICKERS[name].options()[data[name]], icon('right'));
  }
  $('forgive').checked = data.forgive;
  $('list').replaceChildren(...data.items.map(item => el('button', { type: 'button', onclick: () => openDialog(item) },
    icon(item.icon), el('span', { textContent: item.name }), el('small', { textContent: howOften(item) }))));
}

// Settings with a few choices drop a small list right under the value.
const PICKERS = {
  lang: { options: () => ({ kk: 'Қазақша', ru: 'Русский', en: 'English' }), apply: () => applyLanguage() },
  theme: { options: () => ({ auto: t('themeAuto'), light: t('themeLight'), dark: t('themeDark') }), apply: () => applyTheme() },
};
const closeMenus = except => {
  for (const menu of document.querySelectorAll('.menu')) if (menu !== except) menu.hidden = true;
};
function toggleMenu(menu) {
  closeMenus(menu);
  menu.hidden = !menu.hidden;
}

function openPicker(name) {
  const { options, apply } = PICKERS[name];
  // Only what can be switched to: the current value is already shown in the row.
  const others = Object.entries(options()).filter(([value]) => value !== data[name]);
  $(name + 'Menu').replaceChildren(...others.map(([value, label]) => el('button', { type: 'button', textContent: label, onclick: () => {
    data[name] = value;
    save();
    apply();
    closeMenus();
    render();
  } })));
  toggleMenu($(name + 'Menu'));
}

function applyTheme() {
  if (data.theme === 'auto') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = data.theme;
}

// Texts written in index.html carry data-t (content), data-aria (label for screen readers) or data-ph (placeholder).
function applyLanguage() {
  lang = data.lang;
  document.documentElement.lang = lang;
  for (const n of document.querySelectorAll('[data-t]')) n.textContent = t(n.dataset.t);
  for (const n of document.querySelectorAll('[data-aria]')) n.setAttribute('aria-label', t(n.dataset.aria));
  for (const n of document.querySelectorAll('[data-ph]')) n.placeholder = t(n.dataset.ph);
  WEEKDAYS = weekDates(today()).map(d => fmt(d, { weekday: 'short' }).toLowerCase());
  $('dayPicker').replaceChildren(...WEEKDAYS.map((d, i) => choice('checkbox', 'day', i, d, d)));
}

// ---------- New / edit item window ----------

const form = $('form'), fields = form.elements;
let editing = null, times = 7;

function choice(type, name, val, content, label) {
  const input = el('input', { type, name, value: val });
  input.setAttribute('aria-label', label);
  return el('label', {}, input, el('span', {}, content));
}
$('iconPicker').append(...ICONS.map(n => choice('radio', 'icon', n, icon(n), n)));
const dayBoxes = () => [...form.querySelectorAll('[name="day"]')];

function updateForm() {
  times = Math.min(times, dayBoxes().filter(b => b.checked).length);
  $('timesLabel').textContent = times === 7 ? `${t('everyDay')} (7)` : times ? t('days', { n: times }) : t('notSet');
  $('countFields').hidden = fields.type.value !== 'count';
}

function openDialog(item) {
  editing = item;
  form.reset();
  $('formTitle').textContent = t(item ? 'editItem' : 'newItem');
  $('submit').textContent = t(item ? 'save' : 'add');
  $('remove').hidden = !item;
  fields.name.value = item?.name ?? '';
  fields.icon.value = item?.icon ?? 'star';
  fields.type.value = item?.type ?? 'check';
  // Changing the type of an item with history would turn its numbers into checkmarks or back.
  const marked = !!item && Object.values(data.days).some(d => d[item.id] > 0);
  for (const radio of fields.type) radio.disabled = marked && radio.value !== item.type;
  times = item?.times ?? 7;
  for (const box of dayBoxes()) box.checked = item ? item.days.includes(+box.value) : true;
  fields.norm.value = item?.norm || '';
  updateForm();
  $('dialog').showModal();
}

form.onchange = e => {
  // Ticking more days of an "every day" item keeps it "every day".
  if (e.target.name === 'day') {
    const count = dayBoxes().filter(b => b.checked).length;
    if (times >= count - (e.target.checked ? 1 : 0)) times = count;
  }
  updateForm();
};
$('less').onclick = () => { times = Math.max(0, times - 1); updateForm(); };
$('more').onclick = () => { times = Math.min(7, times + 1); updateForm(); };
$('close').onclick = () => $('dialog').close();

form.onsubmit = e => {
  e.preventDefault();
  const name = fields.name.value.trim();
  const days = dayBoxes().filter(b => b.checked).map(b => +b.value);
  if (!name) return alert(t('needName'));
  if (!days.length) return alert(t('needDay'));
  const type = fields.type.value;
  const changes = {
    name, type, days, times, icon: fields.icon.value,
    norm: type === 'count' ? Math.min(99999, parseInt(fields.norm.value, 10) || 0) : 0,
  };
  if (editing) Object.assign(editing, changes);
  else data.items.push({ id: 'i' + Date.now(), unit: '', createdAt: key(today()), ...changes });
  save();
  $('dialog').close();
  render();
};

$('remove').onclick = () => {
  if (!confirm(t('confirmRemove', { a: editing.name }))) return;
  data.items = data.items.filter(i => i !== editing);
  save();
  $('dialog').close();
  render();
};

// ---------- Screens and buttons ----------

const screens = { home: renderHome, history: renderCalendar, totals: renderTotals, settings: renderSettings };
const render = () => screens[screen]();

function showScreen(name) {
  screen = name;
  if (name === 'history') {
    shownDay = selected;
    shownMonth = new Date(selected.getFullYear(), selected.getMonth(), 1);
  }
  if (name === 'totals') shownWeek = monday(selected);
  for (const id in screens) $(id).hidden = id !== name;
  for (const b of $('tabs').children) b.setAttribute('aria-current', b.dataset.screen === name ? 'page' : 'false');
  render();
  window.scrollTo(0, 0);
}

for (const b of $('tabs').children) {
  b.append(icon({ home: 'home', history: 'calendar', totals: 'chart', settings: 'settings' }[b.dataset.screen]));
  b.onclick = () => {
    if (b.dataset.screen === 'home') selected = today();
    showScreen(b.dataset.screen);
  };
}
for (const [id, name] of [['addItem', 'plus'], ['backupButton', 'backup'], ['close', 'close'], ['editDay', 'pencil'], ['calPrev', 'left'], ['calNext', 'right'],
  ['monthPrev', 'left'], ['monthNext', 'right'], ['weekPrev', 'left'], ['weekNext', 'right']]) $(id).append(icon(name));

for (const b of $('period').children) b.onclick = () => { period = b.dataset.period; renderTotals(); };
$('addItem').onclick = () => openDialog(null);
$('toToday').onclick = () => { selected = today(); render(); };
$('skip').onclick = () => {
  const day = key(selected);
  if (data.excused[day]) delete data.excused[day];
  else data.excused[day] = true;
  save();
  render();
};
$('calPrev').onclick = () => moveMonth(-1);
$('calNext').onclick = () => moveMonth(1);
$('editDay').onclick = () => { selected = shownDay; showScreen('home'); };
$('weekPrev').onclick = () => { shownWeek = addDays(shownWeek, -7); renderTotals(); };
$('weekNext').onclick = () => { shownWeek = addDays(shownWeek, 7); renderTotals(); };
$('monthPrev').onclick = () => moveWeekMonth(-1);
$('monthNext').onclick = () => moveWeekMonth(1);
$('pickLang').onclick = () => openPicker('lang');
$('pickTheme').onclick = () => openPicker('theme');
$('backupButton').onclick = () => toggleMenu($('backupMenu'));
$('importButton').onclick = () => { closeMenus(); $('import').click(); };
// A tap anywhere else closes an open list.
document.addEventListener('click', e => { if (!e.target.closest('.dropdown')) closeMenus(); });
$('forgive').onchange = () => { data.forgive = $('forgive').checked; save(); };

$('export').onclick = async () => {
  closeMenus();
  const file = new File([JSON.stringify(data)], `tracker-${key(new Date())}.json`, { type: 'application/json' });
  // iPhone home-screen apps handle the share sheet better than a download link.
  if (navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] }).catch(() => {});
  const a = el('a', { href: URL.createObjectURL(file), download: file.name });
  a.click();
  URL.revokeObjectURL(a.href);
};

$('import').onchange = async e => {
  try {
    const next = migrate(JSON.parse(await e.target.files[0].text()));
    if (!next) throw new Error('bad file');
    if (!confirm(t('confirmImport'))) return;
    data = next;
    save();
    applyTheme();
    applyLanguage();
    render();
  } catch {
    alert(t('badFile'));
  } finally {
    e.target.value = '';
  }
};

// After midnight, or when the app is reopened the next day, jump to the new day.
let openedOn = key(new Date());
document.addEventListener('visibilitychange', () => {
  if (document.hidden || key(new Date()) === openedOn) return;
  openedOn = key(new Date());
  selected = today();
  showScreen(screen);
});

navigator.storage?.persist?.();
navigator.serviceWorker?.register('sw.js');
applyTheme();
applyLanguage();
showScreen('home');

const KEY = 'tracker-v1';
const $ = id => document.getElementById(id);

const defaults = () => ({
  items: [
    ['Коран', 'pages'], ['Книги', 'pages'], ['Утренние азкары', 'check'],
    ['Вечерние азкары', 'check'], ['Тахаджуд', 'check'], ['Ораза', 'check'],
  ].map(([name, type], i) => ({ id: 'i' + i, name, type, min: 0 })),
  days: {}, // { '2026-12-13': { itemId: number } }, a checkmark is 1
});

const isValid = d => d && Array.isArray(d.items) && d.days && typeof d.days === 'object'
  && d.items.every(i => i && typeof i.id === 'string' && typeof i.name === 'string' && ['check', 'pages'].includes(i.type));

function load() {
  const raw = localStorage.getItem(KEY);
  if (!raw) return defaults();
  try {
    const data = JSON.parse(raw);
    if (isValid(data)) return data;
  } catch {}
  localStorage.setItem(KEY + '-broken', raw); // keep the damaged data instead of overwriting it
  return defaults();
}

let data = load();

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); }
  catch { alert('Не получилось сохранить. Проверь, есть ли место и не включён ли частный доступ.'); }
}

// Local dates, not UTC: a mark made after midnight belongs to the new day.
const key = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const monday = d => addDays(d, -((d.getDay() + 6) % 7));
const value = (day, id) => Number(data.days[day]?.[id]) || 0;
const sum = (dates, id) => dates.reduce((s, d) => s + value(key(d), id), 0);
const fmt = (d, opts) => d.toLocaleDateString('ru-RU', opts);
const unit = item => item.type === 'pages' ? 'стр.' : 'дн.';

let selected = addDays(new Date(), 0);

function setValue(id, v) {
  const day = key(selected);
  data.days[day] ??= {};
  data.days[day][id] = Math.min(9999, Math.max(0, Math.round(v) || 0));
  save();
  render();
}

// All user text goes through textContent, so names from a backup file cannot inject HTML.
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function render() {
  const today = addDays(new Date(), 0);
  const start = monday(selected);
  const week = Array.from({ length: 7 }, (_, i) => addDays(start, i));

  $('weekTitle').textContent = `${fmt(week[0], { day: 'numeric', month: 'short' })} – ${fmt(week[6], { day: 'numeric', month: 'short' })}`;
  $('next').disabled = addDays(start, 7) > today;

  $('days').replaceChildren(...week.map(d => {
    const b = el('button', { type: 'button', disabled: d > today, onclick: () => { selected = d; render(); } },
      el('div', { textContent: fmt(d, { weekday: 'short' }) }), el('div', { textContent: d.getDate() }));
    b.setAttribute('aria-pressed', key(d) === key(selected));
    return b;
  }));

  const withMin = data.items.filter(i => i.min > 0);
  const met = withMin.filter(i => sum(week, i.id) >= i.min).length;
  $('weekTotal').textContent = withMin.length
    ? `Выполнено ${met} из ${withMin.length}`
    : 'Задай свои минимумы в настройках внизу';

  $('dayTitle').textContent = key(selected) === key(today) ? 'Сегодня' : fmt(selected, { weekday: 'long', day: 'numeric', month: 'long' });

  $('items').replaceChildren(...data.items.map(item => {
    const v = value(key(selected), item.id);
    const total = sum(week, item.id);
    const done = item.min > 0 && total >= item.min;

    let control;
    if (item.type === 'check') {
      control = el('button', { type: 'button', className: 'check', textContent: v ? '✓' : '', onclick: () => setValue(item.id, v ? 0 : 1) });
      control.setAttribute('aria-pressed', !!v);
      control.setAttribute('aria-label', item.name);
    } else {
      const input = el('input', { type: 'number', inputMode: 'numeric', min: 0, value: v || '', placeholder: '0', onchange: e => setValue(item.id, e.target.value) });
      input.setAttribute('aria-label', item.name + ', страниц');
      control = el('div', { className: 'stepper' },
        el('button', { type: 'button', textContent: '−', onclick: () => setValue(item.id, v - 1) }),
        input,
        el('button', { type: 'button', textContent: '+', onclick: () => setValue(item.id, v + 1) }));
    }

    const status = item.min > 0
      ? `За неделю: ${total} из ${item.min} ${unit(item)}${done ? ', выполнено' : ''}`
      : `За неделю: ${total} ${unit(item)}`;
    const card = el('div', { className: 'card' },
      el('div', { className: 'row' },
        el('div', {}, el('strong', { textContent: item.name }), el('div', { className: done ? 'muted done' : 'muted', textContent: status })),
        control));
    if (item.min > 0) card.append(el('progress', { max: item.min, value: total }));
    return card;
  }));

  // Month totals are counted by calendar date, so weeks that cross months are split correctly.
  const month = Array.from({ length: new Date(selected.getFullYear(), selected.getMonth() + 1, 0).getDate() },
    (_, i) => new Date(selected.getFullYear(), selected.getMonth(), i + 1));
  $('monthTitle').textContent = 'Итого за ' + fmt(selected, { month: 'long' });
  $('month').replaceChildren(...data.items.map(item => el('div', { className: 'row' },
    el('span', { textContent: item.name }), el('strong', { textContent: `${sum(month, item.id)} ${unit(item)}` }))));
}

// Rebuilt only when the list changes, so typing in a minimum field is never interrupted.
function renderSettings() {
  $('edit').replaceChildren(...data.items.map(item => {
    const max = item.type === 'check' ? 7 : 9999;
    const min = el('input', { type: 'number', inputMode: 'numeric', min: 0, max, value: item.min || '', placeholder: 'нет' });
    min.onchange = () => {
      item.min = Math.min(max, Math.max(0, Math.round(min.value) || 0));
      min.value = item.min || '';
      save();
      render();
    };
    const remove = el('button', { type: 'button', className: 'link danger', textContent: 'Удалить' });
    remove.onclick = () => {
      if (!confirm(`Удалить «${item.name}» из списка?`)) return;
      data.items = data.items.filter(i => i !== item);
      save(); render(); renderSettings();
    };
    return el('div', { className: 'card' },
      el('div', { className: 'row' }, el('strong', { textContent: item.name }), remove),
      el('label', { className: 'muted' }, item.type === 'check' ? 'Минимум дней в неделю' : 'Минимум страниц в неделю', min));
  }));
}

$('prev').onclick = () => { selected = addDays(selected, -7); render(); };
$('next').onclick = () => {
  const today = addDays(new Date(), 0);
  const d = addDays(selected, 7);
  selected = d > today ? today : d;
  render();
};

$('add').onsubmit = e => {
  e.preventDefault();
  const { name, type } = e.target.elements;
  if (!name.value.trim()) return;
  data.items.push({ id: 'i' + Date.now(), name: name.value.trim(), type: type.value, min: 0 });
  e.target.reset();
  save(); render(); renderSettings();
};

$('export').onclick = async () => {
  const file = new File([JSON.stringify(data)], `tracker-${key(new Date())}.json`, { type: 'application/json' });
  // iPhone home-screen apps handle the share sheet better than a download link.
  if (navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] }).catch(() => {});
  const a = el('a', { href: URL.createObjectURL(file), download: file.name });
  a.click();
  URL.revokeObjectURL(a.href);
};

$('import').onchange = async e => {
  try {
    const next = JSON.parse(await e.target.files[0].text());
    if (!isValid(next)) throw new Error('bad file');
    if (!confirm('Заменить все текущие отметки данными из копии?')) return;
    data = next;
    save(); render(); renderSettings();
  } catch {
    alert('Это не похоже на копию трекера.');
  } finally {
    e.target.value = '';
  }
};

// After midnight, or when the app is reopened the next day, jump to the new day.
let openedOn = key(new Date());
document.addEventListener('visibilitychange', () => {
  if (document.hidden || key(new Date()) === openedOn) return;
  openedOn = key(new Date());
  selected = addDays(new Date(), 0);
  render();
});

navigator.storage?.persist?.();
navigator.serviceWorker?.register('sw.js');
render();
renderSettings();

// Run: node test.js
const assert = require('node:assert');
const { streak, migrate, defaults } = require('./streak.js');

// 2026-12-07 is a Monday.
const day = n => `2026-12-${String(n).padStart(2, '0')}`;
const item = (id, extra) => ({ id, name: id, type: 'check', times: 7, days: [0, 1, 2, 3, 4, 5, 6], ...extra });
const run = (items, marks, today, extra = {}) => {
  const days = {};
  for (const [n, ids] of Object.entries(marks)) days[day(n)] = Object.fromEntries(ids.split(' ').map(id => [id, 1]));
  return streak(migrate({ items, days, ...extra }), day(today));
};
const ab = [item('a'), item('b')];

assert.deepEqual(run(ab, {}, 9), { current: 0, best: 0 });
assert.equal(run(ab, { 7: 'a b', 8: 'a b' }, 9).current, 2, 'today is not held against the user');
assert.equal(run(ab, { 7: 'a b', 8: 'a', 9: 'a b' }, 10).current, 2, 'one partial day is forgiven');
assert.equal(run(ab, { 7: 'a b', 8: 'a', 9: 'a', 10: 'a b' }, 11).current, 1, 'a second one breaks');
assert.equal(run(ab, { 7: 'a b', 8: 'a', 9: 'a b' }, 10, { forgive: false }).current, 1, 'forgiving can be off');
assert.deepEqual(run(ab, { 7: 'a b', 9: 'a b' }, 10), { current: 1, best: 1 }, 'an empty day breaks');
assert.equal(run(ab, { 7: 'a b', 9: 'a b' }, 10, { excused: { [day(8)]: true } }).current, 2, 'a skip day');

// Weekly item: 2 times a week, Monday to Friday only.
const weekly = [item('a'), item('w', { times: 2, days: [0, 1, 2, 3, 4] })];
const everyDay = { 7: 'a w', 8: 'a', 9: 'a', 10: 'a', 11: 'a' };
assert.equal(run(weekly, everyDay, 11).current, 5, 'not judged before the last allowed day is over');
assert.equal(run(weekly, everyDay, 12).current, 0, 'once done of two: broken after Friday');
assert.equal(run(weekly, { ...everyDay, 9: 'a w' }, 12).current, 5);
assert.equal(run(weekly, { ...everyDay, 12: 'a w' }, 13).current, 1, 'Saturday does not count toward the norm');

// Weekly norm of a count item.
const pages = [item('q', { type: 'count', norm: 5 })];
const week = Object.fromEntries([7, 8, 9, 10, 11, 12, 13].map(n => [n, 'q']));
assert.equal(run(pages, week, 14).current, 7, 'norm reached');
assert.equal(run([item('q', { type: 'count', norm: 8 })], week, 14).current, 0, 'norm not reached');

// A new item must not spoil days before it existed.
assert.equal(run([item('a'), item('n', { createdAt: day(9) })], { 7: 'a', 8: 'a', 9: 'a n' }, 10).current, 3);

// Data from the first version of the app keeps every item and mark.
const old = {
  items: [{ id: 'i0', name: 'Коран', type: 'pages', min: 70 }, { id: 'i4', name: 'Тахаджуд', type: 'check', min: 2 },
    { id: 'i5', name: 'Ораза', type: 'check', min: 0 }],
  days: { '2026-12-13': { i0: 10, i4: 1 } },
};
const moved = migrate(old);
assert.deepEqual(moved.days, old.days);
assert.deepEqual(moved.items.map(i => [i.type, i.times, i.norm, i.icon]),
  [['count', 0, 70, 'book'], ['check', 2, 0, 'moon'], ['check', 0, 0, 'drop']]);
assert.equal(moved.items[0].presets, undefined, 'ready-made numbers were removed');
assert.deepEqual(migrate(moved), moved, 'migrating twice changes nothing');
assert.equal(migrate({ items: [{}], days: {} }), null);
assert.equal(defaults().items.length, 0, 'a new user starts empty');

// Every text has all three languages with the same {placeholders}.
const { TEXT, LANGS } = require('./i18n.js');
for (const [name, list] of Object.entries(TEXT)) {
  assert.equal(list.filter(Boolean).length, LANGS.length, name);
  assert.equal(new Set(list.map(text => (text.match(/\{\w+\}/g) || []).sort().join())).size, 1, name);
}
assert.equal(migrate({ items: [], days: {}, lang: 'kk' }).lang, 'kk', 'the chosen language is kept');

const { formatDate, setLang } = require('./i18n.js');
setLang('kk');
const monday14 = new Date(2026, 11, 14);
assert.equal(formatDate(monday14, { day: 'numeric', month: 'long' }), '14 желтоқсан');
assert.equal(formatDate(monday14, { weekday: 'short' }), 'дс');
assert.equal(formatDate(monday14, { month: 'long', year: 'numeric' }), 'желтоқсан 2026');

console.log('all tests passed');

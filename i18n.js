// Interface texts: [русский, қазақша, English]. Names of the user's own items are never translated.
const LANGS = ['ru', 'kk', 'en'];
const LOCALES = { ru: 'ru-RU', kk: 'kk-KZ', en: 'en-GB' };
const TEXT = {
  today: ['Сегодня', 'Бүгін', 'Today'],
  calendar: ['Календарь', 'Күнтізбе', 'Calendar'],
  month: ['Месяц', 'Ай', 'Month'],
  week: ['Неделя', 'Апта', 'Week'],
  settings: ['Настройки', 'Баптаулар', 'Settings'],
  toToday: ['Это прошлый день. Вернуться к сегодня', 'Бұл өткен күн. Бүгінге оралу', 'This is a past day. Back to today'],
  empty: ['Пока нет ни одного дела. Нажми «+» и добавь первое.', 'Әзірге бірде-бір іс жоқ. «+» басып, біріншісін қос.', 'No tasks yet. Tap “+” to add your first one.'],
  hint: ['Задай, сколько дней в неделю делать каждое дело, и загорится огонёк: «Настройки» → «Мои дела».',
    'Әр істі аптасына неше күн орындайтыныңды белгіле, сонда отша жанады: «Баптаулар» → «Менің істерім».',
    'Set how many days a week each task is due to light the streak: Settings → My tasks.'],
  skip: ['Пропуск по причине', 'Себеппен өткізу', 'Skip with a reason'],
  skipped: ['День пропущен по причине (отменить)', 'Күн себеппен өткізілді (болдырмау)', 'Day skipped with a reason (undo)'],
  best: ['лучшая {n}', 'үздік {n}', 'best {n}'],
  weekOfNorm: ['за неделю {a} из {b}', 'апта: {a} / {b}', 'week: {a} of {b}'],
  daysOf: ['{a} из {b} дн.', '{a} / {b} күн', '{a} of {b} days'],
  weekTotal: ['за неделю: {a}', 'апта: {a}', 'week: {a}'],
  days: ['{n} дн.', '{n} күн', '{n} d'],
  pages: ['стр.', 'бет', 'p.'],
  noMarks: ['В этот день отметок нет', 'Бұл күні белгі жоқ', 'Nothing marked on this day'],
  myItems: ['Мои дела', 'Менің істерім', 'My tasks'],
  language: ['Язык', 'Тіл', 'Language'],
  theme: ['Тема', 'Безендіру', 'Theme'],
  themeAuto: ['системная', 'жүйелік', 'system'],
  themeLight: ['светлая', 'жарық', 'light'],
  themeDark: ['тёмная', 'қараңғы', 'dark'],
  forgive: ['Прощать 1 неполный день в неделю', 'Аптасына 1 толық емес күнді кешіру', 'Forgive 1 partial day a week'],
  backup: ['Резервная копия', 'Сақтық көшірме', 'Backup'],
  export: ['Сохранить копию', 'Көшірме сақтау', 'Save a backup'],
  import: ['Восстановить из копии', 'Көшірмеден қалпына келтіру', 'Restore from a backup'],
  onDevice: ['Отметки хранятся только на этом устройстве.', 'Белгілер тек осы құрылғыда сақталады.', 'Your marks are stored only on this device.'],
  newItem: ['Новое дело', 'Жаңа іс', 'New task'],
  editItem: ['Изменить дело', 'Істі өзгерту', 'Edit task'],
  name: ['Название', 'Атауы', 'Name'],
  how: ['Как отмечать', 'Қалай белгілеу', 'How to mark'],
  checkType: ['Галочка', 'Белгі', 'Check'],
  countType: ['Количество', 'Саны', 'Amount'],
  timesQ: ['Сколько дней в неделю', 'Аптасына неше күн', 'Days a week'],
  whichDays: ['В какие дни', 'Қай күндері', 'Which days'],
  norm: ['Норма за неделю (необязательно)', 'Апталық норма (міндетті емес)', 'Weekly goal (optional)'],
  add: ['Добавить', 'Қосу', 'Add'],
  save: ['Сохранить', 'Сақтау', 'Save'],
  remove: ['Удалить дело', 'Істі жою', 'Delete task'],
  close: ['Закрыть', 'Жабу', 'Close'],
  less: ['Меньше', 'Азайту', 'Less'],
  more: ['Больше', 'Көбейту', 'More'],
  prevMonth: ['Прошлый месяц', 'Алдыңғы ай', 'Previous month'],
  nextMonth: ['Следующий месяц', 'Келесі ай', 'Next month'],
  prevWeek: ['Прошлая неделя', 'Алдыңғы апта', 'Previous week'],
  nextWeek: ['Следующая неделя', 'Келесі апта', 'Next week'],
  editDay: ['Изменить этот день', 'Бұл күнді өзгерту', 'Edit this day'],
  everyDay: ['каждый день', 'күн сайын', 'every day'],
  perWeek: ['{n} дн. в неделю', 'аптасына {n} күн', '{n} days a week'],
  normWeek: ['{a} за неделю', 'аптасына {a}', '{a} a week'],
  notSet: ['не задано', 'белгіленбеген', 'not set'],
  saveFail: ['Не получилось сохранить. Проверь, есть ли место и не включён ли частный доступ.',
    'Сақталмады. Орын бар ма және жеке шолу қосулы емес пе, тексер.',
    'Could not save. Check free space and that private browsing is off.'],
  needName: ['Напиши название.', 'Атауын жаз.', 'Enter a name.'],
  needDay: ['Отметь хотя бы один день недели.', 'Аптаның кемінде бір күнін белгіле.', 'Pick at least one day.'],
  confirmRemove: ['Удалить «{a}» из списка?', '«{a}» тізімнен жойылсын ба?', 'Delete “{a}” from the list?'],
  confirmImport: ['Заменить все текущие отметки данными из копии?', 'Қазіргі белгілердің бәрі көшірмедегімен ауыстырылсын ба?', 'Replace all current marks with the backup?'],
  badFile: ['Это не похоже на копию трекера.', 'Бұл трекердің көшірмесіне ұқсамайды.', 'This does not look like a tracker backup.'],
};

let lang = 'ru';
const t = (name, values = {}) => TEXT[name][LANGS.indexOf(lang)].replace(/\{(\w+)\}/g, (_, k) => values[k]);

// Some browsers have no Kazakh date names (they print "M12"), so the app carries its own.
const KK_MONTHS = ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан'];
const KK_DAYS = ['жексенбі', 'дүйсенбі', 'сейсенбі', 'сәрсенбі', 'бейсенбі', 'жұма', 'сенбі'];
const KK_DAYS_SHORT = ['жс', 'дс', 'сс', 'ср', 'бс', 'жм', 'сб'];

// Same options as toLocaleDateString, for the few combinations the app uses.
function formatDate(d, opts) {
  if (lang !== 'kk') return d.toLocaleDateString(LOCALES[lang], opts);
  const month = opts.month && (opts.month === 'short' ? KK_MONTHS[d.getMonth()].slice(0, 3) : KK_MONTHS[d.getMonth()]);
  const weekday = opts.weekday && (opts.weekday === 'short' ? KK_DAYS_SHORT : KK_DAYS)[d.getDay()];
  const date = [opts.day && d.getDate(), month, opts.year && d.getFullYear()].filter(Boolean).join(' ');
  return [weekday, date].filter(Boolean).join(', ');
}

if (typeof module !== 'undefined') {
  module.exports = { TEXT, LANGS, formatDate, setLang: value => { lang = value; } };
}

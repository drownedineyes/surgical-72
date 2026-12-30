export const all = window.QUESTIONS,
  keyed = all.filter((q) => q.keys.length === 1);
export const question = (id) => all[id - 1],
  ids = (list) => list.map((q) => q.id);
export const modes = {
  learn: "Карточки",
  fast: "Быстрое заучивание",
  test: "Тестирование",
  errors: "Работа над ошибками",
  repeat: "Повторение",
  exam: "Экзамен",
};
export const cards = (mode) => ["learn", "fast"].includes(mode);
export const blocks = Array.from(
  { length: Math.ceil(all.length / 25) },
  (_, i) => all.slice(i * 25, i * 25 + 25),
);
export function day(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
const blank = () => ({
  version: 2,
  records: {},
  exams: [],
  session: null,
  activity: {},
  goal: 25,
  theme: "light",
  mix: false,
  options: false,
});
function check(condition) {
  if (!condition) throw Error("Некорректная копия");
}
const count = (n) => Number.isSafeInteger(n) && n >= 0;
const validId = (id) => count(id) && !!question(id);
const validOption = (id, i) => count(i) && i < question(id).options.length;
function validateAnswers(list) {
  check(Array.isArray(list));
  for (const a of list)
    check(
      validId(a.id) &&
        validOption(a.id, a.selected) &&
        question(a.id).keys.length === 1 &&
        a.correct === question(a.id).keys.includes(a.selected),
    );
}
export function parse(raw) {
  const data = JSON.parse(raw);
  check(
    [1, 2].includes(data.version) &&
      data.records &&
      typeof data.records === "object" &&
      !Array.isArray(data.records) &&
      Array.isArray(data.exams),
  );
  const v = { ...blank(), ...data, version: 2 };
  check(
    v.activity &&
      typeof v.activity === "object" &&
      !Array.isArray(v.activity) &&
      typeof v.mix === "boolean" &&
      typeof v.options === "boolean",
  );
  check(
    count(v.goal) &&
      v.goal > 0 &&
      v.goal <= 999 &&
      ["light", "dark"].includes(v.theme),
  );
  for (const [k, r] of Object.entries(v.records)) {
    check(
      validId(+k) &&
        String(+k) === k &&
        [r.seen, r.error, r.mastered].every((x) => typeof x === "boolean"),
    );
    check(
      [
        r.attempts,
        r.correct,
        r.wrong,
        r.level ?? 0,
        r.lapses ?? 0,
        r.due ?? 0,
      ].every(count),
    );
  }
  for (const [date, a] of Object.entries(v.activity))
    check(
      /^\d{4}-\d\d-\d\d$/.test(date) &&
        [a.cards, a.right, a.wrong].every(count),
    );
  for (const e of v.exams) {
    check(e.ids === undefined);
    check(
      typeof e.date === "string" &&
        Number.isFinite(Date.parse(e.date)) &&
        count(e.total) &&
        e.total &&
        count(e.right) &&
        e.right <= e.total,
    );
    if (e.answers) {
      validateAnswers(e.answers);
      check(
        e.answers.length === e.total &&
          e.answers.filter((a) => a.correct).length === e.right,
      );
    }
  }
  const s = v.session;
  if (s) {
    check(
      s.total === undefined && s.right === undefined && s.date === undefined,
    );
    check(
      typeof s.mode === "string" &&
        Object.hasOwn(modes, s.mode) &&
        Array.isArray(s.ids) &&
        s.ids.length > 0 &&
        s.ids.every(
          (id) => validId(id) && (cards(s.mode) || question(id).keys.length),
        ) &&
        count(s.pos) &&
        s.pos <= s.ids.length,
    );
    check(
      s.selected === null ||
        (s.pos < s.ids.length && validOption(s.ids[s.pos], s.selected)),
    );
    validateAnswers(s.answers);
    if (!cards(s.mode))
      check(
        s.answers.length === s.pos + Number(s.selected !== null) &&
          s.answers.every((a, i) => a.id === s.ids[i]),
      );
    for (const [id, order] of Object.entries(s.orders)) {
      check(
        validId(+id) &&
          Array.isArray(order) &&
          order.length === question(+id).options.length &&
          new Set(order).size === order.length &&
          order.every((i) => validOption(+id, i)),
      );
    }
    if (data.version === 1 && s.mode === "exam") s.graded = s.answers.length;
    check(count(s.graded ?? 0) && (s.graded ?? 0) <= s.answers.length);
  }
  return v;
}
const prefix = "surgical72-v2:",
  legacy = "surgical72-v1";
let profile = "Основной",
  last = null,
  blocked = false;
export let state = blank(),
  profiles = [profile];
const key = () => prefix + profile;
const warn = (msg) => (document.querySelector("#warning").textContent = msg);
try {
  profiles.push(
    ...Object.keys(localStorage)
      .filter((k) => k.startsWith(prefix) && k !== key())
      .map((k) => k.slice(prefix.length)),
  );
  let active = localStorage.getItem("surgical72-profile");
  if (profiles.includes(active)) profile = active;
  last = localStorage.getItem(key());
  const raw = last ?? (profile === "Основной" && localStorage.getItem(legacy));
  if (raw) state = parse(raw);
} catch {
  blocked = true;
  warn(
    "Сохранение недоступно. Исходные данные не изменены. Экспортируйте занятие перед выходом.",
  );
}
export const current = () => profile;
export function switchProfile(name) {
  try {
    if (
      !profiles.includes(name) &&
      localStorage.getItem(prefix + name) === null
    )
      localStorage.setItem(prefix + name, JSON.stringify(blank()));
    localStorage.setItem("surgical72-profile", name);
    location.reload();
  } catch {
    warn("Не удалось открыть профиль. Проверьте доступ к хранилищу.");
  }
}
export function save(replacement) {
  try {
    if (!replacement && (blocked || localStorage.getItem(key()) !== last)) {
      warn(
        "Хранилище недоступно или прогресс изменён в другой вкладке. Экспортируйте данные и обновите страницу.",
      );
      return false;
    }
    const raw = JSON.stringify(replacement || state);
    localStorage.setItem(key(), raw);
    last = raw;
    blocked = false;
    if (replacement) state = replacement;
    warn("");
    return true;
  } catch {
    warn("Не удалось сохранить прогресс. Экспортируйте копию в настройках.");
    return false;
  }
}
export const reset = () => save({ ...blank(), theme: state.theme });
export const record = (id) =>
  state.records[id] || {
    seen: false,
    attempts: 0,
    correct: 0,
    wrong: 0,
    mastered: false,
    error: false,
  };
export const status = (id) => {
  const r = record(id);
  return r.error
    ? "error"
    : r.mastered
      ? "known"
      : r.seen || r.attempts
        ? "study"
        : "new";
};
export const due = (id) => {
  const r = record(id);
  return r.error || r.due <= Date.now() || (!r.due && status(id) !== "new");
};
export function priority(list) {
  const score = (id) => {
    const r = record(id);
    return (
      (r.error ? 1000 : due(id) ? 500 : status(id) === "new" ? 100 : 0) +
      Math.min(90, r.lapses || r.wrong) * 2 -
      (r.level || 0)
    );
  };
  return [...list].sort((a, b) => score(b.id) - score(a.id));
}
export const activity = (date) =>
  state.activity[date] || { cards: 0, right: 0, wrong: 0 };
export const total = (a) => a.cards + a.right + a.wrong;
function grade(id, correct, flash) {
  const r = record(id),
    a = activity(day());
  const previousLapses = r.lapses ?? r.wrong;
  r.seen = true;
  if (flash) a.cards++;
  else {
    r.attempts++;
    r[correct ? "correct" : "wrong"]++;
    a[correct ? "right" : "wrong"]++;
  }
  if (question(id).keys.length) {
    r.error = !correct;
    r.lapses = previousLapses + Number(!correct);
    r.level = correct ? Math.min(6, (r.level ?? (r.mastered ? 2 : 0)) + 1) : 0;
    r.mastered = r.level >= 2;
    const interval = [0, 1, 3, 7, 14, 30, 60][r.level];
    r.due = correct
      ? Date.now() +
        Math.round((interval * 86400000) / (1 + Math.min(r.lapses, 4) * 0.25))
      : Date.now();
  }
  state.records[id] = r;
  state.activity[day()] = a;
}
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
export const active = () =>
  state.session && state.session.pos < state.session.ids.length;
export function start(mode, list, limit) {
  const random = mode === "exam";
  let order = ids(list);
  if (random || (state.mix && mode !== "fast")) shuffle(order);
  order = order.slice(0, limit);
  if (mode === "fast" && state.mix) shuffle(order);
  if (!order.length) return false;
  if (
    active() &&
    !confirm(
      "Заменить текущее занятие? Завершённые упражнения сохранятся. Незавершённый экзамен не попадёт в историю.",
    )
  )
    return false;
  const orders = {};
  if (random || state.options)
    for (const id of order)
      orders[id] = shuffle(question(id).options.map((_, i) => i));
  state.session = {
    mode,
    ids: order,
    orders,
    pos: 0,
    answers: [],
    reveal: mode === "fast",
    selected: null,
  };
  save();
  return true;
}
export function answer(i) {
  const s = state.session,
    id = s.ids[s.pos];
  if (s.selected !== null || !validOption(id, i)) return;
  const correct = question(id).keys.includes(i);
  s.selected = i;
  s.answers.push({ id, selected: i, correct });
  if (s.mode !== "exam") grade(id, correct, false);
  save();
}
export function next(known) {
  const s = state.session,
    id = s.ids[s.pos];
  if (cards(s.mode)) {
    if (!s.reveal) return;
    grade(id, known, true);
  } else if (s.selected === null) return;
  s.pos++;
  s.selected = null;
  s.reveal = s.mode === "fast";
  if (!active() && s.mode === "exam") {
    for (const a of s.answers.slice(s.graded || 0))
      grade(a.id, a.correct, false);
    state.exams.push({
      date: new Date().toISOString(),
      right: s.answers.filter((a) => a.correct).length,
      total: s.answers.length,
      answers: s.answers,
    });
  }
  save();
}

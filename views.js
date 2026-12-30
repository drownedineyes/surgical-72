import {
  all,
  keyed,
  blocks,
  question,
  modes,
  cards,
  state,
  record,
  status,
  due,
  day,
  activity,
  total,
  active,
  current,
  profiles,
} from "./model.js";
import { icon as i } from "./icons.js";
export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
export const button = (a, t, c = "primary", off = false) =>
  `<button data-a="${a}" class="${c}" ${off ? "disabled" : ""}>${t}</button>`;
const tool = (a, k, label) =>
  `<button class="tool" data-a="${a}" aria-label="${label}" title="${label}">${i(k)}</button>`;
const pad = (n) => String(n).padStart(2, "0");
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const percentage = (a, b) =>
  a > 0 && pct(a, b) === 0
    ? "&lt;1"
    : a < b && pct(a, b) === 100
      ? "&gt;99"
      : pct(a, b);
const ratio = (a, b) => `${a} <em>/</em> ${b}`;
const bar = (a, b) =>
  `<div class="bar"><div style="width:${Math.min(100, pct(a, b))}%"></div></div>`;
const row = (a, k, t, sub = "", end = i("chevron-right"), disabled = false) =>
  button(
    a,
    `${k ? '<span class="symbol">' + i(k) + "</span>" : ""}<span class="grow"><b>${t}</b>${sub ? "<small>" + sub + "</small>" : ""}</span>${end}`,
    "row",
    disabled,
  );
const head = (title, after = "") =>
  `<div class="line"><h2>${title}</h2>${after}</div>`;
const group = (html) => `<div class="panel">${html}</div>`;
const nav = [
  ["home", "house", "Главная"],
  ["learn", "book-open", "Учёба"],
  ["exam", "clipboard-check", "Экзамен"],
  ["bank", "library", "База"],
  ["stats", "chart-no-axes-column", "Прогресс"],
];
const labels = {
  all: "Все вопросы",
  known: "Усвоено",
  study: "В процессе",
  error: "Ошибки",
  new: "Не изучено",
  due: "К повторению",
  flag: "На сверку",
  missing: "Без ключа",
  dup: "Похожие",
};
export const matches = (q, f) =>
  f === "all" ||
  status(q.id) === f ||
  (f === "due" && q.keys.length && due(q.id)) ||
  (f === "dup" && q.related) ||
  (f === "flag" && q.flag) ||
  (f === "missing" && !q.keys.length);
export const count = (f) => all.filter((q) => matches(q, f)).length;
export const ui = {
  mode: "learn",
  filter: "all",
  search: "",
  limit: 25,
  size: 25,
  date: day(),
  history: null,
};
export function header(page) {
  const navPage = page === "errors" ? "learn" : page;
  return `<div class="wrap line">${button("home", '<svg viewBox="0 0 36 36" class="mark"><path d="M12 1h12v11h11v12H24v11H12V24H1V12h11z"/><path class="cut" d="M10 36 26 0"/></svg>SURGICAL <em>/ 72</em>', "brand")}<nav aria-label="Разделы">${nav.map(([a, k, label]) => button(a, i(k) + label, navPage === a ? "chosen" : "")).join("")}</nav><div class="tools">${tool("theme", state.theme === "dark" ? "sun" : "moon", "Сменить тему")}${tool("settings", "settings", "Настройки")}</div></div>`;
}
function ring(n, b, label, action) {
  const p = (n * 100) / b;
  let offset = 0;
  const segments =
    label === "пройдено"
      ? ["known", "study", "error"]
          .map((k) => {
            const length = (count(k) * 100) / b;
            const arc = `<circle class="filled ${k}" cx="60" cy="60" r="53" pathLength="100" stroke-dasharray="${length} 100" stroke-dashoffset="${-offset}"/>`;
            offset += length;
            return arc;
          })
          .join("")
      : '<circle class="filled" cx="60" cy="60" r="53" pathLength="100" stroke-dasharray="' +
        p +
        ' 100"/>';
  const graphic = `<svg viewBox="0 0 120 120" class="ring" aria-hidden="true"><circle cx="60" cy="60" r="53" pathLength="100"/>${segments}</svg><strong>${percentage(n, b)}%</strong><small>${label}</small>`;
  return action
    ? button(action, graphic, "dial")
    : `<div class="dial">${graphic}</div>`;
}
function progress(summary = true) {
  const done = all.length - count("new"),
    today = total(activity(day()));
  return `<section>${head("Мой прогресс", summary ? button("stats", "Подробнее " + i("arrow-up-right"), "link") : "")}
 <div class="panel progress"><div class="split">${ring(done, all.length, "пройдено", summary ? "stats" : null)}<div class="grow">${["known", "study", "error", "new"].map((f) => button("filter:" + f, '<span class="dot ' + f + '"></span>' + labels[f] + "<b>" + count(f) + "</b>", "legend")).join("")}</div></div>
 ${button("goal", i("target") + "Цель на сегодня " + i("pencil") + "<b>" + ratio(today, state.goal) + "</b>", "daily")}${bar(today, state.goal)}
 ${today >= state.goal ? "<small>Цель достигнута</small>" : ""}</div></section>`;
}
const art = `<figure aria-hidden="true"><img src="assets/cranium.png" alt=""><svg viewBox="0 0 460 300"><g><path d="M173 75 L120 32 H62 M301 106 L353 60 H408 M245 208 L311 258 H380"/><circle cx="173" cy="75" r="3"/><circle cx="301" cy="106" r="3"/><circle cx="245" cy="208" r="3"/></g><text x="40" y="36">01</text><text x="418" y="64">02</text><text x="390" y="262">03</text></svg></figure>`;
export function home() {
  const idx = blocks.findIndex((b) => b.some((q) => status(q.id) === "new")),
    n = Math.max(idx, 0),
    s = state.session;
  const b = blocks[n],
    resume = active();
  return `<div class="hero">${art}<div class="intro">
 <div class="kicker">${resume ? modes[s.mode] : idx < 0 ? "Курс пройден" : "Блок " + ratio(pad(n + 1), "13")}</div>
 <h1>Хирургия</h1><div class="subtitle">${resume ? "Вопрос " + (s.pos + 1) + " из " + s.ids.length : idx < 0 ? "Просмотрены все 319 вопросов" : "Вопросы " + b[0].id + "–" + b.at(-1).id + " из 319"}</div></div>
 <div class="actions">${button(resume ? "quiz" : "block:" + n, (resume ? "Продолжить" : idx < 0 ? "Повторить" : "Начать блок") + i("arrow-right"))}${button("blocks", "Все блоки", "secondary")}</div></div>
 <div class="columns"><section>${head("Режимы обучения")}${group(
   row("learn", "layers", "Карточки", "Заучивание по блокам") +
     row("fast", "zap", "Быстрое заучивание", "10 карточек с ответами") +
     row(
       "test",
       "list-checks",
       "Тестирование",
       "Проверка после каждого ответа",
     ) +
     row(
       "repeat",
       "repeat-2",
       "Повторение",
       "По интервалам · " + count("due"),
     ) +
     row(
       "errors",
       "rotate-ccw",
       "Работа над ошибками",
       "Активные ошибки · " + count("error"),
     ),
 )}</section>${progress()}</div>`;
}
const check = (key, label) =>
  `<label class="toggle">${label}<input type="checkbox" data-toggle="${key}" ${state[key] ? "checked" : ""}></label>`;
export function learn() {
  const flash = ui.mode === "learn",
    list = flash ? all : keyed;
  return `<h1>Учёба</h1><div class="tabs">${["learn", "test"].map((m) => button("mode:" + m, modes[m], ui.mode === m ? "on" : "")).join("")}</div>
 ${group(check("mix", "Перемешать вопросы") + check("options", "Перемешать варианты"))}
 ${flash ? "" : "<p>Вопросы без ключа исключены. Оценка появится сразу после выбора варианта.</p>"}
 <div class="actions">${button("all", "Все вопросы · " + list.length)}${button("new", "Только новые", "secondary", !list.some((q) => status(q.id) === "new"))}</div>
 ${head("Учебные блоки")}${group(
   blocks
     .map((b, k) => {
       const set = flash ? b : b.filter((q) => q.keys.length);
       const n = set.filter((q) =>
         flash ? status(q.id) !== "new" : record(q.id).attempts,
       ).length;
       return row(
         "select:" + k,
         "",
         "Блок " + pad(k + 1),
         "Вопросы " + b[0].id + "–" + b.at(-1).id,
         '<span class="blockCount">' +
           ratio(n, set.length) +
           bar(n, set.length) +
           "</span>" +
           i("chevron-right"),
       );
     })
     .join(""),
 )}
 ${head("Практика")}${group(row("fast", "zap", "Быстрое заучивание") + row("repeat", "repeat-2", "К повторению · " + count("due")) + row("errors", "rotate-ccw", "Ошибки · " + count("error")))}`;
}
function history() {
  return (
    head("История экзаменов") +
    (state.exams.length
      ? group(
          state.exams
            .map((e, j) =>
              row(
                "history:" + j,
                "",
                new Date(e.date).toLocaleString("ru", {
                  dateStyle: "medium",
                  timeStyle: "short",
                }),
                e.right + " из " + e.total + " верно",
                "<b>" +
                  percentage(e.right, e.total) +
                  "%</b>" +
                  i("chevron-right"),
              ),
            )
            .reverse()
            .join(""),
        )
      : "<p>Здесь появятся результаты завершённых экзаменов.</p>")
  );
}
export function exam() {
  return `<h1>Экзамен</h1><p>Вопросы и варианты перемешиваются. Результат и разбор откроются после последнего ответа.</p>
 ${active() && state.session.mode === "exam" ? button("quiz", "Продолжить экзамен", "secondary wide") : ""}
 ${head("Количество вопросов")}
 <div class="tabs">${[25, 50, 100, keyed.length].map((n) => button("size:" + n, n === keyed.length ? "Все" : n, n === ui.size ? "on" : "")).join("")}</div>
 <p>Доступно 317 вопросов с ключом, включая спорные. Вопросы без ключа исключены.</p>
 ${button("launch", "Начать экзамен · " + ui.size + i("arrow-right"), "primary wide")}${history()}`;
}
export function items() {
  const query = ui.search.trim().toLowerCase();
  const list = all.filter(
    (q) =>
      matches(q, ui.filter) &&
      (!query ||
        (query.match(/^№?\d+$/)
          ? q.id === Number(query.replace("№", ""))
          : [q.q, ...q.options].join(" ").toLowerCase().includes(query))),
  );
  return (
    "<p>" +
    list.length +
    " из " +
    all.length +
    "</p>" +
    (list.length
      ? group(
          list
            .slice(0, ui.limit)
            .map((q) =>
              row(
                "view:" + q.id,
                "",
                '<span lang="kk">' + esc(q.q) + "</span>",
                "№ " +
                  q.id +
                  " · " +
                  labels[status(q.id)] +
                  (q.flag ? " · На сверку" : "") +
                  (!q.keys.length ? " · Без ключа" : ""),
              ),
            )
            .join(""),
        )
      : "<p>Ничего не найдено. Измените запрос или фильтр.</p>") +
    (list.length > ui.limit
      ? button("more", "Показать ещё", "secondary wide")
      : "")
  );
}
export function bank() {
  return `<div class="line"><h1>База вопросов</h1>${tool("audit", "info", "Качество базы")}</div>
 <label class="search">${i("search")}<input id="search" type="search" aria-label="Поиск" placeholder="Номер, вопрос или ответ" value="${esc(ui.search)}"></label>
 <select id="filter" aria-label="Фильтр">${Object.entries(labels)
   .map(
     ([k, t]) =>
       '<option value="' +
       k +
       '" ' +
       (k === ui.filter ? "selected" : "") +
       ">" +
       t +
       " · " +
       count(k) +
       "</option>",
   )
   .join("")}</select><div id="items">${items()}</div>`;
}
export function audit() {
  const dup = all.filter((q) => q.related),
    groups = new Set(
      dup.map((q) => [q.id, ...q.related].sort((a, b) => a - b).join(",")),
    );
  return `<h1>Качество базы</h1><p>В имени документа указано 350. Внутри 319 вопросов в порядке документа. У 318 по пять вариантов, у одного — шесть. Ключи есть у 317 вопросов.</p>
 ${group(row("filter:missing", "", "Без ключа · 2") + row("filter:dup", "", "Похожие · " + dup.length, groups.size + " групп по тексту и смыслу") + row("filter:flag", "", "На сверку · " + count("flag")))}
 <p>Спорные, неполные и устаревшие ключи оставлены как в документе. Проверка выборочная. База предназначена для подготовки к экзамену и не заменяет клинические рекомендации.</p>${button("bank", "К базе", "secondary")}`;
}
function upcoming() {
  const next = keyed
    .filter((q) => record(q.id).due > Date.now())
    .sort((a, b) => record(a.id).due - record(b.id).due);
  return next.length
    ? head("Ближайшие повторения") +
        group(
          next
            .slice(0, 5)
            .map((q) =>
              row(
                "view:" + q.id,
                "",
                "Вопрос № " + q.id,
                new Date(record(q.id).due).toLocaleString("ru", {
                  dateStyle: "medium",
                  timeStyle: "short",
                }),
              ),
            )
            .join(""),
        )
    : "";
}
export function review(f) {
  const error = f === "errors",
    list = keyed.filter((q) => matches(q, error ? "error" : "due"));
  return `<h1>${modes[f]}</h1><p>${error ? "Верный ответ убирает вопрос из списка." : "Сложные вопросы возвращаются чаще. После верного ответа интервал растёт до 60 дней. Ошибки доступны сразу."}</p>
 ${list.length ? button("practice:" + f, "Начать тест · " + list.length, "primary wide") + group(list.map((q) => row("view:" + q.id, "", esc(q.q), "№ " + q.id + " · Ошибок в тестах · " + record(q.id).wrong)).join("")) : "<h2>" + (error ? "Ошибок пока нет" : "Сейчас нечего повторять") + "</h2>" + button("test", "К тестированию", "secondary")}${error ? "" : upcoming()}`;
}
export function stats() {
  const records = Object.values(state.records),
    sum = (k) => records.reduce((n, r) => n + r[k], 0);
  const dates = Array.from({ length: 7 }, (_, k) => day(k - 6)),
    max = Math.max(1, ...dates.map((d) => total(activity(d))));
  const a = activity(ui.date);
  const hardest = keyed
    .filter((q) => record(q.id).wrong)
    .sort((a, b) => record(b.id).wrong - record(a.id).wrong)
    .slice(0, 5);
  return `<h1>Прогресс</h1><div class="columns"><section>${head("Последние 7 дней")}
 <div class="panel chart"><div class="week">${dates
   .map((d) => {
     const n = total(activity(d));
     return button(
       "date:" + d,
       n +
         '<span><i style="height:' +
         (n / max) * 100 +
         '%"></i></span>' +
         new Date(d + "T12:00").toLocaleDateString("ru", { weekday: "short" }),
       ui.date === d ? "on" : "",
     );
   })
   .join(
     "",
   )}</div><b>${ui.date.split("-").reverse().join(".")}</b><small>Карточки · ${a.cards} &nbsp; Верно · ${a.right} &nbsp; Ошибки · ${a.wrong}</small></div>
 </section>${progress(false)}</div>
 ${head("Ответы в тестах и экзаменах")}${group(row("filter:error", "target", sum("attempts") ? percentage(sum("correct"), sum("attempts")) + "% верно" : "Пока нет ответов", sum("correct") + " верно · " + sum("wrong") + " неверно") + row("repeat", "repeat-2", "К повторению · " + count("due")))}
 <p>Два верных ответа подряд переводят вопрос в усвоенные. Самооценка карточек не входит в точность тестов.</p>
 ${hardest.length ? head("Частые ошибки") + group(hardest.map((q) => row("view:" + q.id, "", esc(q.q), "№ " + q.id + " · Неверных ответов " + record(q.id).wrong + " из " + record(q.id).attempts)).join("")) : ""}
 ${history()}`;
}
export function settings() {
  return `<h1>Настройки</h1>${group(row("profile", "book-open", "Профиль", esc(current())) + row("goal", "target", "Цель на день", state.goal + " упражнений") + row("theme", state.theme === "dark" ? "sun" : "moon", "Тема", state.theme === "dark" ? "Тёмная" : "Светлая"))}
 ${head("Данные профиля")}<p>Прогресс хранится в этом браузере. Сохраните копию перед очисткой данных или переносом на другое устройство.</p>
 ${group(row("export", "download", "Скачать копию") + row("import", "upload", "Загрузить копию") + row("reset", "trash-2", "Сбросить прогресс"))}
 <input type="file" accept=".json,application/json" hidden id="file">
 ${head("Установка на iPhone")}<p>В Safari откройте меню «Поделиться» и выберите «На экран Домой». При первом запуске с иконки дождитесь загрузки с интернетом. Если хранилища раздельные, перенесите копию через настройки.</p><p id="offline"></p>
 ${group(row("audit", "info", "Качество базы", "Источники и пометки"))}`;
}
export const profileForm = () =>
  `<h2>Профили на устройстве</h2><p>У каждого свой прогресс. Любой пользователь этого браузера может переключить профиль.</p>${profiles.map((p, k) => row("user:" + k, "", esc(p), "", current() === p ? i("check") : i("chevron-right"))).join("")}<form id="profile"><input name="name" required placeholder="Имя нового профиля" maxlength="35"><button class="primary">Создать профиль</button></form>`;
export const goalForm = () =>
  `<h2>Цель на сегодня</h2><p>Одна карточка или ответ в тесте — одно упражнение. Экзамен учитывается после завершения. Цель действует каждый день.</p><form id="goal"><input aria-label="Упражнений в день" type="number" name="goal" min="1" max="999" inputmode="numeric" required value="${state.goal}"><button class="primary">Сохранить</button></form>`;
function flag(q) {
  return q.flag
    ? `<aside><b>Требует сверки</b><p>${esc(q.flag)}</p>${q.source ? '<a href="' + esc(q.source) + '" target="_blank" rel="noopener">Источник рекомендации</a>' : ""}</aside>`
    : "";
}
const related = (q) =>
  q.related ? "<p>Похожие вопросы · " + q.related.join(", ") + "</p>" : "";
const keyText = (q) =>
  q.keys.length
    ? '<div class="key"><small>Ответ по ключу</small><b lang="kk">' +
      esc(q.options[q.keys[0]]) +
      "</b></div>"
    : "<aside>В документе нет ключа. Ответ неизвестен.</aside>";
function options(q, s, read = false) {
  const done = s.selected != null,
    exam = s.mode === "exam";
  return (
    '<div class="answers">' +
    (s.orders[q.id] || q.options.map((_, k) => k))
      .map((k, j) => {
        const chosen = k === s.selected,
          right = q.keys.includes(k);
        const style = exam
          ? chosen
            ? "selected"
            : ""
          : read || done
            ? right
              ? "correct"
              : chosen
                ? "wrong"
                : ""
            : "";
        return button(
          "answer:" + k,
          '<span class="letter">' +
            String.fromCharCode(65 + j) +
            '</span><span lang="kk" class="grow">' +
            esc(q.options[k]) +
            "</span>" +
            (style ? i(style === "wrong" ? "x" : "check") : ""),
          "option " + style,
          read || done,
        );
      })
      .join("") +
    "</div>"
  );
}
export function detail(q) {
  return `<small>Вопрос № ${q.id}</small><h2 lang="kk">${esc(q.q)}</h2>${keyText(q)}${options(q, { orders: {} }, true)}${flag(q)}${related(q)}<p>Верно · ${record(q.id).correct} &nbsp; Ошибки · ${record(q.id).wrong}</p>${button("single:" + q.id, "Учить карточку", "primary wide")}`;
}
export function quiz() {
  const s = state.session;
  if (!s) return home();
  if (!active()) return result(s);
  const q = question(s.ids[s.pos]),
    flash = cards(s.mode),
    done = s.selected !== null,
    exam = s.mode === "exam",
    end = s.pos + 1 === s.ids.length;
  let body, actions;
  if (flash) {
    body = s.reveal
      ? `<div class="reveal">${keyText(q)}${flag(q)}<details><summary>Все варианты</summary>${options(q, s, true)}</details>${related(q)}</div>`
      : "";
    actions =
      (s.pos ? tool("prev", "arrow-left", "Предыдущая карточка") : "") +
      (!s.reveal
        ? button("show", "Показать ответ")
        : q.keys.length
          ? button("again", "Повторить", "secondary") +
            button("known", "Знаю" + i("check"))
          : button("known", end ? "Завершить" : "Дальше"));
  } else {
    body =
      options(q, s) +
      (done && !exam
        ? '<p role="status" class="' +
          (q.keys.includes(s.selected) ? "good" : "bad") +
          '">' +
          (q.keys.includes(s.selected)
            ? "Верно по ключу"
            : "Ошибка. Верный вариант отмечен галочкой.") +
          "</p>" +
          flag(q)
        : "");
    actions = button(
      "next",
      (end ? "Завершить" : "Дальше") + i("arrow-right"),
      "primary",
      !done,
    );
  }
  return `<article><div class="line">${tool("home", "x", "Выйти и сохранить")}<b>${modes[s.mode]}</b><span>${ratio(s.pos + 1, s.ids.length)}</span></div>${bar(s.pos, s.ids.length)}
 <div class="paper"><small>Вопрос № ${q.id}${q.flag && !exam ? " · На сверку" : ""}</small><h2 lang="kk">${esc(q.q)}</h2>${body}</div><div class="actions">${actions}</div></article>`;
}
export function result(s) {
  const answers = s.answers || [],
    n = s.total || answers.length,
    right = s.right ?? answers.filter((a) => a.correct).length;
  const difficult = s.ids?.filter((id) => status(id) === "error").length;
  return `<div class="result">${n ? ring(right, n, "верно") : i("circle-check")}<h1>${n ? right + " из " + n + " верно" : "Карточки пройдены"}</h1>${!n ? "<p>Просмотрено · " + s.ids.length + " &nbsp; На повторение · " + difficult + "</p>" : ""}${s.date ? "<p>" + new Date(s.date).toLocaleString("ru") + "</p>" : ""}</div>
 <div class="actions">${button(s.date ? "stats" : "home", s.date ? "К прогрессу" : "На главную", "secondary")}${answers.some((a) => !a.correct) ? button("retry", "Повторить ошибки") : !n && difficult ? button("retryCards", "Повторить сложные") : button("learn", "К занятиям")}</div>
 ${
   answers.length
     ? head("Разбор") +
       group(
         answers
           .map((a) => {
             const q = question(a.id);
             return `<details><summary class="${a.correct ? "good" : "bad"}">${a.correct ? "Верно" : "Ошибка"} · № ${a.id}<span lang="kk">${esc(q.q)}</span></summary><p>Ваш ответ · <span lang="kk">${esc(q.options[a.selected])}</span></p>${keyText(q)}${flag(q)}</details>`;
           })
           .join(""),
       )
     : s.date
       ? "<p>В прежней версии сохранился только итоговый балл.</p>"
       : ""
 }`;
}

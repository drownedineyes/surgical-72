import * as model from "./model.js";
import {
  state,
  all,
  keyed,
  blocks,
  question,
  active,
  save,
  start,
  status,
  priority,
  due,
  profiles,
} from "./model.js";
import * as views from "./views.js";
import { ui, button } from "./views.js";
import { icon } from "./icons.js";
const $ = (s) => document.querySelector(s),
  main = $("main"),
  dialog = $("dialog");
let page = "home",
  offline = "Офлайн-режим недоступен.";
if ("serviceWorker" in navigator) {
  offline = "Подготовка к работе без сети…";
  navigator.serviceWorker
    .register("./sw.js")
    .then(() => navigator.serviceWorker.ready)
    .then(() => setStatus("Приложение готово к работе без сети."))
    .catch(() =>
      setStatus("Не удалось сохранить приложение для работы без сети."),
    );
}
function setStatus(text) {
  offline = text;
  if ($("#offline")) $("#offline").textContent = text;
}
function render() {
  const focus = page === "quiz" && active();
  document.body.classList.toggle("focus", !!focus);
  document.documentElement.dataset.theme = state.theme;
  $('meta[name="theme-color"]').content =
    state.theme === "dark" ? "#1b1b1c" : "#faf9f6";
  $("header").innerHTML = views.header(page);
  main.className = ["home", "stats"].includes(page) ? "wrap" : "narrow";
  main.innerHTML =
    page === "history"
      ? views.result(ui.history)
      : ["errors", "repeat"].includes(page)
        ? views.review(page)
        : views[page]();
  setStatus(offline);
}
function go(p) {
  page = p;
  render();
  scrollTo(0, 0);
}
function modal(html) {
  dialog.innerHTML =
    '<div class="close"><button aria-label="Закрыть" data-a="close">' +
    icon("x") +
    "</button></div>" +
    html;
  dialog.showModal();
  dialog.scrollTop = 0;
}
function launch(mode, list, limit) {
  if (start(mode, list, limit)) go("quiz");
}
function updateItems() {
  $("#items").innerHTML = views.items();
}
function filter(value) {
  ui.filter = value;
  ui.limit = 25;
  ui.search = "";
  go("bank");
}
function download() {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(state)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "surgical72-" + model.day() + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
document.addEventListener("click", (e) => {
  const target = e.target.closest("[data-a]");
  if (!target || target.disabled) return;
  const [a, k] = target.dataset.a.split(":"),
    n = Number(k),
    s = state.session;
  if (dialog.open) dialog.close();
  const list = ui.mode === "learn" ? all : keyed;
  switch (a) {
    case "close":
      return;
    case "learn":
    case "blocks":
    case "test":
      ui.mode = a === "test" ? "test" : "learn";
      return go("learn");
    case "mode":
      ui.mode = k;
      return render();
    case "theme":
      state.theme = state.theme === "dark" ? "light" : "dark";
      save();
      return render();
    case "profile":
      return modal(views.profileForm());
    case "user":
      return model.switchProfile(profiles[n]);
    case "goal":
      return modal(views.goalForm());
    case "export":
      return download();
    case "import":
      return $("#file").click();
    case "reset":
      if (
        confirm("Удалить прогресс текущего профиля, включая все экзамены?") &&
        model.reset()
      )
        go("home");
      return;
    case "all":
      return launch(ui.mode, list);
    case "new":
      return launch(
        ui.mode,
        list.filter((q) => status(q.id) === "new"),
      );
    case "single":
      return launch("learn", [question(n)]);
    case "block":
      return launch("learn", blocks[n]);
    case "select":
      return launch(
        ui.mode,
        blocks[n].filter((q) => ui.mode === "learn" || q.keys.length),
      );
    case "fast":
      return launch("fast", priority(keyed), 10);
    case "practice":
      return launch(
        k,
        priority(
          keyed.filter((q) =>
            k === "errors" ? status(q.id) === "error" : due(q.id),
          ),
        ),
      );
    case "size":
      ui.size = n;
      return render();
    case "launch":
      return launch("exam", keyed, ui.size);
    case "date":
      ui.date = k;
      return render();
    case "history":
      ui.history = state.exams[n];
      return go("history");
    case "retryCards":
      return launch(
        "learn",
        s.ids.filter((id) => status(id) === "error").map(question),
      );
    case "retry":
      return launch(
        "errors",
        (page === "history" ? ui.history : s).answers
          .filter((a) => !a.correct)
          .map((a) => question(a.id)),
      );
    case "view":
      return modal(views.detail(question(n)));
    case "filter":
      return filter(k);
    case "more":
      ui.limit += 25;
      return updateItems();
    case "prev":
      s.pos--;
      s.reveal = s.mode === "fast";
      save();
      return go("quiz");
    case "show":
      s.reveal = true;
      state.records[s.ids[s.pos]] = {
        ...model.record(s.ids[s.pos]),
        seen: true,
      };
      save();
      return render();
    case "answer":
      model.answer(n);
      render();
      if ($(".paper [role=status]"))
        $(".paper [role=status]").scrollIntoView({ block: "nearest" });
      return;
    case "known":
    case "again":
    case "next":
      model.next(a === "known");
      return go("quiz");
    default:
      go(a);
  }
});
document.addEventListener("input", (e) => {
  if (e.target.id === "search") {
    ui.search = e.target.value;
    ui.limit = 25;
    updateItems();
  }
});
document.addEventListener("change", async (e) => {
  const t = e.target;
  if (t.dataset.toggle) {
    state[t.dataset.toggle] = t.checked;
    save();
  }
  if (t.id === "filter") {
    ui.filter = t.value;
    ui.limit = 25;
    updateItems();
  }
  if (t.id === "file" && t.files.length) {
    try {
      const data = model.parse(await t.files[0].text());
      if (
        confirm("Заменить прогресс текущего профиля данными из копии?") &&
        save(data)
      )
        go("home");
    } catch {
      alert("Файл не распознан. Прогресс не изменён.");
    }
    t.value = "";
  }
});
dialog.addEventListener("submit", (e) => {
  e.preventDefault();
  const form = e.target;
  if (form.id === "profile") {
    const name = form.elements.name.value.trim();
    if (!name || profiles.includes(name)) return alert("Укажите новое имя.");
    return model.switchProfile(name);
  }
  state.goal = Number(form.elements.goal.value);
  save();
  dialog.close();
  render();
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && ["home", "stats", "repeat"].includes(page)) {
    ui.date = model.day();
    render();
  }
});
render();

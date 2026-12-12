"use strict";
const workshop = window.courseWorkshop || {
  id: "dom", heading: "JavaScriptでWebページを操作する", language: "JavaScript",
  catalogTitle: "JavaScriptの画面操作の目次",
  units: [elementsUnit, eventsUnit, stateUnit, loadingUnit, keyboardDomUnit, quizDomUnit, readingUnit],
  frame: domFrame, prepare: limitDomLoops,
};
const domUnits = workshop.units;
const catalogTitle = workshop.catalogTitle || workshop.heading + "の目次";
const domMain = document.querySelector("main");
const domStateKey = "yomikumu/" + workshop.id + "/v1";
let domState = { last: "", tasks: {} };
try {
  const parsed = JSON.parse(localStorage.getItem(domStateKey));
  if (parsed && parsed.tasks && typeof parsed.tasks === "object") domState = parsed;
} catch { /* このページを開いている間の保存は続ける。 */ }
function saveDom() {
  try { localStorage.setItem(domStateKey, JSON.stringify(domState)); }
  catch { document.querySelector("#storage-note").textContent = "この端末に保存できません。ページを閉じる前に入力を控えてください。"; }
}
function node(tag, text) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  return element;
}
function route(label, hash) {
  const link = node("a", label);
  link.href = "#" + hash;
  return link;
}
function button(label, action) {
  const b = node("button", label);
  b.type = "button";
  b.addEventListener("click", action);
  return b;
}
function section(title) {
  const area = node("section");
  area.append(node("h2", title));
  return area;
}
function lessonLinks(u) {
  const list = node("ol");
  list.className = "catalog";
  for (const [i, s] of u.steps.entries()) {
    const li = node("li");
    const key = u.id + "/" + (i + 1);
    const progress = domState.tasks[key] || {};
    li.append(route(s.title, key));
    if (progress.tap || progress.built || progress.passed) li.append(node("small", [progress.tap && "予測正解", progress.built && "組み立て達成", progress.passed && "コード達成"].filter(Boolean).join("・")));
    list.append(li);
  }
  return list;
}
const nav = document.querySelector("#units");
for (const u of domUnits) nav.append(route(u.title, u.id));
if (matchMedia("(min-width: 721px)").matches) nav.parentElement.open = true;
let stopRun = () => {};
function renderDom() {
  stopRun();
  const [id, part, position] = location.hash.slice(1).split("/");
  const unit = domUnits.find(u => u.id === id);
  domMain.replaceChildren();
  for (const a of nav.children) {
    if (unit && a.hash === "#" + id) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  if (!unit) {
    document.title = catalogTitle + "｜よみくむ";
    domMain.append(node("h1", catalogTitle));
    const [previousId, previousPart] = typeof domState.last === "string" ? domState.last.split("/") : [];
    const previous = domUnits.find(item => item.id === previousId);
    const previousTitle = previous && (previousPart ? previous.steps[Number(previousPart) - 1]?.title : previous.title);
    domMain.append(CourseContents.intro(workshop.id, "#" + domUnits[0].id + "/1", previousTitle && {
      label: "前回の続きへ · " + previousTitle, href: "#" + domState.last,
    }));
    const list = node("ol");
    list.className = "catalog";
    for (const u of domUnits) {
      const li = node("li");
      const chapter = node("h2");
      chapter.append(route(u.title, u.id));
      li.append(chapter, node("p", u.intro), lessonLinks(u));
      list.append(li);
    }
    domMain.append(list, CourseContents.footer(workshop.id, "../index.html"));
    return;
  }
  const frameFor = unit.frame || workshop.frame;
  const index = Number(part) - 1;
  const step = unit.steps[index];
  const key = step ? id + "/" + (index + 1) : id;
  domState.last = key;
  window.YomikumuPaths?.remember(workshop.id, key);
  saveDom();
  document.title = (step?.title || unit.title) + "｜よみくむ";
  const breadcrumb = node("nav");
  breadcrumb.className = "toc-breadcrumb";
  breadcrumb.setAttribute("aria-label", "現在地");
  breadcrumb.append(route(catalogTitle, "contents"));
  if (step) breadcrumb.append(route(unit.title, id));
  domMain.append(breadcrumb, node("h1", step?.title || unit.title));
  if (!step) {
    domMain.append(node("p", unit.intro));
    const demo = section("完成例を試す");
    demo.append(node("p", unit.demo.tip), frameFor("操作できる完成例", unit.demo.html, unit.demo.code, [], unit.setup));
    domMain.append(node("h2", "この単元の目次"), lessonLinks(unit), demo);
    if (unit.guide) domMain.append(unit.guide());
    return;
  }
  const state = domState.tasks[key] ||= {};
  const model = section("見本を読む");
  model.id = "example";
  model.tabIndex = -1;
  model.append(node("p", step.explain));
  if (step.introHtml) {
    model.append(node("strong", "操作する前のHTML"), node("pre", step.html), node("strong", "JavaScript"));
  }
  model.append(node("pre", step.excerpt || step.example));
  if (step.trace) model.append(node("p", step.trace));
  if (step.excerpt) {
    const full = node("details");
    full.append(node("summary", "見本のコードをすべて読む"), node("pre", step.example));
    model.append(full);
  }
  if (step.referenceHtml) {
    model.append(node("pre", step.referenceHtml), domFrame("HTMLでの表示", step.referenceHtml, ""));
  }
  const sample = frameFor("見本の実行結果", step.exampleHtml || step.html, step.example, [], unit.setup);
  model.append(sample);
  if (id === "elements" && index > 0) {
    const css = node("details");
    css.append(node("summary", "行を強調する chosen クラスのCSS"), node("pre", chosenStyle));
    model.append(css);
  }
  if (step.compare) {
    const stage = node("div");
    model.append(button(step.compare.label, () => {
      stage.replaceChildren(node("pre", step.compare.code), frameFor("変更後の実行結果", step.html, step.compare.code, [], unit.setup));
    }), stage);
  }
  const phone = section("タップで確かめる");
  const group = node("fieldset");
  group.append(node("legend", step.question));
  for (const [i, label] of step.options.entries()) {
    const radio = node("input");
    radio.type = "radio";
    radio.name = "prediction";
    radio.checked = state.choice === i;
    radio.addEventListener("change", () => { state.choice = i; state.tap = false; saveDom(); reply.textContent = ""; });
    const wrapper = node("label");
    wrapper.append(radio, label);
    group.append(wrapper);
  }
  const reply = node("p", state.tap ? "正解です。" : "");
  reply.setAttribute("role", "status");
  phone.append(group, button("予測を確かめる", () => {
    state.tap = state.choice === step.correct;
    reply.textContent = state.choice === undefined ? "答えを一つ選んでください。" :
      (state.tap ? "正解です。 " : "もう一度。 ") + step.feedback;
    saveDom();
  }), reply);
  const exercise = section("自分で試す");
  const modeLabel = node("label", "練習方法　");
  const mode = node("select");
  for (const [value, text] of [["build", "タップでコードを組み立てる"], ["write", "コードを記述する"]]) {
    const option = node("option", text);
    option.value = value;
    mode.append(option);
  }
  modeLabel.append(mode);
  const write = node("div");
  const build = node("div");
  const builtStatus = node("p", state.built ? "前回の組み立てで達成しました。" : "");
  builtStatus.setAttribute("role", "status");
  const builtPreview = node("div");
  const [template, ...slots] = step.build || domBuilders[id][index];
  const assembled = node("pre");
  const pieces = Array.isArray(state.pieces) ? state.pieces : [];
  const assemble = () => template.replace(/《(\d+)》/g, (mark, n) => pieces[n - 1] || mark);
  assembled.textContent = assemble();
  build.append(node("p", "《番号》に入れるコードを選んでください。"));
  if (step.showPieceLines) {
    const full = node("details");
    full.append(node("summary", "組み立てるコードをすべて読む"), assembled);
    build.append(full);
  } else build.append(assembled);
  for (const [j, choices] of slots.entries()) {
    const group = node("fieldset");
    const mark = "《" + (j + 1) + "》";
    group.append(node("legend", mark + "に入れるコード"));
    if (step.showPieceLines) group.append(node("pre", template.split("\n").find(line => line.includes(mark)).trim()));
    const order = (index + j) % 2 === 0 ? [...choices].reverse() : choices;
    for (const choice of order) {
      const radio = node("input");
      radio.name = "piece-" + j;
      radio.type = "radio";
      radio.checked = pieces[j] === choice;
      radio.onchange = () => {
        stopRun();
        pieces[j] = choice;
        state.pieces = pieces;
        state.built = false;
        assembled.textContent = assemble();
        builtStatus.textContent = "";
        saveDom();
      };
      const label = node("label");
      label.append(radio, node("code", choice));
      group.append(label);
    }
    build.append(group);
  }
  const fields = node("div");
  const editors = [];
  const initial = typeof state.code === "string" ? state.code : step.starter ?? step.example;
  const files = step.files ? workshop.splitFiles(initial) : { [step.language || workshop.language]: initial };
  const readEditors = () => step.files ?
    workshop.joinFiles(Object.fromEntries(editors.map(({ name, input }) => [name, input.value]))) : editors[0].input.value;
  const status = node("p", state.passed ? "前回のコードで達成しました。" : "");
  status.setAttribute("role", "status");
  for (const name of step.files || Object.keys(files)) {
    const label = node("label", name);
    label.className = "code-field";
    const input = node("textarea");
    input.value = files[name] ?? "";
    input.spellcheck = false;
    input.dataset.sourceEditor = "";
    input.oninput = () => {
      stopRun();
      state.code = readEditors();
      state.file = name;
      state.passed = false;
      status.textContent = "";
      saveDom();
    };
    editors.push({ name, input });
    label.append(input);
    fields.append(label);
  }
  const editor = (editors.find(item => item.name === state.file) || editors[0]).input;
  const preview = node("div");
  const markup = node("details");
  markup.append(node("summary", "実習ページのHTML"), node("pre", step.html));
  markup.hidden = !step.html;
  const review = route("見本を読み直す", key + "/read");
  review.className = "review";
  const back = route("書きかけの課題へ戻る", key + "/practice");
  back.className = "review";
  model.append(back);
  function run(source, kind) {
    const isBuild = kind === "build";
    const result = isBuild ? builtStatus : status;
    const output = isBuild ? builtPreview : preview;
    const progressField = isBuild ? "built" : "passed";
    stopRun();
    output.replaceChildren();
    let code;
    try { code = workshop.prepare(source); }
    catch (error) { result.textContent = "コードの実行で止まりました。 " + error.message; return; }
    result.textContent = "実行しています。";
    const frame = frameFor("自分の実行結果", step.html, code, [], unit.setup);
    const test = frameFor("操作の確認", step.html, code, step.tests, unit.setup);
    const beforeTest = document.activeElement;
    if (unit.focusTests) {
      test.className = "dom-focus-check";
      test.tabIndex = -1;
      test.setAttribute("aria-hidden", "true");
    } else test.hidden = true;
    function receive(event) {
      if (event.source !== test.contentWindow || !event.data?.domWorkshop) return;
      const { error, done, hint } = event.data;
      state[progressField] = !error && done === step.tests.length;
      result.textContent = error ? "コードの実行で止まりました。 " + error :
        state[progressField] ? "できました。すべての動作を確認しました。" : done + " / " + step.tests.length + " 項目を確認。 " + hint;
      saveDom();
      stopRun();
    }
    addEventListener("message", receive);
    const timer = setTimeout(() => {
      result.textContent = "確認が時間内に終わりませんでした。繰り返しや待ち時間を見直してください。";
      stopRun();
    }, workshop.timeout || 6000);
    stopRun = () => { removeEventListener("message", receive); clearTimeout(timer); if (document.activeElement === test) beforeTest?.focus({preventScroll:true}); test.remove(); stopRun = () => {}; };
    output.append(frame, test);
  }
  build.append(button("組んだコードを確かめる", () => {
    if (!slots.every((choices, j) => choices.includes(pieces[j]))) {
      builtStatus.textContent = "各欄のコードを一つずつ選んでください。";
      return;
    }
    run(assemble(), "build");
  }), builtStatus, builtPreview);
  write.append(fields, button("実行して確かめる", () => run(readEditors(), "write")), status, preview);
  mode.value = state.mode || (matchMedia("(max-width: 720px)").matches ? "build" : "write");
  function showMode() {
    build.hidden = mode.value !== "build";
    write.hidden = mode.value !== "write";
  }
  mode.onchange = () => { state.mode = mode.value; saveDom(); showMode(); };
  showMode();
  exercise.append(node("p", step.task));
  if (step.checkpoints) {
    const steps = node("ol");
    for (const text of step.checkpoints) steps.append(node("li", text));
    const plan = node("details");
    plan.append(node("summary", "迷ったら、作る順番を確認する"), steps);
    exercise.append(plan);
  }
  exercise.append(markup, modeLabel, build, write, review);
  const links = node("div");
  links.className = "parts";
  links.append(route("単元の目次へ", id));
  if (index + 1 < unit.steps.length) links.append(route("次へ　" + unit.steps[index + 1].title, id + "/" + (index + 2)));
  else {
    const following = domUnits[domUnits.indexOf(unit) + 1];
    if (following) links.append(route("次の単元へ　" + following.title, following.id));
    else links.append(route(catalogTitle + "へ戻る", "contents"));
  }
  if (step.reflection) {
    const noteLabel = node("label", step.reflection);
    noteLabel.className = "code-field";
    const note = node("textarea");
    note.value = typeof state.note === "string" ? state.note : "";
    note.oninput = () => { state.note = note.value; saveDom(); };
    noteLabel.append(note);
    exercise.append(noteLabel);
  }
  domMain.append(model, phone, exercise, links);
  if (position === "read") {
    model.focus();
    model.scrollIntoView();
  }
  if (position === "practice") (mode.value === "write" ? editor : build.querySelector("input")).focus();
}
document.querySelector("#skip").onclick = event => { event.preventDefault(); domMain.focus(); };
window.addEventListener("hashchange", () => {
  renderDom();
  // 見本と書きかけの課題を行き来するときは、移動先のフォーカスを保つ。
  if (domMain.contains(document.activeElement)) return;
  const heading = domMain.querySelector("h1");
  heading.tabIndex = -1;
  heading.focus();
});
renderDom();

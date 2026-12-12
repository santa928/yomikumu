"use strict";

const main = document.getElementById("main");
const storageKey = "yomikumu/tailwind/v1";
let progress = { version: 1, last: "", units: {} };
const views = ["slide", "quiz", "tap", "write"];
const viewNames = ["見本", "表示予測", "タップで組む", "自分で書く"];
const addr = (unit, view) => unit.id + "/" + view;

function validProgress(input) {
  if (!input || input.version !== 1 || typeof input.units !== "object" || !input.units || Array.isArray(input.units)) return false;
  if (typeof input.last !== "string" || (input.last && !readingUnits.some(u => views.some(v => addr(u, v) === input.last)))) return false;
  return Object.entries(input.units).every(([id, state]) => {
    const unit = readingUnits.find(item => item.id === id);
    if (!unit || !state || typeof state !== "object") return false;
    return Object.entries(state).every(([key, value]) => {
      if (["quizDone", "tapDone", "writeDone", "localDone"].includes(key)) return typeof value === "boolean";
      if (key === "choice") return Number.isInteger(value) && value >= 0 && value <= 3;
      if (!["tap", "write"].includes(key) || !value || typeof value !== "object") return false;
      return Object.entries(value).every(([part, text]) => unit.fields.some(f => f.part === part) && typeof text === "string");
    });
  });
}

function storageWarning() {
  document.getElementById("storage-note").textContent = "この端末に自動保存できません。目次の「進捗を保存」からファイルに残せます。";
}
try {
  const raw = localStorage.getItem(storageKey);
  if (raw) {
    const saved = JSON.parse(raw);
    if (validProgress(saved)) progress = saved;
    else storageWarning();
  }
} catch { storageWarning(); }

function save() {
  try { localStorage.setItem(storageKey, JSON.stringify(progress)); }
  catch { storageWarning(); }
}
function saveFile(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = Object.assign(document.createElement("a"), { href: url, download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

function lessonList(i) {
  return `<ol class="chapter-lessons">${readingUnits.filter(unit => unit.chapter === i).map(unit => {
    const state = progress.units[unit.id] || {};
    const done = views.slice(1).map((v,n) => state[v+"Done"] && viewNames[n+1]).filter(Boolean);
    if (state.localDone) done.push("手元のCSS");
    return `<li><a href="#${addr(unit, "slide")}">${unit.title}</a>${done.length ? `<small>　確認済み · ${done.join("、")}</small>` : ""}</li>`;
  }).join("")}</ol>`;
}

function chapterPage(i) {
  const chapter = readingChapters[i];
  document.title = chapter.title + "｜よみくむ";
  main.innerHTML = `<p class="kind">章の目次</p><h1>${chapter.title}</h1><p>${chapter.intro}</p>
    <h2>この章の課題</h2>${lessonList(i)}
    <h2>完成例を試す</h2>
    <div class="sample-window"><iframe class="reading-frame" src="${chapter.sample}" title="${chapter.title}の完成例"></iframe></div>
    ${chapter.widths ? widthTools() : ""}
    <a class="review" href="${chapter.sample}">完成例を広い画面で操作する</a>`;
  if (chapter.widths) {
    const frame = main.querySelector(".sample-window iframe");
    bindWidths(main.querySelector("[data-widths]"), 300, width => {
      frame.style.maxWidth = "none";
      frame.style.width = width + "px";
    });
  }
}

function catalogue() {
  document.title = "Tailwind CSSの目次｜よみくむ";
  const previous = readingUnits.find(unit => progress.last.split("/")[0] === unit.id);
  main.innerHTML = `<h1>Tailwind CSSの目次</h1>
    <ol class="catalog catalog-chapters">${readingChapters.map((chapter, i) => `<li>
      <h2><a href="#chapter/${chapter.id}">${chapter.title}</a></h2><p>${chapter.intro}</p>${lessonList(i)}
    </li>`).join("")}</ol>
    <details><summary>進捗と下書きの引き継ぎ</summary><p>記述したクラス名と途中の選択をファイルに保存できます。読み込むとこのコースの進捗を置き換えます。</p>
    <button id="export" type="button">進捗を保存</button><label>進捗を読み込む <input id="import" type="file" accept=".json,application/json"></label>
    <p role="status" id="transfer"></p></details>`;
  main.querySelector("h1").after(CourseContents.intro("tailwind", "#padding/slide", previous && {
    label: "前回の続きへ · " + previous.title, href: "#" + progress.last,
  }));
  main.querySelector(".catalog").after(CourseContents.footer("tailwind", "../index.html"));
  document.getElementById("export").onclick = () => saveFile("reading-progress.json", JSON.stringify(progress), "application/json");
  document.getElementById("import").onchange = async e => {
    const input = e.target;
    const file = input.files[0];
    if (!file) return;
    const current = () => input.isConnected && input.files[0] === file;
    try {
      const data = JSON.parse(await file.text());
      if (!current()) return;
      if (!validProgress(data)) throw Error();
      if (data.paths || data.courses) throw Error();
      try { YomikumuPaths.replaceCourse("tailwind", storageKey, data); }
      catch {
        document.getElementById("transfer").textContent = "進捗を保存できませんでした。この端末の空き容量と保存設定を確認してください。";
        return;
      }
      progress = data;
      catalogue();
      document.getElementById("transfer").closest("details").open = true;
      document.getElementById("transfer").textContent = "読み込みました。";
    } catch { if (current()) document.getElementById("transfer").textContent = "このコースの進捗ファイルを選んでください。"; }
  };
}

function tabs(unit, view) {
  return `<div class="tabs" aria-label="練習方法">${views.map((v, i) =>
    `<a ${v === view ? 'aria-current="page"' : ""} href="#${addr(unit, v)}">${viewNames[i]}</a>`).join("")}</div>`;
}

function windowHtml() {
  return '<div class="sample-window" tabindex="0" aria-label="読書カードの表示。大きい幅は横にスクロールできます"></div>';
}

function widthTools() {
  return '<div class="tools" data-widths><button type="button" data-width="300">狭い幅（300px）</button><button type="button" data-width="680">広い幅（680px）</button></div>';
}

function bindWidths(group, initial, change) {
  function select(width) {
    for (const button of group.querySelectorAll("button")) button.setAttribute("aria-pressed", String(Number(button.dataset.width) === width));
    change(width);
  }
  group.onclick = e => { if (e.target.dataset.width) select(Number(e.target.dataset.width)); };
  select(initial);
}

async function showSample(unit, values, name, settings, container, width) {
  const frame = frameElement(width || unit.width || 300, name);
  container.replaceChildren(frame);
  const base = unit.fields.some(field => field.part === "other") ? { other: "" } : {};
  await renderSample(frame, { ...base, ...unit.base, ...values }, settings);
}

// 見本のタイトルとクラスはプレビューと共通にし、説明に不要な属性や本文は省く。
function exampleHtml(unit, value) {
  const ex = unit.example;
  const values = { ...unit.base, ...ex.base, [ex.part]: value };
  if (ex.part === "action") {
    return `<button class="${value}">しおりをはさむ</button>\n<button disabled class="${value}">貸出中</button>`;
  }
  const cards = sampleBookNames.map((name, index) => {
    const names = index ? values.other ?? values.card : values.card;
    const attr = names === undefined ? "" : ` class="${names}"`;
    return `<article${attr}>${name}</article>`;
  });
  if (ex.part === "shelf") return `<section class="${value}">\n  ${cards.join("\n  ")}\n</section>`;
  return cards.join("\n");
}

function slide(unit) {
  const ex = unit.example;
  const state = unit.checks.find(check => check.part === ex.part && check.state)?.state;
  const theme = ex.base?.theme || unit.base?.theme;
  const label = ex.source ? "JavaScript（status.js）" : ex.part === "theme" ? "CSSで色を定義" : partLabels[ex.part] + "のHTML（抜粋）";
  main.insertAdjacentHTML("beforeend", `<p>${unit.why}</p>${unit.guide ? `<p>${unit.guide}</p>` : ""}
    ${theme ? `<p><strong>用意したCSS</strong></p><pre class="reading-code">${escapeText(theme)}</pre>` : ""}
    <p id="snippet-label"><strong>${label}</strong></p>
    <pre class="reading-code" id="snippet"></pre>
    ${ex.part === "theme" ? `<p><strong>色を使うHTML（抜粋）</strong></p><pre class="reading-code">${escapeText(exampleHtml(unit, ex.before))}</pre>` : ""}
    ${windowHtml()}${unit.widths ? widthTools() : ""}
    <div class="tools"><button id="switch" type="button" aria-pressed="false">${ex.after ? "見本を一か所変える" : "指定を外して比べる"}</button>
    ${state && state !== "disabled" ? '<button type="button" id="state" aria-pressed="false">状態見本に切り替える</button>' : ""}</div>
    <p id="result" role="status"></p><a class="next" href="#${addr(unit, "quiz")}">表示を予測する</a>`);
  if (unit.id === "padding") main.querySelector("#snippet-label").before(CourseGuide.tailwindComparisonDetails());
  let changed = false;
  let width = ex.width;
  let statePreview = false;
  const draw = () => {
    const value = changed ? ex.after : ex.before;
    document.getElementById("snippet").textContent = ex.source ? ex.source[Number(changed)] :
      ex.part === "theme" ? value : exampleHtml(unit, value);
    document.getElementById("switch").setAttribute("aria-pressed", String(changed));
    const settings = { state: statePreview ? state : "", titles: unit.titles,
      omitClassParts: ex.source && !changed ? ["card", "other"] : [] };
    showSample(unit, { ...ex.base, [ex.part]: value }, "見本の読書カード", settings, main.querySelector(".sample-window"), width);
    document.getElementById("result").textContent = changed ? unit.result : "変更前の見本です。";
  };
  document.getElementById("switch").onclick = () => { changed = !changed; draw(); };
  if (document.getElementById("state")) document.getElementById("state").onclick = e => {
    statePreview = !statePreview;
    e.target.setAttribute("aria-pressed", String(statePreview));
    draw();
  };
  if (unit.widths) bindWidths(main.querySelector("[data-widths]"), width || 300, value => { width = value; draw(); });
  else draw();
}

function quizView(unit, state) {
  const [question, choices, correct, reason] = unit.quiz;
  main.insertAdjacentHTML("beforeend", `<form><fieldset><legend class="prompt">${question}</legend>
    ${choices.map((choice, i) => `<label><input type="radio" name="prediction" value="${i}" ${i === state.choice ? "checked" : ""}>${choice}</label>`).join("")}
    </fieldset><button>予測を確かめる</button></form><p id="feedback" role="status"></p>
    <a class="review" href="#${addr(unit, "slide")}">見本を読み返す</a>
    <a class="next" href="#${addr(unit, matchMedia("(max-width: 720px)").matches ? "tap" : "write")}">コードの練習へ</a>`);
  const feedback = document.getElementById("feedback");
  main.querySelector("form").onchange = e => {
    state.choice = Number(e.target.value);
    feedback.textContent = "";
    save();
  };
  main.querySelector("form").onsubmit = e => {
    e.preventDefault();
    const correctChoice = state.choice === correct;
    if (correctChoice) state.quizDone = true;
    feedback.textContent = state.choice === undefined ? "予測を一つ選んでください。" :
      (correctChoice ? "正解です。" : "もう一度比べましょう。") + reason;
    save();
  };
}

function practiceGuide(unit, mode) {
  const steps = unit.steps ? `<ol>${unit.steps.map(step => `<li>${step}</li>`).join("")}</ol>` : "";
  const multiple = unit.fields.some(field => field.part !== "theme" && field.solution.includes(" "));
  const tips = [];
  if (mode === "tap") {
    tips.push("候補を押して選び、もう一度押すと外せます。");
    if (multiple) tips.push("一つの欄に複数のクラスを選べます。");
  } else {
    if (unit.fields.some(field => field.part !== "theme")) {
      tips.push("class 欄には引用符の中のクラス名だけを書きます。");
      if (unit.id === "padding") tips.push("例えば <code>class=&quot;p-4&quot;</code> なら <code>p-4</code> と入力します。");
      if (multiple) tips.push("複数の名前は半角スペースで区切ります。");
    }
    if (unit.fields.some(field => field.part === "theme")) {
      tips.push("テーマのCSS欄には <code>@theme { --color-名前: 色番号; }</code> の全体を書きます。");
    }
  }
  return steps + `<p>${tips.join("")}</p>`;
}

function practice(unit, mode, state) {
  const draft = state[mode] ||= {};
  const next = readingUnits[readingUnits.indexOf(unit) + 1];
  main.insertAdjacentHTML("beforeend", `<p class="prompt">${unit.prompt}</p>
    ${unit.plain ? `<details open><summary>素のCSSで作った見本</summary><pre>${plainCard}</pre><div id="plain">${windowHtml()}</div></details>` : ""}
    ${practiceGuide(unit, mode)}
    <form>${unit.fields.map(field => mode === "write" ?
    `<label class="code-field">${field.label || partLabels[field.part]}の${field.part === "theme" ? "CSS" : " class"}<textarea data-field="${field.part}" spellcheck="false" autocapitalize="off">${escapeText(draft[field.part] || "")}</textarea></label>` :
    `<fieldset data-field="${field.part}"><legend>${field.label || partLabels[field.part]}の指定を選ぶ</legend><div class="tokens">
      ${field.options.map(option => `<button type="button" data-token="${escapeText(option)}">${escapeText(option)}</button>`).join("")}
      </div><output class="reading-code"></output></fieldset>`).join("")}<button type="submit">表示と答えを確かめる</button></form>
    <p id="feedback" role="status"></p>${windowHtml()}${unit.widths ? widthTools() : ""}
    <a class="review" href="#${addr(unit, "slide")}">この課題の見本を読み返す</a>
    ${unit.local === "status" ? statusLocalInstructions(mode) : unit.local ? localInstructions(mode) : ""}
    <a class="next" href="#${next ? addr(next, "slide") : "contents"}">${next ? "次へ · "+next.title : "コース目次に戻る"}</a>`);
  const windowBox = main.querySelector(":scope > .sample-window");
  const form = main.querySelector("form");
  const submit = form.querySelector("[type=submit]");
  const feedback = document.getElementById("feedback");
  const local = document.getElementById("built-css");
  let revision = 0;
  function draftChanged() {
    revision++;
    submit.disabled = false;
    feedback.textContent = "";
    if (local) {
      local.value = "";
      document.getElementById("local-result").textContent = "";
    }
    save();
  }
  if (unit.plain) showSample(unit, {}, "素のCSSの読書カード", { plain: true, titles: nightBookNames }, main.querySelector("#plain .sample-window"));
  for (const field of unit.fields) {
    const control = main.querySelector(`[data-field="${field.part}"]`);
    if (mode === "write") control.oninput = () => { draft[field.part] = control.value; draftChanged(); };
    else {
      const sync = () => {
        const selected = field.part === "theme" ? [draft[field.part]] : classTokens(draft[field.part]);
        control.querySelectorAll("button").forEach(button => button.setAttribute("aria-pressed", String(selected.includes(button.dataset.token))));
        control.querySelector("output").textContent = draft[field.part] || "未選択";
      };
      control.onclick = e => {
        if (!e.target.dataset.token) return;
        const value = e.target.dataset.token;
        if (field.part === "theme") draft[field.part] = draft[field.part] === value ? "" : value;
        else {
          const tokens = classTokens(draft[field.part]);
          draft[field.part] = (tokens.includes(value) ? tokens.filter(t => t !== value) : [...tokens, value]).join(" ");
        }
        sync();
        draftChanged();
      };
      sync();
    }
  }
  const validTheme = () => !unit.fields.some(f => f.part === "theme") || !draft.theme ||
    /^\s*@theme\s*\{\s*--color-[\w-]+\s*:\s*(?:#[\da-f]{3,8}|[a-z]+|(?:rgb|hsl|oklch)\([\d\s.,%/-]+\))\s*;?\s*\}\s*$/i.test(draft.theme);
  let width = 300;
  const display = () => showSample(unit, validTheme() ? draft : { ...draft, theme: "" }, "入力した読書カード", { titles: unit.titles || nightBookNames }, windowBox, width);
  if (unit.widths) bindWidths(main.querySelector("[data-widths]"), width, value => {
    width = value;
    // 採点中に読み込みを待っている iframe は差し替えない。
    if (submit.disabled) windowBox.querySelector("iframe").width = String(width);
    else display();
  });
  else display();
  if (unit.local === "status") bindStatusLocal(unit, state);
  else if (unit.local) bindLocal(unit, draft, state, validTheme);
  form.onsubmit = async e => {
    e.preventDefault();
    if (!validTheme()) { feedback.textContent = "色の定義を一つ、見本の @theme { --color-名前: 色; } の形で書きます。"; return; }
    const request = ++revision;
    const current = () => form.isConnected && request === revision;
    submit.disabled = true;
    feedback.textContent = "表示を確認しています。";
    try {
      await display();
      if (!current()) return;
      const results = await evaluateReading(unit, { ...draft });
      if (!current()) return;
      const missing = results.find(item => !item.ok);
      if (!missing) {
        state[mode+"Done"] = true;
        save();
        feedback.textContent = "できました。書いた指定で、読書カードが要望どおりに表示されています。";
      } else if (unit.local === "status") {
        feedback.textContent = results.filter(item => !item.ok).map(item => item.check.hint).join(" ");
      } else {
        const count = results.filter(item => item.ok).length;
        feedback.textContent = (count ? count + "項目は合っています。" : "") + missing.check.hint;
      }
    } catch {
      if (current()) feedback.textContent = "表示を作れませんでした。見本の書き方を確認して、もう一度試してください。";
    } finally { if (current()) submit.disabled = false; }
  };
}

function navigate() {
  const [id, name] = location.hash.slice(1).split("/");
  if (id === "chapter") {
    const i = readingChapters.findIndex(chapter => chapter.id === name);
    if (i !== -1) { chapterPage(i); return; }
  }
  const unit = readingUnits.find(item => item.id === id);
  if (!unit) { catalogue(); return; }
  const view = views.includes(name) ? name : "slide";
  const state = progress.units[id] ||= {};
  progress.last = addr(unit, view);
  save();
  window.YomikumuPaths?.remember("tailwind", progress.last);
  const chapter = readingChapters[unit.chapter];
  document.title = unit.title + "｜よみくむ";
  main.innerHTML = `<p class="kind">${chapter.title}</p><h1>${unit.title}</h1>
    <a class="review" href="#chapter/${chapter.id}">この章の目次</a>${tabs(unit, view)}`;
  if (view === "slide") slide(unit);
  else if (view === "quiz") quizView(unit, state);
  else practice(unit, view, state);
}
window.addEventListener("hashchange", () => {
  navigate();
  const heading = main.querySelector("h1");
  heading.tabIndex = -1;
  heading.focus();
});
document.querySelector(".skip").onclick = event => { event.preventDefault(); main.focus(); };
navigate();

"use strict";

const main = document.getElementById("main");
const keyTS = "yomikumu/typescript/v1";
const viewLabels = { slide: "見本", quiz: "表示予測", tap: "タップで組む", write: "自分で書く" };
const escTS = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[c]);
let stateTS = { version: 1, last: "", units: {} };
let execution;
let requestTS = 0;
function validateTS(data) {
  if (!data || data.version !== 1 || typeof data.last !== "string" || !data.units || typeof data.units !== "object" || Array.isArray(data.units)) return false;
  const [unit, view] = data.last.split("/");
  if (data.last && data.last !== "practical" &&
    (!tsLessons.some(s => s.id === unit) || !Object.hasOwn(viewLabels, view) || data.last !== unit + "/" + view)) return false;
  if (data.practical !== undefined && !validPracticalDraftTS(data.practical)) return false;
  return Object.entries(data.units).every(([id, state]) => {
    const lesson = tsLessons.find(s => s.id === id);
    return lesson && state && typeof state === "object" && Object.entries(state).every(([k,v]) => {
      if (k === "write") return typeof v === "string";
      if (k === "tap") return Array.isArray(v) && v.length === lesson.slots.length && v.every((value,i) => value === null || lesson.slots[i].slice(1).includes(value));
      if (k === "choice") return Number.isInteger(v) && v >= 0 && v <= 3;
      return ["quizDone","tapDone","writeDone"].includes(k) && typeof v === "boolean";
    });
  });
}
const storageTS = () => { document.getElementById("storage-note").textContent = "端末への保存ができません。目次から進捗ファイルを保存できます。"; };
try {
  const text = localStorage.getItem(keyTS);
  if (text) { const data = JSON.parse(text); if (validateTS(data)) stateTS = data; else storageTS(); }
} catch { storageTS(); }
function persistTS() { try { localStorage.setItem(keyTS, JSON.stringify(stateTS)); } catch { storageTS(); } }

function buildTS(lesson, picks) {
  let i = 0;
  return lesson.template.replace(/§/g, () => picks[i++] ?? "/* ここを選ぶ */");
}
function canonicalTS(value) {
  if (Array.isArray(value)) return value.map(canonicalTS);
  if (value && typeof value === "object") return Object.fromEntries(Object.keys(value).sort().map(k => [k,canonicalTS(value[k])]));
  return value;
}
function matchTS(item, want) {
  if (!item) return false;
  if (want === undefined) return item.type === "undefined";
  const type = Array.isArray(want) ? "array" : want === null ? "null" : typeof want;
  if (item.type !== type) return false;
  if (["object", "array"].includes(type)) {
    try { return JSON.stringify(canonicalTS(JSON.parse(item.text))) === JSON.stringify(canonicalTS(want)); } catch { return false; }
  }
  return item.text === String(want);
}
function panelTS() {
  return '<div class="ts-result"><h2>型検査</h2><p data-type role="status">未検査</p><div class="ts-lines"></div><h2>実行結果</h2><pre data-run role="status">未実行</pre><div data-dom></div><p data-grade role="status"></p></div>';
}
async function performTS(lesson, source, section, { execute = true, practice = false, onPass } = {}) {
  const current = ++requestTS;
  execution?.stop();
  const typeNote = section.querySelector("[data-type]");
  const output = section.querySelector("[data-run]");
  const feedback = section.querySelector("[data-grade]");
  const lines = section.querySelector(".ts-lines");
  typeNote.textContent = "型検査中…"; lines.replaceChildren(); feedback.textContent = "";
  output.textContent = "未実行";
  section.querySelector("[data-dom]").replaceChildren();
  try {
    const checked = await inspectTS(source, practice ? lesson.contract || "" : "", practice ? [tsSafe, ...(lesson.rules || [])] : []);
    if (current !== requestTS || !section.isConnected) return;
    if (checked.errors.length) {
      typeNote.textContent = "型エラーがあります。最初の一か所から確認しましょう。";
      for (const diagnostic of checked.errors) {
        const editor = main.querySelector("textarea");
        const item = document.createElement(editor ? "button" : "p");
        item.textContent = diagnostic.line + "行 " + diagnostic.col + "列 · TS" + diagnostic.code + " " + diagnostic.text;
        if (editor) item.onclick = () => {
          const rows = editor.value.split("\n");
          const start = rows.slice(0, diagnostic.line - 1).reduce((n, row) => n + row.length + 1, 0);
          editor.focus(); editor.setSelectionRange(start, start + (rows[diagnostic.line - 1]?.length || 0));
        };
        lines.append(item);
      }
      return;
    }
    typeNote.textContent = "型検査を通りました。";
    if (!execute) return;
    if (practice && (!checked.contractOk || checked.missing)) {
      feedback.textContent = checked.missing || lesson.contractHint;
      return;
    }
    if (lesson.dom) {
      await loadDomTools();
      if (current !== requestTS || !section.isConnected) return;
      execution = typedDomRun(lesson, checked.js, section.querySelector("[data-dom]"), practice);
      const dom = await execution.result;
      if (current !== requestTS || !section.isConnected) return;
      if (dom.error) { output.textContent = "実行時 · " + dom.error; return; }
      output.textContent = "下の画面を操作できます。";
      if (practice) {
        if (dom.done !== lesson.dom.tests.length) feedback.textContent = (dom.done ? dom.done+"項目は合っています。" : "")+dom.hint;
        else { onPass?.(); feedback.textContent = "できました。型と実行結果を確認しました。"; }
      }
      return;
    }
    const probes = practice ? lesson.probes || [] : [];
    const inspections = probes.map(q => "console.log(" + q.expr + ");");
    execution = runScoreCode(checked.js + "\n" + inspections.join("\n"));
    const result = await execution.result;
    if (current !== requestTS || !section.isConnected) return;
    if (!result.ok) { output.textContent = "実行時 · " + result.error; return; }
    output.textContent = result.output.map(row => row.map(v => v.text + "（" + v.type + "）").join(" ")).join("\n") || "表示を出さずに終了しました。";
    if (practice) {
      const observed = result.output.slice(-probes.length);
      const passed = probes.map((q,i) => matchTS(observed[i]?.[0], q.want));
      const missing = passed.indexOf(false);
      if (missing >= 0) {
        const count = passed.filter(Boolean).length;
        feedback.textContent = (count ? count + "項目は合っています。" : "") + probes[missing].hint;
      } else { onPass?.(); feedback.textContent = "できました。型と実行結果を確認しました。"; }
    }
  } catch (e) { if (current === requestTS) typeNote.textContent = "検査を完了できませんでした。" + e.message; }
}
function chapterRouteTS(ch, i) {
  return ch.practical ? "practical" : "chapter-" + (i + 1);
}
function lessonLinksTS(i) {
  return `<ol class="catalog">${tsLessons.filter(u=>u.chapter===i).map(u=>{
    const st = stateTS.units[u.id] || {};
    const done = ["quiz","tap","write"].filter(v => st[v+"Done"]).map(v => viewLabels[v]);
    return `<li><a href="#${u.id}/slide">${escTS(u.title)}</a> <small>${done.join("、")}</small></li>`;
  }).join("")}</ol>`;
}
function tsCatalogue() {
  document.title = "TypeScriptの目次｜よみくむ";
  const prev = tsLessons.find(s => s.id === stateTS.last.split("/")[0]);
  const resume = stateTS.last === "practical" ? "複数ファイルで型を共有し、採点機能を直す" : prev?.title;
  main.innerHTML = `<h1>TypeScriptの目次</h1>
    <ol class="catalog">${tsChapters.map((ch,i) => `<li>
      <h2><a href="#${chapterRouteTS(ch,i)}">${escTS(ch.title)}</a></h2>
      <p>${escTS(ch.intro)}</p>${lessonLinksTS(i)}</li>`).join("")}</ol>
    <details><summary>進捗と下書きの引き継ぎ</summary><button id="save-ts" type="button">進捗を保存</button>
    <label>現在の進捗を置き換えるファイル <input type="file" id="load-ts" accept=".json"></label><p role="status" id="transfer-ts"></p></details>`;
  main.querySelector("h1").after(CourseContents.intro("typescript", "#infer/slide", resume && {
    label: "前回の続きへ · " + resume, href: "#" + stateTS.last,
  }));
  main.querySelector(".catalog").after(CourseContents.footer("typescript", "../index.html"));
  document.getElementById("save-ts").onclick = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(stateTS)], {type:"application/json"}));
    Object.assign(document.createElement("a"), { href:url, download:"quiz-types-progress.json" }).click();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  };
  document.getElementById("load-ts").onchange = async e => {
    const input = e.target;
    const file = input.files[0];
    if (!file) return;
    const current = () => input.isConnected && input.files[0] === file;
    try {
      const data = JSON.parse(await file.text());
      if (!current()) return;
      if (!validateTS(data)) throw Error();
      if (data.paths || data.courses) throw Error();
      try { YomikumuPaths.replaceCourse("typescript", keyTS, data); }
      catch {
        document.getElementById("transfer-ts").textContent = "進捗を保存できませんでした。この端末の空き容量と保存設定を確認してください。";
        return;
      }
      stateTS = data;
      tsCatalogue();
      const transfer = document.getElementById("transfer-ts");
      transfer.closest("details").open = true;
      transfer.textContent = "進捗を読み込みました。";
    } catch { if (current()) document.getElementById("transfer-ts").textContent = "このコースの進捗ファイルを選んでください。"; }
  };
}
function renderTSChapter(chapter, i) {
  document.title = chapter.title + "｜よみくむ";
  main.innerHTML = `<nav class="toc-breadcrumb" aria-label="現在地"><a href="#contents">TypeScriptの目次</a></nav>
    <h1>${escTS(chapter.title)}</h1><p>${escTS(chapter.intro)}</p>
    <h2>この単元の目次</h2>${lessonLinksTS(i)}
    <section><h2>完成例を試す</h2><div class="ts-tools">${chapter.demo.map((text,n) =>
      `<button type="button" data-n="${n}">${escTS(text)}</button>`).join("")}</div><div data-show></div></section>`;
  for (const button of main.querySelectorAll("[data-n]")) button.onclick = () => {
    const source = chapter.code(Number(button.dataset.n));
    const box = main.querySelector("[data-show]");
    box.innerHTML = "<pre>" + escTS(source) + "</pre>" + panelTS();
    performTS(chapter, source, box);
  };
}
function tsSlide(lesson) {
  main.insertAdjacentHTML("beforeend", `<p>${escTS(lesson.why)}</p><pre id="example-ts"></pre>
    <div class="ts-tools"><button type="button" id="before-ts">元の見本を試す</button><button type="button" id="after-ts">${lesson.change}</button></div>
    ${panelTS()}<a class="next" href="#${lesson.id}/quiz">表示を予測する</a>`);
  const show = source => {
    document.getElementById("example-ts").textContent = source;
    performTS(lesson,source,main);
  };
  document.getElementById("before-ts").onclick = () => show(lesson.before);
  document.getElementById("after-ts").onclick = () => show(lesson.after);
  show(lesson.before);
}
function tsQuiz(lesson, record) {
  const [text, options, answer, explanation] = lesson.question;
  main.insertAdjacentHTML("beforeend", `<form><fieldset><legend>${text}</legend>${options.map((option,i) =>
    `<label><input type="radio" name="prediction" value="${i}" ${record.choice === i ? "checked" : ""}>${escTS(option)}</label>`).join("")}</fieldset>
    <button>予測を確認</button></form><p role="status" id="feedback-ts"></p><a class="review" href="#${lesson.id}/slide">見本を読み返す</a>
    <a class="next" href="#${lesson.id}/${matchMedia("(max-width:720px)").matches ? "tap" : "write"}">コードの練習へ</a>`);
  const feedback = document.getElementById("feedback-ts");
  main.querySelector("form").onchange = e => {
    record.choice = Number(e.target.value);
    feedback.textContent = "";
    persistTS();
  };
  main.querySelector("form").onsubmit = e => {
    e.preventDefault();
    const ok = record.choice === answer;
    if (ok) { record.quizDone = true; persistTS(); }
    feedback.textContent = record.choice === undefined ? "一つ選びましょう。" : (ok ? "正解です。" : "もう一度見本と比べましょう。") + explanation;
  };
}
function tsPractice(lesson, view, record) {
  const write = view === "write";
  const picks = record.tap ||= lesson.slots.map(() => null);
  const next = tsLessons[tsLessons.indexOf(lesson)+1];
  const nextPath = lesson.nextPractical ? "practical" : next ? next.id + "/slide" : "contents";
  const nextLabel = lesson.nextPractical ? "複数ファイルの実習へ" : next ? "次へ · " + next.title : "コースの目次へ";
  main.insertAdjacentHTML("beforeend", `<p>${escTS(lesson.prompt)}</p>
    ${write ? `<label>自分のTypeScript<textarea spellcheck="false" autocapitalize="off">${escTS(record.write ?? lesson.starter)}</textarea></label>` :
      `${lesson.slots.map(([label,...options],i) => `<fieldset><legend>${escTS(label)}</legend>${options.map((option,n) =>
        `<label><input type="radio" name="slot-${i}" data-slot="${i}" value="${n}" ${picks[i] === option ? "checked" : ""}><code>${escTS(option.trim() || "空白")}</code></label>`).join("")}</fieldset>`).join("")}<pre id="assembled"></pre>`}
    <div class="ts-tools"><button type="button" id="check-type">型を検査</button><button type="button" id="run-type">実行して確かめる</button>
    <button type="button" id="halt-type" disabled>停止する</button></div>
    ${panelTS()}<a class="review" href="#${lesson.id}/slide">この課題の見本を読み返す</a>
    <a class="next" href="#${nextPath}">${nextLabel}</a>`);
  const code = () => write ? main.querySelector("textarea").value : buildTS(lesson, picks);
  const halt = document.getElementById("halt-type");
  function clearCheck(message = "未実行") {
    ++requestTS;
    execution?.stop();
    execution = undefined;
    halt.disabled = true;
    main.querySelector("[data-type]").textContent = "未検査";
    main.querySelector(".ts-lines").replaceChildren();
    main.querySelector("[data-run]").textContent = message;
    main.querySelector("[data-dom]").replaceChildren();
    main.querySelector("[data-grade]").textContent = "";
  }
  if (write) main.querySelector("textarea").oninput = e => { record.write = e.target.value; clearCheck(); persistTS(); };
  else {
    document.getElementById("assembled").textContent = code();
    for (const opt of main.querySelectorAll("[data-slot]")) opt.onchange = () => {
      const i = Number(opt.dataset.slot);
      picks[i] = lesson.slots[i][1+Number(opt.value)]; clearCheck(); persistTS();
      document.getElementById("assembled").textContent = code();
    };
  }
  const run = async execute => {
    if (!write && picks.some(v=>v===null)) { main.querySelector("[data-grade]").textContent = "各欄からコードを一つずつ選びます。"; return; }
    halt.disabled = false;
    const checking = performTS(lesson,code(),main,{execute,practice:true,onPass:() => { record[view+"Done"] = true; persistTS(); }});
    const current = requestTS;
    await checking;
    if (current === requestTS) halt.disabled = true;
  };
  document.getElementById("check-type").onclick = () => run(false);
  document.getElementById("run-type").onclick = () => run(true);
  halt.onclick = () => clearCheck("停止しました。下書きから再開できます。");
}
function routeTS() {
  ++requestTS; execution?.stop(); execution=undefined;
  if (location.hash === "#practical") {
    stateTS.last = "practical";
    persistTS();
    window.YomikumuPaths?.remember("typescript", stateTS.last);
    renderPracticalTS();
    return;
  }
  const [id,name] = location.hash.slice(1).split("/");
  const chapter = tsChapters.findIndex((ch,i) => !ch.practical && chapterRouteTS(ch,i) === id);
  if (chapter !== -1) { renderTSChapter(tsChapters[chapter], chapter); return; }
  const u = tsLessons.find(s=>s.id===id);
  if (!u) { tsCatalogue(); return; }
  const view = Object.hasOwn(viewLabels,name) ? name : "slide";
  const rec = stateTS.units[id] ||= {};
  stateTS.last = id + "/" + view; persistTS();
  window.YomikumuPaths?.remember("typescript",stateTS.last);
  document.title = u.title + "｜よみくむ";
  main.innerHTML = `<nav class="toc-breadcrumb" aria-label="現在地"><a href="#contents">TypeScriptの目次</a>
    <a href="#${chapterRouteTS(tsChapters[u.chapter],u.chapter)}">${escTS(tsChapters[u.chapter].title)}</a></nav>
    <h1>${escTS(u.title)}</h1><div class="ts-tools">
   ${Object.entries(viewLabels).map(([v,l]) => `<a href="#${id}/${v}" ${v===view ? 'aria-current="page"' : ""}>${l}</a>`).join("")}</div>`;
  if (view === "slide") tsSlide(u);
  else if (view === "quiz") tsQuiz(u,rec);
  else tsPractice(u,view,rec);
}
window.addEventListener("hashchange", () => {
  routeTS();
  const heading = main.querySelector("h1");
  heading.tabIndex = -1;
  heading.focus();
});
document.querySelector(".skip").onclick = e => { e.preventDefault(); main.focus(); };
routeTS();

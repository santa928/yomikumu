"use strict";

const content = document.getElementById("content");
const nav = document.getElementById("course-nav");
let revisit = null;
let pendingPreview;
let currentRoute = "";
const narrowScreen = window.matchMedia("(max-width: 720px)");

function node(tag, text, className) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (className) el.className = className;
  return el;
}

function link(text, route, className) {
  const a = node("a", text, className);
  a.href = "#" + route;
  return a;
}

function button(text, action) {
  const el = node("button", text);
  el.type = "button";
  el.addEventListener("click", action);
  return el;
}

function heading(kicker, title, intro) {
  const h = node("h1", title);
  h.tabIndex = -1;
  content.append(node("p", kicker, "kind"), h, node("p", intro));
  document.title = title + "｜よみくむ";
}

function details(label, child) {
  const el = node("details");
  el.append(node("summary", label), child);
  return el;
}

function fields(html, css, cssLabel = "CSS") {
  const box = node("div", undefined, "sources");
  for (const [label, code] of [
    ["HTML", html],
    [cssLabel, css],
  ]) {
    if (code) box.append(node("strong", label), node("pre", code));
  }
  return box;
}

function unitRoute(id, part = 1) {
  return id + "/" + part;
}

function navFor(active) {
  nav.classList.remove("path-nav");
  const isJs = active === "javascript" || javascriptLessons.some(l => l.id === active);
  document.querySelector(".mast span").textContent = isJs ? "JavaScript 入門" : "HTML / CSS 入門";
  const group = node("details", undefined, "chapter-menu");
  group.open = window.matchMedia("(min-width: 721px)").matches;
  group.append(node("summary", "すべての単元"));
  const courseName = isJs ? "JavaScript" : "HTML / CSS";
  const isContents = active === "home" || active === "javascript";
  nav.replaceChildren(link("全コース目次", "paths", "nav-home"),
    isContents ? CourseContents.familyLink(isJs ? "javascript" : "html", "", true)
      : link(courseName + "の目次", isJs ? "javascript" : "home", "nav-home"));
  if (isContents) return;
  const list = node("div", undefined, "chapter-links");
  group.append(list);
  nav.append(group);
  const entries = isJs ? javascriptLessons.map(l => [l.id, l.title]) :
    [...lessons.map(l => [l.id, l.title]), ["studio", "卒業制作"]];
  for (const [id, title] of entries) {
    const a = link(title, id === "studio" ? id : unitRoute(id));
    if (id === active) a.setAttribute("aria-current", "page");
    list.append(a);
  }
  function showCurrent() {
    const current = list.querySelector("[aria-current]");
    if (group.open && current) list.scrollTop = current.offsetTop - (list.clientHeight - current.offsetHeight) / 2;
  }
  group.addEventListener("toggle", showCurrent);
  showCurrent();
}

function statusMessage() {
  const p = node("p");
  p.setAttribute("role", "status");
  return p;
}

function transfer() {
  const controls = node("div", undefined, "transfer");
  const status = statusMessage();
  const exportButton = button("進捗を書き出す", () => {
    try {
      downloadFile("yomikumu-progress.json",
        JSON.stringify({ ...readProgress(), paths: savedPath(), courses: exportStores() }, null, 2),
        "application/json");
    } catch {
      status.textContent = "端末のコース記録を読めず、書き出せませんでした。";
      return;
    }
    status.textContent = "進捗と下書きをファイルに書き出しました。";
  });
  const label = node("label", "別の端末の進捗を読み込む");
  const input = node("input");
  input.type = "file";
  input.accept = ".json,application/json";
  label.append(input);
  const confirm = node("div");
  input.addEventListener("change", async () => {
    confirm.replaceChildren();
    status.textContent = "";
    const file = input.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (file !== input.files[0]) return;
      const incoming = validatedProgress(data);
      const paths = data.paths === undefined ? null : YomikumuPaths.validate(data.paths);
      const stores = validatedStores(data.courses ?? {});
      const hasPracticalDraft = Boolean(stores.typescript?.practical);
      const count = Object.keys(incoming.units).length + (hasPracticalDraft ? 1 : 0) +
        Object.entries(stores).reduce((total, [course, record]) =>
          total + Object.keys(record[courseStores[course].groups[0]]).length, 0);
      status.textContent =
        count +
        "件の記録があります。読み込むと、この端末の同じ単元はファイルの記録に置き換わります。" +
        (hasPracticalDraft ? "TypeScript実習の4ファイルの下書きも置き換わります。" : "");
      confirm.append(
        button("この記録を読み込む", () => {
          const local = readProgress();
          if (storageProblem) {
            status.textContent = "この端末の記録を安全に更新できないため、読み込みを中止しました。空き容量と保存設定を確認してください。";
            return;
          }
          const progress = {
            ...local,
            last: incoming.last || local.last,
            units: { ...local.units, ...incoming.units },
          };
          let resume = paths;
          if (!resume && incoming.last) {
            const course = javascriptLessons.some(unit => unit.id === incoming.last.split("/")[0]) ? "javascript" : "html";
            resume = { last: course, positions: { [course]: incoming.last } };
          }
          try {
            restoreStores(stores, progress, resume);
          } catch {
            status.textContent = "進捗を保存できませんでした。この端末の空き容量と保存設定を確認してください。";
            return;
          }
          render();
          const result = document.getElementById("transfer-status");
          result.closest("details").open = true;
          result.tabIndex = -1;
          result.textContent = "読み込みました。目次に進捗を反映しました。";
          result.focus();
        }),
      );
    } catch {
      if (file !== input.files[0]) return;
      status.textContent =
        "読み込めませんでした。よみくむから書き出した進捗ファイルを選んでください。";
    }
  });
  status.id = "transfer-status";
  controls.append(exportButton, label, status, confirm);
  return details("進捗と下書きの引き継ぎ", controls);
}

function home(isJs = false) {
  const units = isJs ? javascriptLessons : lessons;
  const state = readProgress();
  const course = isJs ? "javascript" : "html";
  const title = (isJs ? "JavaScript" : "HTML / CSS") + "の目次";
  const resume = pathHref(course, savedPath().positions[course]);
  document.title = title + "｜よみくむ";
  const h = node("h1", title);
  h.tabIndex = -1;
  content.append(h, CourseContents.intro(course, "#" + unitRoute(units[0].id), resume && { href: resume }));
  const sections = isJs ? {
    "js-sign": "値を表示し、変数で計算する", "js-compare": "条件に応じて処理を分ける",
    "js-call": "処理を関数にまとめる", "js-return-action": "発展　関数の中の値を次の呼び出しに残す",
    "js-title-list": "配列とオブジェクトで一覧を作る", "js-map-names": "一覧の変換・絞り込み・集計",
    "js-file-value": "ファイルを分けてコードを使う",
  } : {
    "first-edit": "HTMLで文章・リンク・画像・入力欄を作る", "class": "CSSで見た目を指定する",
    "card": "枠・余白・文字を整える", "flex-parent": "複数の要素を並べる",
    "device-width": "画面の幅に合わせる", "tab-route": "キーボードでも使える画面にする",
    "reader-outline": "プロフィールページを組み立てる", "repair-image": "画像・色・フォームの不具合を直す",
  };
  const chapters = node("ol", undefined, "catalog catalog-chapters");
  content.append(chapters);
  const chapter = title => {
    const section = node("li");
    const list = node("ol", undefined, "chapter-lessons");
    section.append(node("h2", title), list);
    chapters.append(section);
    return list;
  };
  let list;
  for (const lesson of units) {
    if (sections[lesson.id]) list = chapter(sections[lesson.id]);
    const item = node("li");
    const record = state.units[lesson.id] || {};
    item.append(link(lesson.title, unitRoute(lesson.id)), node("p", lesson.goal));
    if (record.quizDone || record.buildDone || record.writeDone) {
      item.append(
        node(
          "small",
          [record.quizDone && "四択をクリア", record.buildDone && "組み立てをクリア", record.writeDone && "記述をクリア"]
            .filter(Boolean)
            .join(" ・ "),
        ),
      );
    }
    list.append(item);
  }
  if (isJs) {
    content.append(CourseContents.footer(course, "", {
      reason: "条件や関数を書けるようになったら、ボタンや入力を使ってWebページを動かしてみましょう。",
      label: "JavaScriptの画面操作の目次へ", href: "dom/index.html",
    }), transfer());
    return;
  }
  list = chapter("卒業制作");
  const last = node("li");
  last.append(
    link("卒業制作　2作品を紹介するページを作る", "studio"),
    node("p", "2作品を紹介するページを自力で作り、HTMLとして書き出します。"),
  );
  if (state.units.studio?.writeDone) last.append(node("small", "卒業制作をクリア"));
  list.append(last);
  content.append(CourseContents.footer(course, "", {
    reason: "ページを作れるようになったら、ボタンを押したときに文字が変わる動きを付けてみましょう。",
    label: "JavaScriptの目次へ", href: "#javascript",
  }), transfer());
}

// Returning to a draft is part of the review flow, even after opening another slide.
function reviewSlideRoute(lesson, position) {
  const route = unitRoute(lesson.id, position);
  return revisit ? route + "/" + revisit.origin : route;
}

function sectionTabs(lesson, part) {
  const links = node("div", undefined, "parts");
  links.setAttribute("role", "navigation");
  links.setAttribute("aria-label", "この単元の教材");
  for (const [id, label] of [
    ...lesson.slides.map((slide, index) => [String(index + 1), slide.title]),
    ["quiz", "四択"],
    ["write", "コード練習"],
  ]) {
    const a = link(label, /^\d+$/.test(id) ? reviewSlideRoute(lesson, id) : unitRoute(lesson.id, id));
    if (id === part) a.setAttribute("aria-current", "step");
    links.append(a);
  }
  content.append(links);
  if (lesson.exercise.further) {
    const extra = node("div", undefined, "parts");
    extra.append(node("strong", "選んで練習する"));
    for (const [label, id] of lesson.exercise.further) extra.append(link(label, unitRoute(id)));
    content.append(extra);
  }
}

// 見本だけで二つの設定を比較する。端末の設定は変更しない。
function previewMotionSetting(doc, reduce) {
  const changes = [];
  function visit(rules) {
    for (const rule of rules) {
      if (rule.type === CSSRule.MEDIA_RULE) {
        const original = rule.media.mediaText;
        const simulated = original.replace(/\(\s*prefers-reduced-motion\s*:\s*(reduce|no-preference)\s*\)/gi,
          (_, value) => (value.toLowerCase() === "reduce") === reduce ? "(min-width: 0px)" : "(max-width: 0px)");
        if (simulated !== original) {
          changes.push([rule, original]);
          rule.media.mediaText = simulated;
        }
      }
      if (rule.cssRules) visit(rule.cssRules);
    }
  }
  for (const sheet of doc.querySelectorAll("style")) visit(sheet.sheet.cssRules);
  return () => {
    for (const [rule, original] of changes) rule.media.mediaText = original;
  };
}

function keyboardExample(host, doc, motion) {
  const controls = [...doc.querySelectorAll("a[href], input, button")];
  const report = statusMessage();
  let last = -1;
  const showFocus = (control) => {
    control.scrollIntoView({ block: "nearest", inline: "nearest" });
    control.focus({ preventScroll: true });
    report.textContent = "現在の操作先　" + (control.labels?.[0]?.textContent || control.textContent).trim();
  };
  doc.addEventListener("focusin", (event) => {
    last = controls.indexOf(event.target);
    if (last >= 0) report.textContent = "現在の操作先　" + (event.target.labels?.[0]?.textContent || event.target.textContent).trim();
  });
  const next = button(motion ? "操作先を試す" : "次の操作先を試す", () => {
    showFocus(controls[(last + 1) % controls.length]);
  });
  host.append(next, report);
  if (motion) {
    const actual = doc.defaultView.matchMedia("(prefers-reduced-motion: reduce)").matches;
    host.append(node("p", "端末の現在の設定　" + (actual ? "動きを減らす" : "通常")));
    let restore;
    for (const [setting, label] of [[true, "動きを減らした見本を試す"], [false, "通常の見本を試す"]]) {
      host.append(button(label, () => {
        if (restore) restore();
        restore = previewMotionSetting(doc, setting);
        showFocus(controls[0]);
        report.textContent += setting ? "（減らす設定の見本）" : "（通常設定の見本）";
      }));
    }
  }
}

function slidePage(lesson, position) {
  const slide = lesson.slides[position];
  heading(
    lesson.title + "　スライド " + (position + 1) + " / " + lesson.slides.length,
    slide.title,
    slide.body,
  );
  if (slide.code !== undefined) {
    if (lesson.id === "js-return-action" && position === 0 && !revisit) {
      const note = node("p", "ここから5単元は、得点を覚えておくカウンターを作る発展練習です。問題の一覧を先に作りたい人は、あとでこの章に戻れます。");
      note.append(link("配列の基礎へ進む", unitRoute("js-title-list"), "review"));
      content.append(note);
    }
    scoreSlide(slide);
    slideLinks(lesson, position);
    return;
  }
  const examples = node("div", undefined, "slide-examples");
  let source = slide.sheetCode ? fields(slide.html, inkCss, "ink.css") : fields(slide.html, slide.css);
  if (slide.repairKit) {
    const sample = node("a", "修正前のページを開く（新しいタブ）");
    sample.href = "html-css/repair-kit/index.html";
    sample.target = "_blank";
    sample.rel = "noopener";
    const kit = node("a", "PCで直すファイルを保存（ZIP）");
    kit.href = "html-css/repair-site.zip";
    kit.download = "repair-site.zip";
    const links = node("p");
    links.append(sample, document.createElement("br"), kit);
    content.append(links);
  }
  if (slide.viewportSamples) {
    for (const [suffix, label] of [["", "幅の指定なし"], ["?device", "端末の幅を指定"]]) {
      const sample = node("a", label + "（新しいタブで開く）");
      sample.href = "viewport-sample.html" + suffix;
      sample.target = "_blank";
      sample.rel = "noopener noreferrer";
      const line = node("p");
      line.append(sample);
      content.append(line);
    }
  }
  content.append(examples);
  if (slide.before) makePreview(examples, slide.html, slide.before, "変更前", undefined, undefined, false, slide.measure);
  for (const width of slide.widths || [undefined]) {
    const ready = makePreview(
      examples,
      slide.html,
      slide.css || "",
      width ? "幅" + width + "px" : slide.before ? "変更後" : "ブラウザでの表示",
      width,
      slide.previewHeight,
      slide.showTitle,
      slide.measure,
    );
    if (slide.tryForm) ready.then(doc => bindFormExample(examples, doc));
    if (slide.focusWalk || slide.motionDemo) {
      ready.then((doc) => {
        if (examples.isConnected) keyboardExample(examples, doc, slide.motionDemo);
      });
    }
    if (slide.nextWork) {
      ready.then((doc) => {
        if (!examples.isConnected) return;
        const name = doc.querySelector("h1");
        const first = name.textContent;
        const toggle = button("次の作品を表示", () => {
          const next = name.textContent === first;
          name.textContent = next ? slide.nextWork : first;
          source.querySelector("pre").textContent = name.outerHTML;
          toggle.textContent = next ? "最初の作品に戻す" : "次の作品を表示";
        });
        examples.append(toggle);
      });
    }
  }
  if (slide.before) content.append(details("変更前のコード", fields(slide.html, slide.before)));
  if (slide.tryCss) {
    let changed = false;
    const toggle = button(slide.tryCss.label, () => {
      changed = !changed;
      const css = changed ? slide.tryCss.css : slide.css;
      const nextSource = fields(slide.html, css);
      source.replaceWith(nextSource);
      source = nextSource;
      examples.replaceChildren();
      makePreview(examples, slide.html, css, "ブラウザでの表示");
      toggle.textContent = changed ? "元の指定に戻す" : slide.tryCss.label;
    });
    content.append(toggle);
  }
  const sourceLabel = slide.css ? "見本のHTMLとCSSを読む" : "見本のHTMLを読む";
  content.append(slide.previewHeight ? details(sourceLabel, source) : source);
  slideLinks(lesson, position);
}

function slideLinks(lesson, position) {
  if (revisit && revisit.lesson === lesson.id)
    content.append(link("解きかけの問題へ戻る →", revisit.route, "return"));
  if (revisit?.lesson === "studio") content.append(link("卒業制作に戻る →", revisit.route, "return"));
  if (position > 0) {
    content.append(link("← 前のスライドへ", reviewSlideRoute(lesson, position), "review"));
  }
  const next = position + 1 < lesson.slides.length ? position + 2 : "quiz";
  content.append(
    link(
      next === "quiz" ? "四択で確かめる →" : "次のスライドへ →",
      next === "quiz" ? unitRoute(lesson.id, next) : reviewSlideRoute(lesson, next),
      "next",
    ),
  );
}

function reviewLink(lesson) {
  const origin = currentRoute.split("/")[1];
  return link(
    "この問題のスライドを見直す",
    unitRoute(lesson.id, lesson.exercise.review + 1) + "/" + origin,
    "review",
  );
}

function quizPage(lesson) {
  const q = lesson.quiz;
  const state = readProgress().units[lesson.id] || {};
  heading(lesson.title, "コードを読んで選ぶ", "一つ選んで、理由を確かめましょう。");
  const form = node("form");
  const fs = node("fieldset");
  fs.append(node("legend", q.prompt));
  const message = statusMessage();
  q.options.forEach((option, index) => {
    const label = node("label");
    const input = node("input");
    input.type = "radio";
    input.name = "choice";
    input.value = index;
    input.required = true;
    input.checked = state.choice === index;
    input.addEventListener("change", () => {
      updateUnit(lesson.id, { choice: index, quizChecked: false });
      message.textContent = "";
    });
    label.append(input, option);
    fs.append(label);
  });
  function feedback(index) {
    return (index === q.correct ? "正解です。 " : "") + q.reasons[index];
  }
  if (state.quizChecked && Number.isInteger(state.choice))
    message.textContent = feedback(state.choice);
  form.append(fs, node("button", "答えを確かめる"));
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const index = Number(new FormData(form).get("choice"));
    updateUnit(lesson.id, {
      choice: index,
      quizChecked: true,
      ...(index === q.correct ? { quizDone: true } : {}),
    });
    message.textContent = feedback(index);
  });
  content.append(
    form,
    message,
    reviewLink(lesson),
    link(narrowScreen.matches ? "タップでコードを組む →" : "自分で書く →",
      unitRoute(lesson.id, narrowScreen.matches ? "build" : "type"), "next"),
  );
}

function editor(label, value, onInput) {
  const area = node("textarea");
  area.value = value;
  area.spellcheck = false;
  area.autocapitalize = "off";
  area.addEventListener("input", () => onInput(area.value));
  const wrapper = node("label", label, "code-field");
  wrapper.append(area);
  return wrapper;
}

function nextLessonLink(id) {
  const isJs = javascriptLessons.some(l => l.id === id);
  const units = isJs ? javascriptLessons : lessons;
  const next = units[units.findIndex((l) => l.id === id) + 1];
  return next
    ? link("次へ　" + next.title + " →", unitRoute(next.id), "next")
    : isJs ? link("JavaScriptの目次へ →", "javascript", "next") : link("卒業制作へ →", "studio", "next");
}

const projectExample = {
  html: '<h1>小さな道具の展示室</h1>\n<main class="shelf">\n  <article>\n    <h2>風の定規</h2>\n    <p>葉の動きを記録した道具。</p>\n    <a href="#notes">作者メモ</a>\n  </article>\n  <article>\n    <h2>朝の活字</h2>\n    <p>木にひと文字ずつ彫りました。</p>\n    <a href="#notes">作者メモ</a>\n  </article>\n</main>\n<h2 id="notes">作者メモ</h2>\n<p>散歩で見つけた形から作りました。</p>',
  css: "body { color: #284537; }\narticle { border: 1px solid; padding: 12px; }\n.shelf { display: grid; gap: 12px; }\n@media (min-width: 600px) {\n  .shelf { grid-template-columns: 1fr 1fr; }\n}",
};

function practicePreview(host, id, exercise, html, css) {
  host.replaceChildren();
  const cssText = exercise.field === "declaration"
    ? ".label { display:inline-block; border:1px solid; " + css + " }"
    : css;
  const widths = exercise.widths || (id === "studio" || id === "responsive" ? [360, 720] : [undefined]);
  return Promise.all(widths.map((width) =>
    makePreview(host, html, cssText, width ? width + "pxで表示" : "あなたの表示結果", width, undefined, exercise.showTitle, exercise.measure, exercise.usesViewportInput),
  ));
}

function buildPage(lesson) {
  const { id, exercise: ex } = lesson;
  const { code, slots } = ex.build;
  const record = readProgress().units[id] || {};
  const pieces = record.pieces ? [...record.pieces] : slots.map(() => "");
  const marks = ["①", "②"];
  const snippet = node("pre");
  const feedback = statusMessage();
  const preview = node("div", undefined, "slide-examples");
  const form = node("form", undefined, "build-form");
  const exportButton = ex.exportProfile && button("プロフィールをHTMLで書き出す", () =>
    downloadProfile(assembled(), ex.answerCss));
  if (exportButton) exportButton.hidden = true;
  let revision = 0;
  function assembled(template = code) {
    return template.replace(/[①②]/g, (mark) => pieces[marks.indexOf(mark)] || mark);
  }
  heading(lesson.title, "タップでコードを組む", ex.build.task || ex.task);
  if (ex.files) content.append(moduleSources(ex.files, ex.filename), node("strong", ex.filename));
  const blanks = marks.slice(0, slots.length).join("と");
  content.append(node("p", blanks + "に入れるコードを選んでください。選び直すと、その部分が入れ替わります。"), snippet);
  if (ex.calls) content.append(details("続けて実行する確認用コード", node("pre", ex.calls)));
  snippet.textContent = assembled(ex.build.excerpt);
  slots.forEach(([label, ...options], i) => {
    const group = node("fieldset");
    group.append(node("legend", marks[i] + " " + label));
    for (const option of options) {
      const wrapper = node("label");
      const input = node("input");
      input.type = "radio";
      input.name = "piece-" + i;
      input.required = true;
      input.checked = pieces[i] === option;
      input.addEventListener("change", () => {
        pieces[i] = option;
        snippet.textContent = assembled(ex.build.excerpt);
        updateUnit(id, { pieces: [...pieces], buildChecked: false });
        revision++;
        feedback.textContent = "";
        if (exportButton) exportButton.hidden = true;
        preview.replaceChildren();
      });
      wrapper.append(input, node("code", option));
      group.append(wrapper);
    }
    form.append(group);
  });
  form.append(node("button", "組んだコードを確かめる"));
  async function check() {
    const at = ++revision;
    const result = assembled();
    let problem;
    if (ex.field === "javascript") {
      problem = await checkScoreCode(ex, result, ex.inputs?.[0] ?? 2, preview, () => at === revision && preview.isConnected);
    } else {
      const buildsHtml = ex.field === "html" || ex.field === "both";
      const docs = await practicePreview(preview, id, ex,
        buildsHtml ? result : ex.html, buildsHtml ? (ex.answerCss ?? ex.css) : result);
      problem = at === revision && preview.isConnected ? exerciseResult(id, docs) : "";
    }
    if (at !== revision || !preview.isConnected) return;
    feedback.textContent = problem || "できました。組んだコードの表示を見てみましょう。";
    if (exportButton) exportButton.hidden = Boolean(problem);
    updateUnit(id, { buildChecked: true, ...(!problem ? { buildDone: true } : {}) });
  }
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    check();
  });
  content.append(form, feedback, preview);
  if (exportButton) content.append(exportButton);
  content.append(reviewLink(lesson), nextLessonLink(id),
    link("キーボードで書く", unitRoute(id, "type"), "review"));
  if (record.buildChecked && pieces.every(Boolean)) check();
}

function downloadProfile(html, css) {
  downloadFile("ono-profile.html", pageSource(html, css, "栞を刷る小野"), "text/html");
}

function workshop(lesson) {
  const project = !lesson;
  const id = project ? "studio" : lesson.id;
  const ex = project ? { html: "", css: "", field: "both" } : lesson.exercise;
  const record = readProgress().units[id] || {};
  let html = ex.field === "css" || ex.field === "declaration" ? ex.html : (record.html ?? ex.html);
  let css = ex.field === "html" ? ex.css : (record.css ?? ex.css);
  const message = statusMessage();
  message.textContent = record.note || "";
  const preview = node("div", undefined, "slide-examples");
  let manuscriptButton;
  let revision = 0;
  function refresh() {
    return practicePreview(preview, id, ex, html, css);
  }
  function change(key, value) {
    if (key === "html") html = value;
    else css = value;
    if (manuscriptButton) manuscriptButton.hidden = html.length > 0;
    updateUnit(id, { [key]: value, note: "" });
    message.textContent = "";
    revision++;
    clearTimeout(pendingPreview);
    pendingPreview = setTimeout(refresh, 180);
  }
  heading(
    project ? "卒業制作" : lesson.title,
    project ? "わたしの作品展" : "自分で書いて確かめる",
    project
      ? "友人に見せたい作品を二つ選んで、小さな展示ページを作りましょう。題材に迷ったら、下の原稿の作品でも進められます。"
      : ex.task,
  );
  if (project) {
    content.append(link("案内付きでプロフィールを作る（全4工程）", "reader-outline/1", "review"),
      node("h2", "別の原稿で作品展を作る"));
    const manuscript = details("原稿を読む「夜の机の小さな作品展」", node("pre", studioManuscript));
    const steps = node("ol", undefined, "studio-steps");
    for (const step of studioSteps) {
      const item = node("li");
      const help = details("ヒント", node("p", step.hint));
      help.append(link(step.reviewLabel, step.review + "/studio", "review"));
      item.append(node("h2", step.task), node("p", step.brief), help);
      steps.append(item);
    }
    const example = node("div");
    content.append(manuscript, steps, details("別の題材の完成例", example));
    makePreview(example, projectExample.html, projectExample.css, "小さな道具の展示室");
    if (narrowScreen.matches && currentRoute !== "studio/edit" && !record.html && !record.css) {
      content.append(node("p", "卒業制作ではHTMLとCSSを入力します。PCで続けるときは、目次から進捗を書き出せます。"),
        link("この端末で制作を始める", "studio/edit", "next"), link("コース目次へ", "home", "review"));
      return;
    }
    manuscriptButton = button("この原稿をHTML欄に入れる", () => {
      if (html.length > 0) return;
      const area = content.querySelector("textarea");
      area.value = studioManuscript;
      change("html", area.value);
      area.focus();
      area.setSelectionRange(0, 0);
    });
    manuscriptButton.hidden = html.length > 0;
    manuscript.append(manuscriptButton);
  }
  if (ex.field === "css" || ex.field === "declaration")
    content.append(details("用意されているHTML", fields(html, "")));
  if (ex.field === "both" || ex.field === "html")
    content.append(editor("HTML", html, (val) => change("html", val)));
  if (project || ex.field !== "html")
    content.append(
      editor(ex.field === "declaration" ? "CSSの宣言" : "CSS", css, (val) => change("css", val)),
    );
  content.append(preview);
  refresh();
  content.append(
    button(project ? "作品を確認する" : "コードを確かめる", async () => {
      clearTimeout(pendingPreview);
      const at = ++revision;
      const docs = await refresh();
      if (revision !== at || !preview.isConnected) return;
      const problem = project ? checkProject(docs) : exerciseResult(id, docs);
      const note =
        problem ||
        (project
          ? "完成です。二つの幅で作品を紹介できました。HTMLを書き出せます。"
          : "できました。条件を満たしています。");
      message.textContent = note;
      updateUnit(id, { note, ...(!problem ? { writeDone: true } : {}) });
    }),
    message,
  );
  if (project) {
    content.append(
      details("別題材のコード例", fields(projectExample.html, projectExample.css)),
      button("作品をHTMLで書き出す", () => {
        downloadFile(
          "watashi-no-sakuhinten.html",
          pageSource(html, css, "わたしの作品展"),
          "text/html",
        );
      }),
      link("コース目次へ", "home", "review"),
    );
  } else {
    if (ex.exportProfile) content.append(button("プロフィールをHTMLで書き出す", () => downloadProfile(html, css)));
    content.append(
      details("ヒント", node("p", ex.hint)),
      details("書き方の一例", ex.field === "both" ? fields(ex.answer, ex.answerCss) : node("pre", ex.answer)),
      reviewLink(lesson),
      nextLessonLink(id),
      link("タップでコードを組む", unitRoute(id, "build"), "review"),
    );
  }
}

function render() {
  clearTimeout(pendingPreview);
  stopCodeRun();
  content.replaceChildren();
  const [id, raw = "1", origin] = location.hash.slice(1).split("/");
  revisit = null;
  if (origin === "studio") revisit = { lesson: "studio", route: "studio/edit", origin };
  else if (["quiz", "write", "type", "build"].includes(origin))
    revisit = { lesson: id, route: unitRoute(id, origin), origin };
  const lesson = allLessons.find((item) => item.id === id);
  const pathPage = id === "paths" || id === "";
  if (!pathPage) navFor(id);
  if (lesson) {
    const slide = Number(raw);
    const part = ["quiz", "write", "type", "build"].includes(raw) ? raw
      : Number.isInteger(slide) && slide >= 1 && slide <= lesson.slides.length ? String(slide) : "1";
    currentRoute = unitRoute(id, part);
    if (part === "build" || (part === "write" && narrowScreen.matches)) buildPage(lesson);
    else if (part === "type" || part === "write") {
      if (lesson.exercise.field === "javascript") scoreWorkshop(lesson);
      else workshop(lesson);
    }
    else if (part === "quiz") quizPage(lesson);
    else slidePage(lesson, Number(part) - 1);
    sectionTabs(lesson, ["type", "build"].includes(part) ? "write" : part);
  } else if (id === "studio") {
    currentRoute = raw === "edit" ? "studio/edit" : "studio";
    workshop(null);
  } else if (pathPage) {
    currentRoute = "paths";
    learningPaths(raw);
  } else {
    currentRoute = id === "javascript" ? "javascript" : "home";
    home(currentRoute === "javascript");
  }
  if (lesson || id === "studio") {
    const state = readProgress();
    state.last = revisit ? currentRoute + "/" + origin : currentRoute;
    YomikumuPaths.remember(javascriptLessons.includes(lesson) ? "javascript" : "html", state.last);
    writeProgress(state);
  }
}

document.getElementById("skip").addEventListener("click", (e) => {
  e.preventDefault();
  content.focus();
});
window.addEventListener("hashchange", () => {
  render();
  if (focusPathCard()) return;
  content.querySelector("h1").focus({ preventScroll: true });
  // 見出しの上にある単元名とスライド番号も一緒に見せる。
  if (narrowScreen.matches && nav.querySelector(".chapter-menu")) {
    content.scrollIntoView();
  } else {
    window.scrollTo(0, 0);
  }
});
adoptPaddingDraft();
if (location.pathname.endsWith("/padding.html")) {
  const aliases = { inside: "1", axes: "2", read: "quiz", write: "write" };
  const hash = location.hash.slice(1);
  if (!hash || Object.hasOwn(aliases, hash)) {
    let oldPage = "";
    try {
      oldPage = JSON.parse(localStorage.getItem("yomikumu/padding/v1"))?.page;
    } catch {}
    const part = aliases[hash] || aliases[oldPage] || "1";
    history.replaceState(null, "", "#padding/" + part);
  }
}
render();
focusPathCard();

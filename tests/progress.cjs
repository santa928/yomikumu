"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");
const home = process.env.COURSE_URL || pathToFileURL(path.resolve("index.html")).href;
const upload = data => ({ name: "progress.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(data)) });

async function verifyRollback(page) {
  await page.goto(home + "#first-edit/type");
  await page.getByRole("textbox").fill("<h1>元の原稿</h1>");
  await page.goto(home + "#paths");
  await page.getByText("進捗と下書きの引き継ぎ", { exact: true }).click();
  const snapshot = () => page.evaluate(() => ({ ...localStorage }));
  const before = await snapshot();
  await page.locator("input[type=file]").setInputFiles(upload({
    version: 1, last: "first-edit/quiz", units: { "first-edit": { html: "新しい原稿" } },
    courses: { python: { route: "54/1/slide", drafts: {}, quizzes: { "54/1/slide": 0 }, completed: {} } },
    paths: { last: "python", positions: { python: "54/1/slide" } },
  }));
  const confirm = page.getByRole("button", { name: "この記録を読み込む" });
  for (const key of ["yomikumu/course/v1", "yomikumu/paths/v1"]) {
    await page.evaluate(key => {
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (name, value) {
        if (name === key) {
          Storage.prototype.setItem = set;
          throw new DOMException("容量不足", "QuotaExceededError");
        }
        set.call(this, name, value);
      };
    }, key);
    await confirm.click();
    assert.match(await page.locator("#transfer-status").innerText(), /保存できません/);
    assert.deepEqual(await snapshot(), before);
    assert.equal(await page.evaluate(() => readProgress().units["first-edit"].html), "<h1>元の原稿</h1>");
    assert.equal(await page.evaluate(() => savedPath().last), "html");
  }
  await confirm.click();
  await page.reload();
  await page.getByRole("link", { name: /前回の続きへ.*Python基礎/ }).waitFor();
  assert.equal(await page.evaluate(() => readProgress().units["first-edit"].html), "新しい原稿");
}

async function verifyTemporaryPosition(page) {
  await page.goto(home + "#first-edit/1");
  await page.locator("main iframe").waitFor();
  await page.evaluate(() => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = () => { throw new DOMException("容量不足", "QuotaExceededError"); };
    try { YomikumuPaths.remember("html", "first-edit/2"); }
    finally { Storage.prototype.setItem = set; }
  });
  await page.goto(home + "#paths");
  assert.equal(await page.getByRole("link", { name: /前回の続きへ/ }).getAttribute("href"), "#first-edit/2");
}

async function verifyUnreadableProgress(page) {
  await page.goto(home);
  await page.getByText("進捗と下書きの引き継ぎ", { exact: true }).click();
  const saved = JSON.stringify({ version: 1, last: "", units: {
    "first-edit": { html: "残したい原稿" }, padding: { pieces: ["旧版の選択肢"] },
  } });
  await page.evaluate(raw => localStorage.setItem(progressKey, raw), saved);
  await page.locator("input[type=file]").setInputFiles(upload({ version: 1, last: "", units: {} }));
  await page.getByRole("button", { name: "この記録を読み込む" }).click();
  assert.match(await page.locator("#transfer-status").innerText(), /読み込みを中止/);
  assert.equal(await page.evaluate(() => localStorage.getItem(progressKey)), saved);
}

async function verifyResume(page) {
  for (const [course, route] of [["typescript", "infer/write"], ["tailwind", "padding/write"]]) {
    const url = new URL(course + "/index.html", home).href;
    await page.goto(url + "#" + route.replace("write", "slide"));
    await page.goto(url + "#contents");
    await page.getByText("進捗と下書きの引き継ぎ", { exact: true }).click();
    const input = page.locator("input[type=file]");
    await input.setInputFiles(upload({ version: 1, units: {}, last: "", courses: {}, paths: { last: "", positions: {} } }));
    await page.getByText(/このコースの進捗ファイルを選んでください/).waitFor();
    assert.equal(await page.evaluate(id => YomikumuPaths.read().positions[id], course), route.replace("write", "slide"));
    await input.setInputFiles(upload({ version: 1, units: {}, last: route }));
    await page.getByText(/読み込みました/).waitFor();
    await page.goto(home);
    assert.equal(await page.getByRole("link", { name: /前回の続きへ/ }).getAttribute("href"), course + "/index.html#" + route);
    await page.goto(url);
    await page.getByText("進捗と下書きの引き継ぎ", { exact: true }).click();
    await input.setInputFiles(upload({ version: 1, units: {}, last: "" }));
    await page.getByText(/読み込みました/).waitFor();
    assert.equal(await page.evaluate(id => YomikumuPaths.read().positions[id], course), undefined);
  }
}

async function verifySlidePosition(page) {
  await page.goto(home + "#first-edit/type");
  const editor = page.getByRole("textbox");
  await editor.fill("保存した下書き");
  await page.goto(home + "#first-edit/1.0");
  await page.locator("main iframe").waitFor();
  assert.equal(await page.evaluate(() => readProgress().last), "first-edit/1");
  // 旧版が保存した位置だけが不正でも、ほかの単元を含む下書きは残す。
  await page.evaluate(() => {
    localStorage.setItem(progressKey, JSON.stringify({ ...readProgress(), last: "first-edit/1.0" }));
  });
  await page.reload();
  await page.goto(home + "#first-edit/type");
  assert.equal(await editor.inputValue(), "保存した下書き");
  await editor.fill("再開後の下書き");
  await page.reload();
  assert.equal(await editor.inputValue(), "再開後の下書き");
}

(async () => {
  const browser = await chromium.launch();
  try {
    for (const check of [verifyRollback, verifyTemporaryPosition, verifyUnreadableProgress, verifyResume, verifySlidePosition]) {
      const page = await browser.newPage();
      await check(page);
      await page.close();
    }
    console.log("保存失敗時の復元、コース別の引き継ぎと再開、旧版の下書きを確認");
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

"use strict";

window.YomikumuPaths = (() => {
  const key = "yomikumu/paths/v1";
  const courses = new Set(["html", "javascript", "tailwind", "dom", "typescript", "react", "next", "python", "python-practice", "python-oop"]);
  let fallback = { last: "", positions: {} };
  let unsaved = false;

  function validRoute(route) {
    return typeof route === "string" && /^[a-z0-9-]+(?:\/[a-z0-9-]+){0,4}$/.test(route) && route.length <= 96;
  }

  function validate(record) {
    if (!record || typeof record.positions !== "object" || !record.positions || Array.isArray(record.positions))
      throw Error("再開位置");
    const positions = {};
    for (const [course, route] of Object.entries(record.positions)) {
      if (!courses.has(course) || !validRoute(route)) throw Error("再開位置");
      positions[course] = route;
    }
    if (typeof record.last !== "string" || (record.last !== "" && !Object.hasOwn(positions, record.last))) throw Error("前回のコース");
    return { last: record.last, positions };
  }

  function read() {
    // 容量不足で保存できなかった場合は、古い位置で上書きしない。
    if (unsaved) return fallback;
    try {
      const saved = localStorage.getItem(key);
      if (saved) fallback = validate(JSON.parse(saved));
    } catch { /* 保存できない端末でもこの画面では再開できる。 */ }
    return fallback;
  }

  function merge(incoming) {
    const previous = read();
    return { last: incoming.last || previous.last, positions: { ...previous.positions, ...incoming.positions } };
  }

  // 進捗ファイルは全コースと再開位置をまとめて保存し、失敗時は書き込み前に戻す。
  function saveImport(records, paths) {
    const writes = [...records];
    if (paths) writes.push([key, validate(paths)]);
    const saved = [];
    try {
      for (const [name, data] of writes) {
        const previous = localStorage.getItem(name);
        localStorage.setItem(name, JSON.stringify(data));
        saved.push([name, previous]);
      }
    } catch (error) {
      for (const [name, previous] of saved.reverse()) {
        if (previous === null) localStorage.removeItem(name);
        else localStorage.setItem(name, previous);
      }
      throw error;
    }
    if (paths) {
      fallback = paths;
      unsaved = false;
    }
  }

  function replaceCourse(course, storageKey, data) {
    const current = read();
    const positions = { ...current.positions };
    let last = current.last;
    if (data.last) {
      positions[course] = data.last;
      last = course;
    } else {
      delete positions[course];
      if (last === course) last = "";
    }
    saveImport([[storageKey, data]], { last, positions });
  }

  function remember(course, route) {
    if (!courses.has(course) || !validRoute(route)) return;
    fallback = merge({ last: course, positions: { [course]: route } });
    try {
      localStorage.setItem(key, JSON.stringify(fallback));
      unsaved = false;
    } catch { unsaved = true; }
  }

  function completedPythonClassIntro() {
    try {
      const completed = JSON.parse(localStorage.getItem("yomikumu-python-oop-v1"))?.completed;
      return [1, 2, 3].every(step =>
        ["tap", "code"].some(mode => completed?.["63/" + step + "/write/" + mode] === true));
    } catch { return false; }
  }

  return { read, merge, saveImport, replaceCourse, validate, remember, completedPythonClassIntro };
})();

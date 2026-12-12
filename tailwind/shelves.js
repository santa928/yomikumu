"use strict";

readingChapters.push({
  id: "responsive",
  title: "画面幅に合わせてカードを並べ、文字色をそろえる",
  intro: "見本の幅を切り替えて並びを変え、二冊に共通の文字色を付けます。ブラウザで練習したあと、Docker と Compose が使えるPCでは、ファイルを保存してCSSを作る実習にも進めます。",
  sample: "shelf/index.html", widths: true
});
partLabels.theme = "テーマ";
partLabels.first = "一冊目のカード";
const river = "@theme { --color-river: #215348; }";
const plum = "@theme { --color-river: #613e57; }";
const dusk = "@theme { --color-dusk: #613e57; }";
const shelfSteps = [
  {
    id: "column", title: "画面が狭いときにカードを縦に並べる",
    why: "狭い画面で横に並べると、紹介文が何度も折り返されます。親要素の flex を残して、並ぶ向きも指定しましょう。flex-col の col は column（縦の列）の略です。横一列を指定する名前は flex-row です。",
    example: { part: "shelf", before: "flex", after: "flex flex-col" },
    result: "二冊目が一冊目の下に来ます。上から順に読めます。",
    prompt: "親要素に flex を付けて、並ぶ向きを縦にします。前の章の gap を使って、二冊の間も 0.5rem 空けてください。",
    fields: [{ part: "shelf", solution: "flex flex-col gap-2", options: ["gap-4", "flex", "flex-row", "gap-2", "flex-col"] }],
    checks: [
      { part: "shelf", properties: ["display", "flexDirection"], hint: "二冊を包む親を flex の縦並びにします。" },
      { part: "shelf", properties: ["rowGap"], hint: "二冊の間を 0.5rem 空けましょう。" }
    ],
    quiz: ["2枚を囲む要素の class が flex のとき、flex-col を足すと2枚目はどこに表示されますか？", ["一冊目の上", "一冊目の下", "画面の右外", "同じ位置"], 1, "col は column、上から下に並ぶ方向です。"]
  },
  {
    id: "wide", title: "640px以上の画面でカードを横に並べる",
    why: "flex flex-col で、まずどの幅でも縦に並べます。次に sm:flex-row を加えます。sm: は画面幅が 40rem（この見本では640px）以上という条件です。639pxなら縦のまま、640pxからは横向きの flex-row が優先されます。",
    example: { part: "shelf", before: "flex flex-col", after: "flex flex-col sm:flex-row", width: 680 },
    result: "「狭い幅」（300px）と「広い幅」（680px）を交互に押して、同じ指定でも縦並びと横並びが切り替わることを確かめましょう。",
    prompt: "2枚のカードを、画面幅が640px未満なら縦一列、640px以上なら横一列に並べてください。",
    fields: [{ part: "shelf", solution: "flex flex-col sm:flex-row", options: ["sm:flex-col", "flex-col", "flex", "sm:flex-row", "flex-row"] }],
    checks: [
      { part: "shelf", width: 639, properties: ["display", "flexDirection"], hint: "639pxでは縦一列になるように、基本の向きを決めます。" },
      { part: "shelf", width: 640, properties: ["display", "flexDirection"], hint: "640pxになったら横一列になる条件を足します。" }
    ], widths: true,
    quiz: ["flex flex-col sm:flex-row を指定した一覧を、幅639pxで開くと？", ["条件付きの横並びになる", "すべて消える", "縦一列に並ぶ", "文字が大きくなる"], 2, "sm: が効き始めるのは、この設定では640pxからです。"]
  },
  {
    id: "name-color", title: "2枚のカードの文字色を一か所で決める",
    why: "今度は自分で色に名前を付けます。CSSの @theme の中で、<code>--color-</code> の後ろに名前、コロンの右に色を書きます。ここでは # と6桁の英数字で表した緑色（#215348）に river と名付けました。",
    guide: "HTMLでは text-river でその色を文字に使えます。text-lg の lg はサイズ名、river は色の名前です。HTMLはそのままで、CSSの色番号だけを変えてみましょう。",
    base: { card: "text-river", other: "text-river" },
    example: { part: "theme", before: river, after: plum },
    result: "定義一か所の変更で、同じ text-river を使った二冊とも緑からすもも色に変わります。",
    prompt: "二冊ともすでに text-river を使っています。CSSで river という名前を保ったまま、色番号を #613e57 に変えてください。",
    fields: [{ part: "theme", solution: plum, options: [river, "@theme { --color-paper: #613e57; }", plum] }],
    checks: [{ part: "card", properties: ["color"], sharedColor: true, hint: "text-river が読む --color-river に #613e57 を付けます。" }],
    quiz: ["--color-river の色を文字に使う名前は？", ["river-text", "text-river", "bg-river", "p-river"], 1, "text- にテーマの色名を続けると文字に効きます。"]
  },
  {
    id: "reuse", title: "定義した色を複数のカードで使い回す",
    why: "今度はCSSで dusk という色を用意してあります。一冊目の class にある text-dusk を二冊目にも付けて、両方の文字色をそろえます。bg-dusk を選ぶと、同じ色が背景に付きます。",
    base: { theme: dusk },
    example: { part: "other", before: "", after: "text-dusk", base: { card: "text-dusk" } },
    result: "二冊目にも同じすもも色が付き、次回はテーマ一か所で両方を変えられます。",
    prompt: "練習では二冊とも class が空です。一冊目と二冊目の両方に、用意された dusk を文字色として使ってください。",
    fields: [
      { part: "card", label: partLabels.first, solution: "text-dusk", options: ["bg-dusk", "text-dusk", "text-black"] },
      { part: "other", solution: "text-dusk", options: ["text-black", "bg-dusk", "text-dusk"] }
    ],
    checks: [
      { part: "card", properties: ["color"], sharedColor: true, hint: "一冊目の文字に dusk を使います。" },
      { part: "other", properties: ["color"], sharedColor: true, hint: "二冊目の文字にも同じ dusk を使います。" }
    ],
    quiz: ["二冊の色を次回一か所から変えるには？", ["書名を同じにする", "ボタンを消す", "二冊に別々の色番号を直書き", "二冊とも同じテーマ色を使う"], 3, "共通の名前を使うと、その定義を変えたときに両方へ届きます。"]
  },
  {
    id: "local-shelf", title: "PCでCSSを生成し、作ったページをブラウザで開く",
    why: "ここまでの見本では、クラスを変えるたびに教材がCSSを作っていました。PCの実習では自分でこの処理（ビルド）を実行します。使うのは Tailwind CLI という、文字で命令を入力して動かす道具です。",
    guide: "材料は HTML（index.html）のクラス名と CSS（input.css）の色の定義です。CLI が作った shelf.css をブラウザが読み込むと、並びと文字色が反映されます。まずは下の見本で両方を確かめましょう。",
    example: { part: "shelf", before: "flex flex-col gap-4", after: "flex flex-col gap-4 sm:flex-row", width: 680, base: { card: "text-dusk", other: "text-dusk", theme: dusk } },
    result: "画面幅が640px以上になると、2枚のカードが横一列に並びます。二冊の文字色は同じです。",
    prompt: "夕暮れ文庫の読書棚を組み立てます。上から順に四つの欄を埋めて、表示を確かめましょう。",
    steps: [
      "親要素で640px未満は縦、640px以上は横に並べ、二冊の間を 1rem 空けます。",
      "テーマのCSSで #613e57 に名前を付けます。見本の名前は dusk です。",
      "その名前を使って一冊目と二冊目の文字色をそろえます。"
    ],
    fields: [
      { part: "shelf", solution: "flex flex-col gap-4 sm:flex-row", options: ["flex", "flex-col", "sm:flex-col", "gap-4", "sm:flex-row", "gap-2"] },
      { part: "theme", solution: dusk, options: ["@theme { --color-river: #215348; }", dusk] },
      { part: "card", label: partLabels.first, solution: "text-dusk", options: ["text-dusk", "bg-dusk", "text-black"] },
      { part: "other", solution: "text-dusk", options: ["text-black", "text-dusk", "bg-dusk"] }
    ],
    checks: [
      { part: "shelf", width: 639, properties: ["display", "flexDirection"], hint: "狭い幅で二冊を縦に並べます。" },
      { part: "shelf", width: 640, properties: ["display", "flexDirection"], hint: "640pxから横並びにします。" },
      { part: "shelf", properties: ["rowGap", "columnGap"], hint: "カードの間隔を 1rem にします。" },
      { part: "card", properties: ["color"], sharedColor: true, hint: "一冊目の文字に #613e57 を名付けたテーマ色を使います。" },
      { part: "other", properties: ["color"], sharedColor: true, hint: "二冊目の文字に同じテーマ色を使います。" }
    ], widths: true, local: true,
    quiz: ["手元で index.html を開く前に CLI が生成するものは？", ["新しい読者名", "画像の原本", "使ったクラスを含む shelf.css", "会員アカウント"], 2, "HTML のクラスを読んで、必要な表示ルールを一つのCSSファイルに書き出します。"]
  }
];
readingUnits.push(...shelfSteps.map(unit => ({ ...unit, chapter: 1 })));

"use strict";
const quizHtml = `<h2 id="question">開始前</h2><button id="left">左の答え</button>
<button id="right">右の答え</button><button id="next" disabled>次へ</button>
<p id="score">0点</p><p id="message" role="status"></p><button id="again" hidden>再挑戦</button>`;
const quizData = `const items = [
  { text: "夜の海を照らすのは？", choices: ["灯台", "小舟"], correct: 0 },
  { text: "風を受けて進むのは？", choices: ["桟橋", "帆船"], correct: 1 }
];`;
const colorData = `const items = [
  { text: "赤と黄を混ぜると？", choices: ["紫", "橙"], correct: 1 },
  { text: "青と黄を混ぜると？", choices: ["緑", "橙"], correct: 0 }
];`;
const quizRefs = `const q = id => document.getElementById(id);
const buttons = [q("left"), q("right")];`;
const quizBody = `let index = 0;
let score = 0;
let answered = false;
function draw() {
  const item = items[index];
  q("question").textContent = item.text;
  buttons.forEach((button, i) => {
    button.textContent = item.choices[i];
    button.disabled = false;
  });
  answered = false;
  q("next").disabled = true;
  q("again").hidden = true;
  q("message").textContent = "";
  q("score").textContent = score + "点";
}
buttons.forEach((button, choice) => {
  button.onclick = () => {
    if (answered) return;
    answered = true;
    const hit = choice === items[index].correct;
    if (hit) score += 1;
    q("message").textContent = hit ? "正解" : "不正解";
    q("score").textContent = score + "点";
    buttons.forEach(b => { b.disabled = true; });
    q("next").disabled = false;
  };
});
q("next").onclick = () => {
  if (!answered) return;
  index += 1;
  if (index < items.length) {
    draw();
  } else {
    q("question").textContent = "結果";
    q("message").textContent = "クイズ終了";
    q("next").disabled = true;
    q("again").hidden = false;
  }
};
q("again").onclick = () => {
  index = 0;
  score = 0;
  draw();
};
draw();`;
const seaQuiz = quizData+"\n"+quizRefs+"\n"+quizBody;
const earlyFinish = seaQuiz.replace('index < items.length','index < items.length - 1');
const missedReset = seaQuiz.replace('  score = 0;\n  draw();','  // 前回の得点が残る\n  draw();');
const paintQuiz = colorData+"\n"+quizRefs+"\n"+quizBody.replace('score += 1;', 'score += 2;');
const firstQuestion = quizData+"\n"+quizRefs+`
const item = items[0];
q("question").textContent = item.text;
q("left").textContent = item.choices[0];
q("right").textContent = item.choices[1];`;
const nextQuestion = quizData+"\n"+quizRefs+`
let index = 0;
function draw() {
  q("question").textContent = items[index].text;
  buttons.forEach((b, i) => { b.textContent = items[index].choices[i]; });
  q("next").disabled = true;
}
buttons.forEach(b => { b.onclick = () => { q("next").disabled = false; }; });
q("next").onclick = () => { if (index === 0) { index += 1; draw(); } };
draw();`;
const scoreOnce = firstQuestion+`
let answered = false;
let score = 0;
buttons.forEach((button, choice) => {
  button.onclick = () => {
    if (answered) return;
    answered = true;
    if (choice === item.correct) score += 1;
    q("score").textContent = score + "点";
  };
});`;
const seaFinished = [
  [t=>{t.click("#left");t.click("#left");return t.q("#score").textContent==="1点";},"最初の正解を連打しても1点にします。"],
  [t=>{t.click("#next");return t.q("#question").textContent==="風を受けて進むのは？";},"次へで二問目を表示します。"],
  [t=>{t.click("#left");t.click("#next");return t.q("#question").textContent==="結果" && t.q("#score").textContent==="1点";},"二問目に間違えても得点は変えず、二問の後に結果へ進みます。"],
];
const quizDomUnit = {
  id:"quiz-project",title:"練習：回答・採点・再挑戦をつないでクイズを作る",
  intro:"海のクイズで、答えを選ぶと得点が変わり、「次へ」で次の問題に進む仕組みを作ります。最後は、正解すると2点の絵の具クイズを作ります。",
  demo:{html:quizHtml,code:seaQuiz,tip:"一問目で「灯台」を二度押してから次へ進みます。二問目で「桟橋」を選び、結果を見て再挑戦してください。"},
  steps:[
    {
      title:"問題データの配列から、一問目と選択肢を表示する",html:quizHtml,
      explain: "一問の文章と左右の選択肢、正解の番号を一組にします。items[0] が一問目、items[1] が二問目です。見本は二問目を選んでいます。q(\"left\") は document.getElementById(\"left\") を呼ぶための短い書き方です。id をそのまま渡すので # は付きません。",
      example:firstQuestion.replace("items[0]","items[1]"),
      question:"最初の問題と左右の選択肢を同じ一件から表示するには、何を先に決めますか。",options:["最終得点","押した回数","items[0]","結果画面の色"],correct:2,feedback:"今表示する一件を決め、そのtextとchoicesを同じ一件から取り出します。",
      task:"items から選ぶ位置を変え、一問目「夜の海を照らすのは？」と、左右の選択肢「灯台」「小舟」を表示してください。",
      build:[firstQuestion.replace("items[0]","items[《1》]").replace('q("right").textContent = item.choices[1]','q("right").textContent = item.choices[《2》]'),["0","1"],["1","0"]],
      tests:[[t=>t.q("#question").textContent==="夜の海を照らすのは？","一問目の文章を見出しに表示します。"],[t=>t.q("#left").textContent==="灯台" && t.q("#right").textContent==="小舟","同じ一問目から左右の選択肢を表示します。"]],
    },
    {
      title:"回答したら「次へ」を押せるようにする",html:quizHtml,
      explain: "index は今の問題の番号です。draw() はその問題を表示し、「次へ」を押せない状態に戻します。buttons.forEach の b はボタン、i は左なら0、右なら1です。見本で左右どちらかを選び、「次へ」を押してみましょう。index はいくつ増えましたか。",
      showPieceLines:true,
      example:nextQuestion.replace('index += 1;', 'index += 0;'),
      question:"まだ回答していない時に使えるのはどれですか。",options:["再挑戦","次へだけ","結果だけ","左右の回答"],correct:3,feedback:"左右から選んでから次へ進むと、未回答で問題を飛ばさずに済みます。",
      task:"「次へ」を押すと二問目を表示するように直してください。二問目の答えを選ぶまでは、再び「次へ」を押せないようにします。",
      build:[nextQuestion.replace('index += 1;', 'index += 《1》;').replace('q("next").disabled = true;', 'q("next").disabled = 《2》;'),["1","0"],["true","false"]],
      tests:[[t=>t.q("#next").disabled,"回答前は次へを無効にします。"],[t=>{t.click("#right");return !t.q("#next").disabled;},"どちらかを選んだら次へ進めます。"],[t=>{t.click("#next");return t.q("#question").textContent==="風を受けて進むのは？" && t.q("#next").disabled;},"二問目を表示して、再び回答を待ちます。"]],
    },
    {
      title:"同じ問題では正解しても一度だけ加点する",html:quizHtml,
      explain: "見本で「灯台」を二度押すと2点になってしまいます。最初の回答を受けたら answered に記録し、二度目からは if (answered) return; で処理を終えます。choice は左が0、右が1。correct と同じ番号のときだけ加点します。",
      showPieceLines:true,
      example:scoreOnce.replace("answered = true;", "answered = false;"),
      question:"「灯台」を素早く二回押しても1点にするには何を覚えますか。",options:["選択肢の文字数","この問題に回答したか","次の問題名","ボタンの幅"],correct:1,feedback:"一回目を受けた時に回答済みにして、次の押下で同じ得点が入るのを防ぎます。",
      task:"最初の回答で answered を更新し、正答を二度押しても1点だけ加わるようにしてください。",
      build:[scoreOnce.replace("answered = true;", "answered = 《1》;").replace("choice === item.correct","choice 《2》 item.correct"),["true","false"],["===","!=="]],
      tests:[[t=>{t.click("#left");return t.q("#score").textContent==="1点";},"最初の正答には1点を加えます。"],[t=>{t.click("#left");t.click("#right");return t.q("#score").textContent==="1点";},"どのボタンを続けて押しても、回答済みなら得点を変えません。"]],
    },
    {
      title:"最後の問題の後に結果を表示する",html:quizHtml,
      explain: "二問の番号は 0 と 1 です。「次へ」で index を増やしたあと、1 なら二問目を描き、2 なら結果を表示します。見本は一問目のあとで 1 < 1 を調べるため、すぐ結果に進んでしまいます。",
      showPieceLines:true,
      excerpt:earlyFinish.slice(earlyFinish.indexOf('q("next").onclick'), earlyFinish.indexOf('q("again").onclick')).trim(),
      example:earlyFinish,
      question:"二問だけのクイズで、結果に切り替える時はいつですか。",options:["最初の回答前","一問目を出す前","二問を答えて次へ進んだ時","一問目の直後"],correct:2,feedback:"二問目の回答までは問題画面を保ち、次へで結果にします。",
      task:"indexと問題数の比較を直し、一問目・二問目・結果の順にしてください。",
      build:[seaQuiz.replace('index < items.length','index < 《1》').replace('q("question").textContent = "結果"','q("question").textContent = 《2》'),["items.length","items.length - 1"],['"結果"','"開始前"']],
      tests:seaFinished,
    },
    {
      title:"再挑戦で一問目と0点に戻す",html:quizHtml,
      explain: "「灯台」、次の問題で「桟橋」と答えて1点で終え、再挑戦してください。見本では問題番号だけが戻り、得点が残ります。再挑戦の処理で score も初期値に戻してから、draw() で一問目を描き直します。",
      showPieceLines:true,
      excerpt:missedReset.slice(missedReset.indexOf('q("again").onclick')),
      example:missedReset,
      question:"前回1点の後、再挑戦の最初に表示するものはどれですか。",options:["結果と1点","一問目と0点","二問目と0点","一問目と1点"],correct:1,feedback:"新しい挑戦は一問目から0点で始め、再び回答を受け付けます。",
      task:"再挑戦時に前回の得点を消す一行を足し、二回目も最初から採点してください。",
      build:[seaQuiz.replace('  score = 0;\n  draw();','  score = 《1》;\n  《2》;'),["0","score"],["draw()","q(\"again\").focus()"]],
      tests:[...seaFinished,[t=>{t.click("#again");return t.q("#question").textContent==="夜の海を照らすのは？" && t.q("#score").textContent==="0点" && !t.q("#left").disabled && t.q("#next").disabled;},"再挑戦で一問目と0点に戻し、最初の回答を受け付けます。"],[t=>{t.click("#right");return t.q("#score").textContent==="0点" && !t.q("#next").disabled;},"新しい挑戦で誤答を選ぶと0点のまま次へ進めます。"]],
    },
    {
      title:"総合練習：二問のクイズを採点し、結果を表示する",html:quizHtml,
      explain: "見本は海のクイズです。「灯台」「帆船」と答え、得点の変化と再挑戦の動きを確かめましょう。課題では同じ仕組みで絵の具のクイズを作ります。問題データと、一問で加える点数が変わります。",
      example:seaQuiz, excerpt:quizData, showPieceLines:true,
      checkpoints:[
        "問題を二つ用意する。正解の番号は一問目が右の1、二問目が左の0。",
        "一問目と0点を表示して「次へ」を無効にする。ここまでで一度実行し、表示を確かめる。",
        "回答は最初の一回だけ受け付け、正解なら2点を加える。「次へ」で回答待ちに戻し、二問目の後は結果を出す。",
        "再挑戦で0点に戻るか試す。右・右なら2点、右・左なら4点。",
      ],
      question:"新しいルールは正答2点です。正答を連打し、二問目に誤答した最終得点はどれですか。",options:["0点","1点","2点","4点"],correct:2,feedback:"二度押しても一問の正答は2点。誤答には加点しません。",
      task:"一問目は「赤と黄を混ぜると？」（左「紫」・右「橙」、正答は橙）、二問目は「青と黄を混ぜると？」（左「緑」・右「橙」、正答は緑）です。正答は2点、誤答は0点で、一問の回答は一度だけ受けます。回答後の「次へ」で問題か「結果」に進み、再挑戦で一問目・0点へ戻します。点数は「2点」の形式で表示します。",
      starter:"",build:[paintQuiz.replace('if (answered) return;','if (《1》) return;').replace('score += 2;', 'score += 《2》;').replace('  score = 0;\n  draw();','  score = 《3》;\n  draw();'),["answered","!answered"],["2","1"],["0","score"]],
      tests:[
        [t=>t.q("#question").textContent==="赤と黄を混ぜると？" && t.q("#left").textContent==="紫" && t.q("#right").textContent==="橙" && t.q("#score").textContent==="0点" && t.q("#next").disabled,"一問目の問題文・左右の選択肢・0点を表示し、回答を待ちます。"],
        [t=>{t.click("#right");t.click("#right");t.click("#left");return t.q("#score").textContent==="2点" && !t.q("#next").disabled;},"正答を二度押し、別の回答を押しても2点のまま次へ進めます。"],
        [t=>{t.click("#next");return t.q("#question").textContent==="青と黄を混ぜると？" && t.q("#left").textContent==="緑" && t.q("#right").textContent==="橙" && t.q("#next").disabled;},"二問目の問題文と選択肢を表示し、回答を待ちます。"],
        [t=>{t.click("#right");t.click("#next");return t.q("#question").textContent==="結果" && t.q("#score").textContent==="2点" && !t.q("#again").hidden;},"二問目の誤答で加点せず、最終得点と再挑戦を表示します。"],
        [t=>{t.click("#again");return t.q("#question").textContent==="赤と黄を混ぜると？" && t.q("#score").textContent==="0点" && t.q("#next").disabled;},"再挑戦で一問目・0点・未回答へ戻します。"],
        [t=>{t.click("#right");t.click("#next");t.click("#left");t.click("#next");return t.q("#score").textContent==="4点" && t.q("#question").textContent==="結果";},"次の挑戦で両方正解なら4点になります。"],
      ],
    },
  ],
};

"use strict";

const borderInputs = [2, 3, 4, 5, 6, 7];
const countInputs = [0, 1, 3];
const signsForScore = 'if (initialScore >= 6) {\n  console.log("合格");\n} else if (initialScore >= 3) {\n  console.log("もう一歩");\n} else {\n  console.log("再挑戦");\n}';
const numberLoop = 'for (let number = 1; number <= questionCount; number = number + 1) {\n  console.log(number);\n}';

const javascriptChoiceLessons = [
  {
    id: "js-compare", topic: "境目を決める", title: "比較で「指定した数以上」を判定する",
    goal: "「以上」を一つの式にし、境目の前と後の真偽を試す。",
    slides: [
      { title: "3点ちょうども「3点以上」に含まれる？", body: "initialScore >= 3 は、開始点が3以上かを調べる式です。開始点を2にして実行すると false、3にすると true と表示されます。>= は左右の数が等しい場合も含みます。", code: "console.log(initialScore >= 3);", variableStart: true, inputs: [2, 3, 4] },
      { title: "「より大きい」なら等しい点を含まない", body: "> に変えると、3点ちょうどは条件から外れます。逆向きの < は「より小さい」、<= は「以下」です。3点ちょうどを含むのは、どの行でしょうか。", code: "console.log(3 >= 3);\nconsole.log(3 > 3);\nconsole.log(3 < 3);\nconsole.log(3 <= 3);" },
    ],
    quiz: { prompt: "3点ちょうどで true になる式は？", options: ["3 > 3", "3 < 3", "3 >= 3", "3 + 3"], correct: 2,
      reasons: ["同じ数なので「より大きい」は false です。", "同じ数なので「より小さい」は false です。", ">= は同じ数も含みます。", "これは数の6を得る式です。"] },
    exercise: { field: "javascript", variableStart: true, inputs: [3, 4, 5], task: "開始点が4点以上かを調べ、コンソールに一行表示してください。3点なら false、4点と5点なら true になるようにします。",
      code: "console.log(initialScore > 4);", answer: "console.log(initialScore >= 4);", review: 0,
      hint: "「以上」には、同じ点を含む >= を使えます。", build: { code: "console.log(initialScore ① ②);", slots: [["同じ点を含める印", ">", ">="], ["境目の点", "3", "4"]] },
      expected: start => [start >= 4], hints: ["4点が true、3点が false になる境目を作りましょう。"] },
  },
  {
    id: "js-two-doors", topic: "条件で分ける", title: "if と else でどちらか一方の処理を実行する",
    goal: "条件に合えば「入場」、合わなければ「待機」と表示する。",
    slides: [
      { title: "条件に合うときだけ表示する", body: "クイズで3点以上取ると次の部屋に進める、という例です。if の丸かっこに条件、続く波かっこの中に実行する行を置きます。3点なら「入場」が出ます。2点ではその行を飛ばすので、コンソールの出力は空です。", code: 'if (initialScore >= 3) {\n  console.log("入場");\n}', variableStart: true, inputs: [2, 3] },
      { title: "条件が false のときは「待機」を表示する", body: "else の中には、条件が false のときに実行する行を置きます。開始点を2にして実行すると「待機」と表示されます。", code: 'if (initialScore >= 3) {\n  console.log("入場");\n} else {\n  console.log("待機");\n}', variableStart: true, inputs: [2, 3] },
    ],
    quiz: { prompt: "if の条件が false のときに進むのはどこ？", options: ["if の中だけ", "両方の中", "最初からやり直す", "else の中"], correct: 3,
      reasons: ["if の中は true のときに進みます。", "この二つから一方に進みます。", "条件を読み直す指定はありません。", "条件に合わなかった場合をここに書きます。"] },
    exercise: { field: "javascript", variableStart: true, inputs: [3, 4, 5], task: "4点以上なら「通過」、それより低ければ「待機」と表示してください。どの点でも、案内は一行だけ出します。",
      code: 'if (initialScore >= 4) {\n  console.log("通過");\n}', answer: 'if (initialScore >= 4) {\n  console.log("通過");\n} else {\n  console.log("待機");\n}', review: 1, hint: "「待機」を表示する行は else の波かっこに入れます。",
      build: { code: 'if (initialScore >= 4) {\n  console.log("①");\n} else {\n  console.log("②");\n}', slots: [["4点以上の案内", "通過", "待機"], ["それ以外の案内", "通過", "待機"]] },
      expected: start => [start >= 4 ? "通過" : "待機"], hints: ["4点以上では「通過」、4点に届かないときは「待機」を出しましょう。"] },
  },
  {
    id: "js-three-messages", topic: "条件の順番", title: "条件を順に調べて三つの処理から一つを選ぶ",
    goal: "条件を上から確かめ、点数に合うメッセージを一つだけ表示する。",
    slides: [
      { title: "二番目の条件はいつ調べる？", body: "最初の条件に合わなかったとき、else if でもう一つの条件を調べます。5点以上で「金」、3点以上で「銀」、それ以外で「銅」です。点数を選んで三つの表示を試せます。",
        code: 'if (initialScore >= 5) {\n  console.log("金");\n} else if (initialScore >= 3) {\n  console.log("銀");\n} else {\n  console.log("銅");\n}', variableStart: true, inputs: [2, 3, 5] },
      { title: "先に当てはまったところで決まる", body: "この見本では3点以上を先に調べます。5点もそこで「銀」に決まり、次の「金」に届きません。高い点を先に調べると、重なった条件を区別できます。", code: 'if (initialScore >= 3) {\n  console.log("銀");\n} else if (initialScore >= 5) {\n  console.log("金");\n} else {\n  console.log("銅");\n}', variableStart: true, inputs: [5, 3, 2] },
    ],
    quiz: { prompt: "「6点以上は合格、3点以上はもう一歩」のとき、6点には両方の条件が当てはまります。どちらから調べる？", options: ["6点以上", "3点以上", "点を表示した後で決める", "条件の順はいつも同じ結果"], correct: 0,
      reasons: ["6点以上で「合格」を表示し、残りの点数で二番目の条件を調べます。", "6点でも最初の条件に合い、「もう一歩」が出てしまいます。", "案内の前に条件を確かめます。", "条件が重なると、先に当たったほうが採用されます。"] },
    exercise: { field: "javascript", variableStart: true, inputs: borderInputs, task: "6点以上で「合格」、3〜5点で「もう一歩」、2点以下で「再挑戦」です。条件の順を決め、どの点でも案内を一つだけ表示してください。",
      code: signsForScore.replace(">= 6", ">= 3"), answer: signsForScore, review: 1,
      hint: "6点はどちらの条件にも合います。重なるところでは、先に選びたい案内の条件を上に置きます。",
      build: { code: signsForScore.replace(">= 6", ">= ①").replace(">= 3", ">= ②"), slots: [["合格の境目", "3", "6"], ["もう一歩の境目", "3", "6"]] },
      expected: start => [start >= 6 ? "合格" : start >= 3 ? "もう一歩" : "再挑戦"], hints: ["合格を先に選び、残りから3点以上を選びましょう。6点と3点ちょうどの案内も確かめます。"] },
  },
  {
    id: "js-numbers", topic: "同じ手順を繰り返す", title: "処理を繰り返して連続した番号を表示する",
    goal: "一回分の表示を繰り返し、問題数がゼロのときは何も出さない。",
    slides: [
      { title: "まず二問分の番号を表示する", body: "最初の番号は1です。1を表示したら番号を1増やし、同じ表示の行でもう一度 number を読みます。三問目も表示するなら、最後の二行をもう一度書くことになります。", code: "let number = 1;\nconsole.log(number);\nnumber = number + 1;\nconsole.log(number);" },
      { title: "for に開始値・条件・更新を書く", body: "for の丸かっこは ; で三つに分けます。最初に一度だけ番号を1にし、番号が問題数 questionCount 以下なら波かっこの中で表示します。表示の後に番号を1増やし、また条件を調べます。3問なら、番号が4になったところで止まります。",
        code: numberLoop, variableStart: true, inputs: [3, 0, 1], inputLabel: "問題数" },
      { title: "表示する前に条件を確かめる", body: "問題数を1にすると、1 < 1 は false、1 <= 1 は true です。最後の番号まで表示するには、どちらを for の条件に使えばよいでしょうか。次に問題数を0にして「見本を実行」を押すと、最初の番号からどちらも false になります。",
        code: "const number = 1;\nconsole.log(number < questionCount);\nconsole.log(number <= questionCount);", variableStart: true, inputs: [1, 0, 3], inputLabel: "問題数" },
    ],
    quiz: { prompt: "問題数が0です。番号1から、番号が問題数以下の間だけ表示すると何行出る？", options: ["1行", "0行", "3行", "いつまでも続く"], correct: 1,
      reasons: ["最初から 1 <= 0 が false です。", "最初の条件が false なので表示する行へ進みません。", "3問のときの行数です。", "続ける条件が最初から成立しません。"] },
    exercise: { field: "javascript", variableStart: true, inputs: countInputs, inputLabel: "問題数",
      task: "問題数 questionCount が3なら1、2、3を一行ずつ、1なら1だけ、0なら空の出力にしてください。繰り返す条件を直して最後の番号も出してください。",
      code: numberLoop.replace("<= questionCount", "< questionCount"), answer: numberLoop, review: 1,
      hint: "最後の番号と問題数が同じときも表示するため、続ける条件に「等しい」を含めます。",
      build: { code: numberLoop.replace("= 1;", "= ①;").replace("<= questionCount", "② questionCount"), slots: [["最初の番号", "0", "1"], ["最後の番号を含む条件", "<", "<="]] },
      expected: count => Array.from({ length: count }, (_, i) => i + 1), hints: ["1から始め、最後の番号まで一行ずつ表示しましょう。"], extraHint: "問題数を超えて表示しています。0問なら一行も出さず、3問なら3で止めましょう。" },
  },
];

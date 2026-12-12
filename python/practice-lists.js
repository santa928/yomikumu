"use strict";

{
  const records = [[], [30], [15, 30, 60, 120]];
  function cases(expected) {
    return records.map((list, i) => check(["記録なし", "30分だけ", "境界と複数件"][i], expected[i] + "\n", {
      before: "minutes = " + JSON.stringify(list), observe: "minutes", value: list,
      hint: i === 2 ? "15分・30分・60分・120分を別々にたどり、どれを残すか、何に変えるかを見直しましょう。" : "",
    }));
  }
  pythonChapters.push({
    id: "59", title: "条件に合う値を選び、変換したリストを作る",
    goal: "読書時間のリストから30分以上の記録を選び、60で割って時間に変えます。元のリストは変えず、新しいリストを作ります。",
    demo: { prompt: "30と入力すると、30分以上の記録が時間単位で表示されます。次は60と入力し、どの記録が残るか比べましょう。", input: "30",
      code: "limit = int(input())\nminutes = [15, 30, 60, 120]\nprint([m / 60 for m in minutes if m >= limit])" },
    lessons: [
      {
        title: "空のリストに一件ずつ足す", text: "読書時間を分から時間に直します。hours = [] で空のリストを作り、append で末尾に値を1件ずつ追加します。/ は割り算です。30 / 60 を追加すると [0.5]、次に 60 / 60 を追加すると [0.5, 1.0] になります。元の minutes は変わりません。",
        code: "minutes = [30, 60]\nhours = []\nfor m in minutes:\n    hours.append(m / 60)\nprint(hours)", output: "[0.5, 1.0]",
        quiz: ["30分と60分を時間単位に直すと、記録は何件になりますか。", ["0件", "1件", "2件のまま", "60件"], 2, "一つの記録に対して一つを加えるので、値だけが変わります。"],
        guide: exercise("分のまま追加する見本を直し、時間にした一覧を表示しましょう。元の minutes は残します。", "hours = []\nfor m in minutes:\n    hours.append(m)\nprint(hours)", "hours = []\nfor m in minutes:\n    hours.append(m / 60)\nprint(hours)", cases(["[]", "[0.5]", "[0.25, 0.5, 1.0, 2.0]"]), "append の丸かっこの中で、分を表す m を60で割ります。"),
        write: exercise("読書時間に毎回5分ずつ足した新しい一覧を表示しましょう。元の minutes が [10, 20] なら [15, 25]、空なら [] です。元の minutes は変えません。", "", "with_notes = []\nfor m in minutes:\n    with_notes.append(m + 5)\nprint(with_notes)", cases(["[]", "[35]", "[20, 35, 65, 125]"]), "空のとき何も表示されない場合は、print が for の中に入っていないか確かめましょう。新しい一覧に m + 5 を追加し終えてから一度だけ表示します。"),
      },
      {
        title: "変換したリストを内包表記で作る", text: "[m / 60 for m in minutes] は、前の for と append と同じ一覧を1行で作ります。for m in minutes が1件ずつ選ぶところ、左の m / 60 が新しい一覧に入れる値です。これは内包表記と呼ばれます。手順が増えて読みにくくなったら、前の for で書いてかまいません。",
        code: "minutes = [30, 60]\nprint([m / 60 for m in minutes])", output: "[0.5, 1.0]",
        quiz: ["[m + 2 for m in [5, 8]] の結果は？", ["[7, 10]", "[5, 8]", "[2]", "[5, 8, 2]"], 0, "各値に2を足して新しい一覧に入れます。"],
        guide: exercise("見本の変換部分を直し、1分を60秒として秒の一覧を作りましょう。", "print([m / 60 for m in minutes])", "print([m * 60 for m in minutes])", cases(["[]", "[1800]", "[900, 1800, 3600, 7200]"]), "秒は分より数が大きくなるので60を掛けます。"),
        write: exercise("各記録の時間を2倍にした別の一覧を表示しましょう。元の値を残します。", "", "print([m * 2 for m in minutes])", cases(["[]", "[60]", "[30, 60, 120, 240]"]), "新しい値を書く位置に m * 2 を置きます。"),
      },
      {
        title: "条件に合う値だけをリストに入れる", text: "内包表記の末尾に if m >= 30 と書くと、30分以上の記録だけが新しいリストに入ります。元の [15, 30, 60] からは30と60が残ります。",
        code: "minutes = [15, 30, 60]\nprint([m for m in minutes if m >= 30])", output: "[30, 60]",
        quiz: ["30分以上を残したときに変わるのは？", ["残る記録の単位", "条件外の記録を除いた件数", "元の minutes の値", "すべての値が2倍"], 1, "残した30と60の値は同じで、15だけが外れます。"],
        guide: exercise("30分ちょうども残るように比較を直しましょう。", "print([m for m in minutes if m > 30])", "print([m for m in minutes if m >= 30])", cases(["[]", "[30]", "[30, 60, 120]"]), "等しい場合を含める記号は >= です。"),
        write: exercise("短い読書だけを調べます。30分より短い記録を分のまま一覧にしましょう。", "", "print([m for m in minutes if m < 30])", cases(["[]", "[]", "[15]"]), "境界の30分は入れず、左側に入れる値は m のままです。"),
      },
      {
        title: "残した記録だけ単位を変える", text: "if m >= 30 で30分以上の記録を選び、選んだ値を m / 60 で時間に直します。30分は0.5時間、60分は1.0時間として新しいリストに入ります。",
        code: "minutes = [15, 30, 60]\nprint([m / 60 for m in minutes if m >= 30])", output: "[0.5, 1.0]",
        quiz: ["60分以上を残して時間にすると、[30, 60, 120] は？", ["[60, 120]", "[0.5, 1.0, 2.0]", "[1.0, 2.0]", "[2.0]"], 2, "元の60と120を選び、それぞれ60で割ります。"],
        guide: exercise("30分以上の代わりに、60分以上を残して時間に変えましょう。", "print([m / 60 for m in minutes if m >= 30])", "print([m / 60 for m in minutes if m >= 60])", cases(["[]", "[]", "[1.0, 2.0]"]), "選ぶ条件の右だけを60にします。"),
        write: exercise("30分を超えた読書記録だけを選び、それぞれに感想を書く10分を足した一覧を表示しましょう。", "", "print([m + 10 for m in minutes if m > 30])", cases(["[]", "[]", "[70, 130]"]), "30分ちょうどを外す条件と、残した値に10を足す式を分けて書きます。"),
      },
    ],
  });
}

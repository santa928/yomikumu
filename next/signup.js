"use strict";
nextChapters.push({
  id:"signup",title:"フォームをサーバーで受け付け、入力エラーから再送できるようにする",
  goal:"架空の表示名と人数で読書会に申し込みます。完成例を手元の /signup-lab で開き、4名を送ってから2名に直してみましょう。",
  examples:[
    ["/signup-lab　送信中","申込を送っています。ボタンは送信中です。"],
    ["/signup-lab　こまどり・4名","人数は1〜3の整数を入力してください。表示名と4が残ります。"],
    ["/signup-lab　2名に直して再送","こまどりさん、2名で受付済み。受付番号が一件表示されます。"],
  ],
});
const signupExamples = {
  fields:`export default function Fields({ values }) {
  return <>
    <label>架空の表示名 <input name="reader" defaultValue={values.alias} /></label>
    <label>人数 <input name="seats" inputMode="numeric" defaultValue={values.seats} /></label>
  </>;
}`,
  rules:`export function validateRegistration(values) {
  if (!values.alias.trim()) return "表示名を入力してください。";
  if (!/^\\d+$/.test(values.seats.trim())) return "人数は1〜3の整数を入力してください。";
  return "";
}`,
  retain:`export function retain(values) {
  return { alias: "", seats: values.seats };
}`,
  action:`"use server";
import { readValues, validate, errorReply, accept } from "./server";

export async function reserve(previous, formData) {
  const values = readValues(formData);
  const message = validate(values);
  if (message) return errorReply(previous, values, message);
  return errorReply(previous, values, "受付の処理を書いてください。");
}`,
  pending:`export default function Submit({ pending, accepted }) {
  return <button type="submit">申込を送信</button>;
}`,
};
nextLessons.push(
 {
  chapter:"signup",id:"signup-send",pcPath:"/signup-lab/fields",title:"項目に名前を付けてフォームの値を送る",
  slides:[
   ["欄に名前を付けて送る","nameはサーバーに届く項目の名前です。ラベルは人が読む表示、nameは受け取り側が値を探すための指定です。「こまどり」と2を入れ、送信ボタンを押します。",'<label>架空の表示名 <input name="alias" /></label>\n<input name="seats" inputMode="numeric" />','サーバーでaliasを読むと「こまどり」、seatsを読むと文字列の「2」が届きます。'],
   ["フォームを送って受付結果を表示する","フォームのactionにはデータを受け取る処理が用意されています。ボタンだけでなく、欄でEnterを押しても送信できます。",'<form action={send}>\n  <input name="alias" />\n  <button type="submit">申込を送信</button>\n</form>',"正しい表示名・人数なら「こまどりさん、2名で受付済み」と出ます。"],
   ["入力した値をサーバーで取り出す", "送った項目と値をまとめたものが FormData です。get に input の name を渡すと、その欄の値が返ります。「こまどり」と2を入力した場合を見てみましょう。", "formData.get(\"alias\")  // \"こまどり\"\nformData.get(\"seats\")  // \"2\"\nformData.get(\"reader\") // null", "見本には reader という名前の欄がないので null です。課題では、サーバーが探す alias と画面の input の名前がそろっているか確認します。"],
  ],
  quiz:["サーバーがformData.get('alias')で名前を読む時、表示名の欄に必要なのは？",['name="alias"','name="seats"','id="river"だけ','ボタン名をaliasにする'],0,"表示名と人数を、受け取り側が探すnameで送ります。"],
  build:['<input name="①" />\n<input name="②" />',[["表示名の項目","reader","alias"],["人数の項目","seats","count"]]],right:["alias","seats"],
  file:"app/signup-lab/fields.jsx",source:signupExamples.fields,answer:signupExamples.fields.replace('name="reader"','name="alias"'),
  task:"/signup-lab/fields の表示名を正しい項目名aliasで送ります。架空名「ことり」と2名を送り、サーバーが返す表示を確かめます。",hint:"サーバーが読むaliasと、表示名のinputのnameをそろえます。",
 },{
  chapter:"signup",id:"signup-validate",pcPath:"/signup-lab/validation",title:"送られた名前や人数がルールに合うかサーバーで調べる",
  slides:[
   ["フォームから届いた人数を文字列として調べる","キーボードを数字向けにしても、送られる値に数字以外が含まれる可能性があります。受け取ったサーバー側でも空白と範囲を確かめます。trim()は両端の空白を取り除きます。",'const seats = values.seats.trim();\nconst allowed = ["1", "2", "3"];\nallowed.includes(seats);','「 2 」は認められ、「0」「4」「1.5」「二」は人数エラーになります。'],
   ["入力に誤りがあれば理由を返す","validateRegistrationは問題があれば理由を、通れば空文字を返します。表示名が空白だけの時も、受付に進む前に止めます。",'if (!values.alias.trim()) return "表示名を入力してください。";\nreturn "";',"表示名が空なら、人数が正しくても受付番号は出ません。"],
   ["数字だけでも「4」は範囲外", "最初のコードの /.../.test は、文字列が指定したパターンに合うか調べます。ここでは数字が一つ以上並んでいれば通るため、4も通ります。許可したい候補を配列に並べて、同じ入力を調べましょう。", "/^\\d+$/.test(\"4\")             // true\n[\"1\", \"2\", \"3\"].includes(\"4\") // false", "if の中で ! を付けると、候補に含まれないときにエラーを返せます。"],
  ],
  quiz:["人数を 4 にして送信しました。サーバーが返すのは？",["4名で受付済み","1名に書き換えて受付","人数エラーと入力値","画面を閉じる"],2,"サーバーでも人数が 1〜3 の整数かを調べます。4 は範囲外なので、理由と入力値を返します。"],
  build:['const seats = values.seats.①();\nif (!["1","2","3"].②(seats)) return "人数は1〜3の整数を入力してください。";',[["空白を除く","trim","slice"],["候補に含むか","includes","join"]]],right:["trim","includes"],
  file:"app/signup-lab/rules.js",source:signupExamples.rules,answer:signupExamples.rules.replace('!/^\\d+$/.test(values.seats.trim())','!["1", "2", "3"].includes(values.seats.trim())'),
  task:"/signup-lab/validation のサーバーで、表示名は空白以外、人数は前後の空白を除いた1、2、3だけを受け付けます。表示名が空の場合と、人数が範囲外の場合には、それぞれどの欄を直せばよいかを返してください。",hint:"数字かどうかに加え、許可された一桁かをサーバーで確認します。",
 },{
  chapter:"signup",id:"signup-retain",pcPath:"/signup-lab/retention",title:"入力エラーでも書いた内容を消さず、修正できるようにする",
  slides:[
   ["エラーの理由と入力値を一緒に返す","エラーの文だけでなく送られた値も返すと、やり直す人が全欄を入れ直さずに済みます。この教材ではretainがエラー時に戻す値を選びます。",'return { alias: values.alias, seats: values.seats };','「こよみ」と4を送ると、修正できる二つの欄に「こよみ」と4が残ります。'],
   ["送信前の入力を戻し、間違った欄だけ直せるようにする","フォームは戻ったvaluesをdefaultValueとして表示します。人数だけを2に変えれば、同じ表示名で再送できます。",'<input name="alias" defaultValue={state.values.alias}/>','再送時には「こよみさん、2名で受付済み」が一度出ます。'],
  ],
  quiz:["人数だけがエラーになりました。次にできるようにしたい操作は？",["両方とも必ず再入力","名前を残し人数だけ直す","画面を再起動","エラーのまま成功とする"],1,"両方の入力を保ち、利用者が間違った欄だけを直せるようにします。"],
  build:['return { alias: ①, seats: ② };',[["返す表示名",'""',"values.alias"],["返す人数","values.seats",'"1"']]],right:["values.alias","values.seats"],
  file:"app/signup-lab/retry.js",source:signupExamples.retain,answer:signupExamples.retain.replace('alias: ""','alias: values.alias'),
  task:"/signup-lab/retention で人数4を送った時、表示名・人数のどちらも元の入力を返してください。片方だけ直して再送し、受付が完了するか試します。",hint:"空文字を作らず、サーバーが受け取ったvaluesから名前と人数の両方を返します。",
 },{
  chapter:"signup",id:"signup-action",pcPath:"/signup-lab/action",title:"フォーム送信でサーバーの関数を呼ぶ（Server Action）",
  slides:[
   ["サーバーで実行する関数を用意する","Server Actionはフォームから呼べるサーバー側の関数です。ファイルの最初の'use server'とexport async functionで定義できます。この教材のフォームからは、前回の結果 previous と今回の入力 formData が届きます。",'"use server";\nexport async function reserve(previous, formData) {\n  const values = readValues(formData);\n  // ここで検証し、結果を返す\n}',"この関数は手元のNext.jsサーバー上で実行され、結果がブラウザへ返ります。"],
   ["通った申込だけに受付番号を付ける","読み取った値を validate に渡します。人数が4ならエラーの文が返るので、errorReply で理由と入力を返して処理を終えます。2なら空文字が返るので、accept に進みます。ticket は二重発行を防ぐためにフォームに埋め込んだ識別子です。",'const message = validate(values);\nif (message) return errorReply(previous, values, message);\nreturn accept(previous, values, formData.get("ticket"));',"不正な値に受付番号は付きません。正しい再送に一つの受付番号が付きます。"],
   ["受付結果がフォームに戻るまで", "Form.jsx で React の useActionState に、受付の関数 action と最初の状態 initial を渡します。send が送信を担当し、送信中は pending が true です。処理が終わると返された結果が state に入ります。", "const [state, send, pending] = useActionState(action, initial);\n<form action={send}>\n  <input type=\"hidden\" name=\"ticket\" value={ticket} />\n  {/* 表示名・人数の欄と送信ボタンが続きます */}\n</form>", "入力に誤りがあると state.kind は error。人数を直して再送するときは、この state が次の previous になります。"],
  ],
  quiz:["Server Actionの実行場所はどこですか。",["ブラウザの画面を描く処理の中","入力欄の onChange の中","ブラウザの送信ボタンの中","手元のNext.jsサーバー"],3,"フォームが要求を送り、サーバーで検証・受付してから結果を返します。"],
  build:['if (message) return ①(previous, values, message);\nreturn ②(previous, values, formData.get("ticket"));',[["エラー時に返す","errorReply","accept"],["有効な時に受付","accept","readValues"]]],right:["errorReply","accept"],
  file:"app/signup-lab/action.js",source:signupExamples.action,answer:signupExamples.action.replace('errorReply(previous, values, "受付の処理を書いてください。")','accept(previous, values, formData.get("ticket"))'),
  task:"/signup-lab/action のServer Actionを完成させます。入力に誤りがあれば理由を返し、入力が正しければ accept に前の状態・入力値・ticket を渡してください。",hint:"message があれば errorReply を返します。それ以外の場合は formData から ticket を取り出して accept に渡します。",
 },{
  chapter:"signup",id:"signup-pending",pcPath:"/signup-lab/pending",title:"送信中や受付後の二重送信を防ぐ",
  slides:[
   ["応答を待つ時は二重送信を止める","useActionStateが返すpendingは、サーバーからの応答を待つ間だけtrueです。この教材では受付に少し時間をかけ、送信中の表示と押せるかどうかを実際に見られます。",'const [state, send, pending] = useActionState(action, initial);\nconst accepted = state.kind === "accepted";',"クリック直後はpendingがtrueになり、応答時にfalseへ戻ります。"],
   ["結果によって次の操作を決める","エラーならpendingもacceptedもfalseです。条件を||で結ぶと、どちらか一つでもtrueのときボタンを無効にできます。",'<button disabled={pending || accepted}>\n  {pending ? "送信中" : accepted ? "受付済み" : "申込を送信"}\n</button>',"エラー時は再送可能、待機中と受付済みは送信できません。"],
   ["ボタンを押せる状態を確かめる", "まず人数を4にして送信し、エラー後はボタンを押せるか確かめます。次に人数を2に直して再送し、受付後のボタンと比べます。", "                 pending   accepted   disabled\n最初・エラー後     false     false      false\n応答を待つ間       true      false      true\n受付後             false     true       true", "pending が false に戻っても、受付後は accepted が true なので、もう一度送ることはできません。"],
  ],
  quiz:["待機中にボタンをもう一度押そうとすると？",["さらに二件受付","押せず、一件の結果を待つ","前の入力が消える","受付エラーに変わる"],1,"待機中の連打を止め、エラーなら入力を保ったまま操作を戻します。"],
  build:['<button disabled={① || ②}>申込を送信</button>',[["応答を待つ間","pending","false"],["成功した後","accepted","true"]]],right:["pending","accepted"],
  file:"app/signup-lab/submit.jsx",source:signupExamples.pending,answer:`export default function Submit({ pending, accepted }) {
  return <button type="submit" disabled={pending || accepted}>
    {pending ? "送信中" : accepted ? "受付済み" : "申込を送信"}
  </button>;
}`,
  task:"/signup-lab/pending の送信ボタンを実装します。送信中は「送信中」、受付が済んだら「受付済み」と表示してボタンを無効にします。入力エラーのときは「申込を送信」に戻し、表示名を残して再送できるようにします。連打しても受付が一件だけになることを確かめましょう。",hint:"ボタンの文字だけでなく、実際のdisabledをpendingとacceptedから決めます。",
 }
);

// `onus brief --check` refuses each gap with exit 1 and one fault line that names it: a missing or empty section; a line with no
// source; a cited answer that does not exist; Goal, Done when or Evidence with no line from an answer; breadth (Problem shapes,
// Terms, Neighbour fields, Blind spots) or depth (Expert method, Raw material) with no line from an answer; a vague or not concrete
// Evidence line; no [counter] question; a question with two question marks; a question with no answer; no confirmed words; a
// wrong next; a Terms line with no → (what the term adds to the task).
import { GOOD, fail, withRepo } from "./repo.mjs";
// FULL: the complete brief (each Terms line says what the term adds, after →) of repo.mjs with the sections of breadth (Problem shapes, Neighbour fields, Blind spots) and depth.
const add = (t, from, to) => { if (!t.includes(from)) { console.log(`the test brief has no "${from}"`); process.exit(1); } return t.replace(from, to); };
const FULL = [
  ["- serialization: 把内存里的数据写成文本格式 (A4)", "- serialization: 把内存里的数据写成文本格式 → 验收依据加一条：导出再读回，数据不变 (A4)"],
  ["## Terms", "## Problem shapes\n- 一次性的格式转换，还是长期的数据接口：长期接口 (A7)\n- 给人看的报表，还是给程序读的数据：给程序读 (A1)\n\n## Terms"],
  ["## Expert method", "## Neighbour fields\n- API 设计：版本号和兼容规则可以借用；不同在于没有网络 (A8)\n\n## Blind spots\n- 大报表一次导出时的内存 [inferred]\n\n## Expert method"],
  ["- 现有的 CSV 导出代码 src/export.js [inferred]", "- 现有的 CSV 导出代码 src/export.js (A9)"],
  ["\n## Confirmed", "Q7: 这是一次性的转换，还是以后长期要用的数据接口？\nA7: 长期接口。\nQ8: API 设计里的版本和兼容规则，这里也要吗？\nA8: 要，字段只加不删。\nQ9: 专家会先看现有的 CSV 导出代码，从 src/export.js 开始可以吗？\nA9: 可以。\n\n## Confirmed"],
].reduce((t, [from, to]) => add(t, from, to), GOOD);

const swap = (from, to) => add(FULL, from, to);
const cases = [
  ["a missing section", FULL.replace(/## Neighbour fields\n[^#]*/, ""), /Neighbour fields/],
  ["an empty section", swap("- 大报表一次导出时的内存 [inferred]\n", ""), /Blind spots/],
  ["a line with no source", swap("- CSV 导出的格式不变 (A3)", "- CSV 导出的格式不变"), /CSV 导出的格式不变/],
  ["a cited answer that does not exist", swap("数据不变 (A4)", "数据不变 (A99)"), /A99/],
  ["a Goal with only inferred lines", swap("给别的脚本读 (A1)", "给别的脚本读 [inferred]"), /Goal/],
  ["breadth with only inferred lines", swap("长期接口 (A7)", "长期接口 [inferred]").replace("给程序读 (A1)", "给程序读 [inferred]").replace("数据不变 (A4)", "数据不变 [inferred]").replace("没有网络 (A8)", "没有网络 [inferred]"), /breadth/i],
  ["depth with only inferred lines", swap("src/export.js (A9)", "src/export.js [inferred]"), /depth/i],
  ["a term that adds nothing", swap("写成文本格式 → 验收依据加一条：导出再读回，数据不变 (A4)", "写成文本格式 (A4)"), /Terms/],
  ["a vague Evidence word", swap("- `app export --json | jq .` exits 0 (A2)", "- `app export --json` 正常 (A2)"), /正常/],
  ["an Evidence line that is not concrete", swap("- person: Grant 用自己的脚本读一次输出 (A5)", "- 输出看起来对 (A5)"), /输出看起来对/],
  ["no counter question", swap("Q5 [counter]:", "Q5:"), /counter/i],
  ["two questions in one", swap("Q2: 做完时你会运行什么命令来确认？", "Q2: 做完时你会运行什么命令？用什么数据？"), /Q2/],
  ["a question with no answer", swap("A6: ISO 8601。\n", ""), /Q6/],
  ["no confirmed words", swap("- words: 对，就是这样", "- words:"), /words/],
  ["a wrong next", swap("- next: /onus", "- next: /later"), /next/],
];
withRepo((r) => {
  for (const [what, text, word] of cases) {
    const c = r.check(text);
    if (c.code !== 1 || c.faults.length !== 1 || !word.test(c.faults[0])) fail(`--check with ${what}: exit ${c.code}, expected 1 and one fault that matches ${word}\n${c.out}`);
  }
});
console.log("onus brief --check refuses each gap, breadth and depth included, with one fault line that names it.");

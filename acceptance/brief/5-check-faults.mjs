// `onus brief --check` refuses each gap with exit 1 and one fault line that names it: a missing or empty section; a line with no
// (A<n>) and no [inferred]; a cited answer that does not exist; Goal, Done when or Evidence with no line from an answer; a vague
// Evidence word; an Evidence line with no command, file, URL or person; no [counter] question; a question with two question
// marks; more than 10 questions; a question with no answer; no confirmed words; a next that is not /onus, /split or /auto.
import { GOOD, fail, withRepo } from "./repo.mjs";

const swap = (from, to) => { if (!GOOD.includes(from)) fail(`the test brief has no "${from}"`); return GOOD.replace(from, to); };
const extraQ = Array.from({ length: 5 }, (_, i) => `Q${i + 7}: 还有吗？\nA${i + 7}: 没有。\n`).join("");
const cases = [
  ["a missing section", GOOD.replace(/## Raw material\n[^#]*/, ""), /Raw material/],
  ["an empty section", swap("- 先写 JSON schema，再从 schema 生成测试数据 [inferred]\n", ""), /Expert method/],
  ["a line with no source", swap("- CSV 导出的格式不变 (A3)", "- CSV 导出的格式不变"), /CSV 导出的格式不变/],
  ["a cited answer that does not exist", swap("- serialization: 把内存里的数据写成文本格式 (A4)", "- serialization: 把内存里的数据写成文本格式 (A9)"), /A9/],
  ["a Goal with only inferred lines", swap("给别的脚本读 (A1)", "给别的脚本读 [inferred]"), /Goal/],
  ["a vague Evidence word", swap("- `app export --json | jq .` exits 0 (A2)", "- `app export --json` 正常 (A2)"), /正常/],
  ["a vague Evidence word in English", swap("- `app export --json | jq .` exits 0 (A2)", "- `app export --json` works as expected (A2)"), /as expected/i],
  ["an Evidence line that is not concrete", swap("- person: Grant 用自己的脚本读一次输出 (A5)", "- 输出看起来对 (A5)"), /输出看起来对/],
  ["no counter question", swap("Q5 [counter]:", "Q5:"), /counter/i],
  ["two questions in one", swap("Q2: 做完时你会运行什么命令来确认？", "Q2: 做完时你会运行什么命令？用什么数据？"), /Q2/],
  ["more than 10 questions", swap("\n## Confirmed", `${extraQ}\n## Confirmed`), /10/],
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
console.log("onus brief --check refuses each gap with one fault line that names it.");

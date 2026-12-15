// `onus lock` refuses a sprint whose acceptance/<sprint>/BRIEF.md is not complete (exit 1, it names BRIEF.md, no LOCK.json),
// and locks it when BRIEF.md is complete with breadth and depth.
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

withRepo((r) => {
  r.put("acceptance/s1/REQUEST.md", "say hello\n");
  r.put("acceptance/s1/1-hello.sh", 'grep -q hello app.txt && echo "app.txt says hello"\n');
  r.put("acceptance/s1/BRIEF.md", GOOD);
  const a = r.onus("lock", "s1", "--no-tests");
  if (a.code !== 1 || !/BRIEF\.md/.test(a.out) || r.get("acceptance/s1/LOCK.json")) fail(`lock with a BRIEF.md with no breadth: exit ${a.code}, expected 1, a fault that names BRIEF.md and no lock\n${a.out}`);
  r.put("acceptance/s1/BRIEF.md", FULL);
  const b = r.onus("lock", "s1", "--no-tests");
  if (b.code !== 0 || !r.get("acceptance/s1/LOCK.json")) fail(`lock with a complete BRIEF.md: exit ${b.code}, expected 0\n${b.out}`);
});
console.log("onus lock refuses an incomplete BRIEF.md and locks a complete one with breadth and depth.");

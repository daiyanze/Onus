// `onus brief <name>` on a complete brief starts the next round: Confirmed keeps "- round <n>: <words>", "- words:" is empty again,
// and the Interview gets "--- round <n+1> ---"; there is no cap on the questions of a round; on a brief that is not complete it
// writes nothing and exits 1.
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

const qs = (from, n) => Array.from({ length: n }, (_, i) => `Q${from + i}: 这一条还要改吗？\nA${from + i}: 不用。\n`).join("");
withRepo((r) => {
  r.put(".onus/t.brief.md", FULL);
  const a = r.onus("brief", "t");
  if (a.code !== 0) fail(`onus brief t on a complete brief: exit ${a.code}, expected 0\n${a.out}`);
  const t2 = r.get(".onus/t.brief.md");
  if (!/^- round 1: 对，就是这样$/m.test(t2) || !/^- words:\s*$/m.test(t2) || !/^--- round 2 ---$/m.test(t2)) fail(`round 2 is not started\n${t2}`);
  const again = r.onus("brief", "t");
  if (again.code !== 1 || r.get(".onus/t.brief.md") !== t2) fail(`onus brief t on round 2 that is not complete: exit ${again.code}, expected 1 and no change`);
  const done = t2.replace("--- round 2 ---\n", `--- round 2 ---\n${qs(10, 25)}`).replace(/^- words:\s*$/m, "- words: 这次是最好的");
  const c = r.check(done);
  if (c.code !== 0) fail(`round 2 with 25 questions: exit ${c.code}, expected 0 (no cap)\n${c.out}`);
  r.put(".onus/t.brief.md", done);
  const d = r.onus("brief", "t");
  if (d.code !== 0 || !/^- round 2: 这次是最好的$/m.test(r.get(".onus/t.brief.md")) || !/^--- round 3 ---$/m.test(r.get(".onus/t.brief.md"))) fail(`round 3 is not started: exit ${d.code}`);
});
console.log("onus brief <name> starts the next round on a complete brief, with no cap on the questions.");

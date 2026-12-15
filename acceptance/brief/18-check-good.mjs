// `onus brief --check <file>` accepts a complete brief with breadth and depth (exit 0, one line), also with 30 questions in one
// round (no cap); a brief without the breadth sections is refused; a missing file is exit 1.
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

const many = Array.from({ length: 21 }, (_, i) => `Q${i + 10}: 还有吗？\nA${i + 10}: 有一点。\n`).join("");
withRepo((r) => {
  const c = r.check(FULL);
  if (c.code !== 0 || c.faults.length !== 1) fail(`--check of a complete brief: exit ${c.code}, expected 0 and one line\n${c.out}`);
  const m = r.check(FULL.replace("\n## Confirmed", `${many}\n## Confirmed`));
  if (m.code !== 0) fail(`--check with 30 questions: exit ${m.code}, expected 0 (no cap)\n${m.out}`);
  const old = r.check(GOOD);
  if (old.code !== 1 || !/Problem shapes/.test(old.out)) fail(`--check of a brief with no breadth sections: exit ${old.code}, expected 1 and a fault for Problem shapes\n${old.out}`);
  const x = r.onus("brief", "--check", ".onus/none.brief.md");
  if (x.code !== 1) fail(`--check of a missing file: exit ${x.code}, expected 1`);
});
console.log("onus brief --check accepts a complete brief with breadth and depth, with no cap on questions.");

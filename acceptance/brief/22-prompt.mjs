// `onus brief <name> --prompt` prints the task prompt of a complete brief, breadth and depth included, with no source marks and no
// Interview; a brief with a gap: exit 1.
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
  r.put(".onus/t.brief.md", FULL);
  const p = r.onus("brief", "t", "--prompt");
  if (p.code !== 0) fail(`--prompt of a complete brief: exit ${p.code}, expected 0\n${p.out}`);
  for (const want of ["导出功能要支持 JSON", "Problem shapes", "API 设计", "Blind spots", "大报表一次导出时的内存 (assumed)", "→ 验收依据加一条", "Expert method", "`app export --json | jq .` exits 0"]) if (!p.out.includes(want)) fail(`the prompt does not have "${want}"\n${p.out}`);
  if (/\(A\d+|\[inferred\]|Q1:|A1:/.test(p.out)) fail(`the prompt still has a source mark or the Interview\n${p.out}`);
  r.put(".onus/t.brief.md", FULL.replace("- words: 对，就是这样", "- words:"));
  if (r.onus("brief", "t", "--prompt").code !== 1) fail("--prompt of a brief with a gap: expected exit 1");
});
console.log("onus brief <name> --prompt prints the prompt with breadth and depth, and no source marks.");

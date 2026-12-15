// `onus brief <name> --prompt` prints the task prompt made from a complete brief: the request, each section with its lines, and no
// source marks ((A<n>) and [inferred] become nothing and "(assumed)"); the Interview is not in it. A brief with a gap: exit 1.
import { GOOD, fail, withRepo } from "./repo.mjs";

withRepo((r) => {
  r.put(".onus/t.brief.md", GOOD);
  const p = r.onus("brief", "t", "--prompt");
  if (p.code !== 0) fail(`--prompt of a complete brief: exit ${p.code}, expected 0\n${p.out}`);
  for (const want of ["导出功能要支持 JSON", "`app export --json | jq .` exits 0", "CSV 导出的格式不变", "日期用 ISO 8601", "(assumed)"]) if (!p.out.includes(want)) fail(`the prompt does not have "${want}"\n${p.out}`);
  if (/\(A\d+|\[inferred\]|Q1:|A1:/.test(p.out)) fail(`the prompt still has a source mark or the Interview\n${p.out}`);
  r.put(".onus/t.brief.md", GOOD.replace("- words: 对，就是这样", "- words:"));
  const q = r.onus("brief", "t", "--prompt");
  if (q.code !== 1) fail(`--prompt of a brief with a gap: exit ${q.code}, expected 1`);
});
console.log("onus brief <name> --prompt prints the prompt from a complete brief, with no source marks.");

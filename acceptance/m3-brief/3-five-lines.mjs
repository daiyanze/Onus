// level: surface
// Each part shows 5 lines at most; a part with more has a sixth line `and N more: <path>`: evidence/s1.md for "Look
// at these" and "Try it", evidence/s1/decided.md for "Decided for you", `git diff --stat <plan> <head>` (from the
// result line of the evidence) for "What changed". N in "passed, look at N things first" counts all the lines.
import { FORMS, check, fail, fixture, hasForm, pageOf, repo } from "./lib.mjs";

check(() => {
  const checks = Array.from({ length: 7 }, (_, i) => ({ name: `${i + 1}-c${i + 1}.mjs`, level: "surface", needs: "hello" }));
  const coverage = Array.from({ length: 7 }, (_, i) => `- not covered: sentence number ${i + 1}`);
  const work = { "app.txt": "hello\n" };
  for (let i = 1; i <= 7; i++) work[`f${i}.txt`] = "x\n".repeat(i + 1);
  const f = repo({ checks, coverage, work });
  f.verify("pass");
  f.put("evidence/s1/decided.md", Array.from({ length: 7 }, (_, i) => `- f${i + 1}.txt:1 | choice ${i + 1} | reason ${i + 1}`).join("\n") + "\n");
  const m = /\*\* · .* · head (\S+) · plan (\w+) · /.exec(f.read("evidence/s1.md"));
  if (!m) fixture("no result line in evidence/s1.md");
  const [, head, plan] = m;
  const p = pageOf(f);
  hasForm(p, FORMS.look(7));
  const want = { "What changed": [8, `git diff --stat ${plan} ${head}`], "Look at these": [7, "evidence/s1.md"], "Decided for you": [7, "evidence/s1/decided.md"], "Try it": [7, "evidence/s1.md"] };
  for (const [name, [total, path]] of Object.entries(want)) {
    const b = p.body(name);
    if (!b) fail(`the page has no part "${name}"\n${p.text}`);
    if (b.length !== 6) fail(`"${name}" (${total} lines) shows ${b.length} lines, not 5 and one "and N more" line:\n${b.join("\n")}`);
    if (b.slice(0, 5).some((l) => /\band \d+ more\b/.test(l))) fail(`"${name}" shows "and N more" before its sixth line:\n${b.join("\n")}`);
    if (!b[5].includes(`and ${total - 5} more: ${path}`)) fail(`the sixth line of "${name}" is "${b[5]}"; wanted "and ${total - 5} more: ${path}"`);
  }
  return "A part with more than 5 lines shows 5, then \"and N more\" with the path that holds them all; the result counts all 7 lines.";
});

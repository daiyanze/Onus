// level: surface
// Real surface: `onus verify` on a fixture repository and the evidence it writes. Sprint s1 is locked with
// 1 check at surface, 1 at test and 3 at structure; one more check at test is added with --add. After the work,
// the first part of the evidence (the result line and the lines before the first `## ` heading) must have a
// line that gives 1 surface, 2 test, 3 structure and the words "stated by the author".
import { check, countOf, fail, fixture, firstPart, repo, shCheck } from "./lib.mjs";

check(() => {
  const f = repo();
  const levels = { "1-a.sh": "surface", "2-b.sh": "test", "3-c.sh": "structure", "4-d.sh": "structure", "5-e.sh": "structure" };
  for (const [file, level] of Object.entries(levels)) f.put(`acceptance/s1/${file}`, shCheck(`word${file[0]}`, level));
  const l = f.onus("lock", "s1");
  if (l.code !== 0) fixture(`onus lock s1 with five checks, each with a level, gave exit ${l.code}: ${l.all}`);
  f.commit("plan: s1", "acceptance");
  f.put("acceptance/s1/6-f.sh", shCheck("word6", "test"));
  const a = f.onus("lock", "s1", "--add", "6-f.sh");
  if (a.code !== 0) fixture(`onus lock s1 --add 6-f.sh at level test gave exit ${a.code}: ${a.all}`);
  f.commit("add a check", "acceptance");
  f.put("app.txt", "word1 word2 word3 word4 word5 word6\n");
  f.commit("work");
  const v = f.verify();
  if (v.code !== 0) fixture(`onus verify after the work gave exit ${v.code}, "${v.last}"`);
  const head = firstPart(v.evidence);
  if (!/^\*\*pass\*\* · 6 of 6 checks pass/m.test(head)) fail(`the first part of the evidence has no result line "pass, 6 of 6 checks pass"`);
  const want = { surface: 1, test: 2, structure: 3 };
  const lines = head.split("\n").filter((x) => /stated by the author/i.test(x));
  if (!lines.length) fail(`the first part of the evidence has no line with "stated by the author":\n${head}`);
  const good = lines.find((x) => Object.entries(want).every(([k, n]) => countOf(x, k) === n));
  if (!good) fail(`no line of the first part with "stated by the author" gives 1 surface, 2 test, 3 structure: ${lines.join(" | ")}`);
  return `the evidence gives the levels next to the result line, the added check counted: ${good.trim()}`;
});

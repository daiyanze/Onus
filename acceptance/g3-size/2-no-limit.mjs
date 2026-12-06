// Real surface: `onus verify` on a fixture repository with a large change after the plan commit: src/a.txt with
// 2400 lines, 59 more new files of 1 line, README.md (10 lines) deleted. The check of the sprint passes. Verify must
// give exit 0, "pass" on stdout and in the result line of the evidence, and the evidence must give the size:
// 2459 lines added, 10 removed, 61 files changed. The size line changes no result: there is no limit.
import { check, fail, numbered, repo, sizeLike, sizeLines } from "./lib.mjs";

check(() => {
  const f = repo();
  f.put("src/a.txt", numbered(2400, "a line"));
  for (let i = 1; i <= 59; i++) f.put(`src/many/f${i}.txt`, `file ${i}\n`);
  f.git("rm", "-q", "README.md");
  f.commit("a large work commit");
  const v = f.verify();
  if (v.code !== 0) fail(`onus verify on a large change gave exit ${v.code}, wanted 0 (pass)\n${v.all}`);
  if (!/\bverify: pass\b/.test(v.out)) fail(`onus verify did not print "verify: pass"\n${v.all}`);
  const e = f.evidence();
  if (!/^\*\*pass\*\* · 1 of 1 checks pass/m.test(e)) fail(`the result line of the evidence is not "pass, 1 of 1 checks pass"`);
  const got = sizeLines(e, { added: 2459, removed: 10, files: 61 });
  if (got.length !== 1) fail(`the evidence has ${got.length} lines that give 2459 lines added, 10 removed, 61 files changed; wanted 1. Lines with a file count: ${JSON.stringify(sizeLike(e))}`);
  return `a change of 2459 lines added, 10 removed, 61 files gives pass and exit 0, with the size line: ${got[0].trim()}`;
});

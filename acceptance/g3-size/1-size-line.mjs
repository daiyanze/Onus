// Real surface: `onus verify` on a fixture repository, and the evidence file it writes. After the plan commit:
// work A (src/a.txt, 9 lines, new; README.md, 5 of its 10 lines removed) with a file in acceptance/notes/ (40 lines);
// verify; the evidence committed; work B (src/b.txt, 8 lines, new); verify again. The evidence must have one line
// that gives 17 lines added, 5 removed and 3 files changed: the work only, with the acceptance/ file and the
// committed evidence/ file not counted. The evidence of the first verify must give 9 added, 5 removed, 2 files.
import { check, fail, numbered, repo, sizeLike, sizeLines } from "./lib.mjs";

check(() => {
  const f = repo();
  f.put("src/a.txt", numbered(9, "a line"));
  f.put("README.md", numbered(5, "readme line"));
  f.put("acceptance/notes/n.md", numbered(40, "note line"));
  f.commit("work A");
  const v1 = f.verify();
  if (v1.code !== 0) fail(`onus verify after work A gave exit ${v1.code}, wanted 0 (pass)\n${v1.all}`);
  const e1 = f.evidence();
  const want1 = { added: 9, removed: 5, files: 2 };
  if (sizeLines(e1, want1).length !== 1) fail(`after work A, the evidence has ${sizeLines(e1, want1).length} lines that give 9 lines added, 5 removed, 2 files changed; wanted 1. Lines with a file count: ${JSON.stringify(sizeLike(e1))}`);
  f.commit("evidence of work A");
  f.put("src/b.txt", numbered(8, "b line"));
  f.commit("work B");
  const v2 = f.verify();
  if (v2.code !== 0) fail(`onus verify after work B gave exit ${v2.code}, wanted 0 (pass)\n${v2.all}`);
  const e2 = f.evidence();
  const want2 = { added: 17, removed: 5, files: 3 };
  const got = sizeLines(e2, want2);
  if (got.length !== 1) fail(`after work B, the evidence has ${got.length} lines that give 17 lines added, 5 removed, 3 files changed (acceptance/ and evidence/ not counted); wanted 1. Lines with a file count: ${JSON.stringify(sizeLike(e2))}`);
  return `onus verify writes one size line in the evidence, plan commit to head, acceptance/ and evidence/ not counted: ${got[0].trim()}`;
});

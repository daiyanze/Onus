// Real surface: the probe changes no result and no file of the repository. Before and after `onus probe s1`: the same
// HEAD, refs, status, worktrees, onus log (the results) and each file of the work tree; the evidence file is the
// same; `onus verify s1` still passes. The probe gave its report.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { HELLO, check, fail, repo, snapshot, wantReport } from "./lib.mjs";

check(() => {
  const f = repo();
  f.plan("s1", { "1-hello.sh": HELLO });
  f.work("s1", { "a.txt": "hello\n", "b.txt": "b, new\n", "extra.txt": "more\n" });
  const evidence = readFileSync(join(f.root, "evidence", "s1.md"), "utf8");
  const before = snapshot(f);
  const r = f.probe({}, "s1");
  wantReport(r, ["b.txt", "extra.txt"], ["a.txt"], "onus probe s1");
  if (snapshot(f) !== before) fail(`the probe changed the repository: status now ${JSON.stringify(f.git("status", "--porcelain", "-uall"))}, worktrees ${JSON.stringify(f.git("worktree", "list"))}`);
  if (readFileSync(join(f.root, "evidence", "s1.md"), "utf8") !== evidence) fail("the probe changed evidence/s1.md");
  const v = f.run({}, "verify", "s1", "--base", "main");
  if (v.code !== 0) fail(`after the probe, onus verify s1 gave exit ${v.code}: ${v.short}`);
  return "the probe left HEAD, refs, status, worktrees, the onus log and each file of the repository as they were; verify still passes";
});

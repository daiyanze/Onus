// level: surface
// `onus ci --base main`: one sprint with a work commit before its plan commit is
// tamper (the base goes to verify). A branch cut from an earlier sprint's branch,
// with that sprint merged into main as one squashed commit and main merged
// back, passes with no line "work before the plan commit": the earlier
// sprint's files have the same content at the base.
import { check, earlyWork, repo, says, wantCleanPass, wantEarlyTamper } from "./lib.mjs";

check(() => {
  wantEarlyTamper(earlyWork().ci(), "onus ci on one sprint with a work commit (b.txt) before its plan commit");
  const f = repo();
  f.git("checkout", "-q", "-b", "sprint0", "main");
  f.plan("s0", says("b.txt", "zero"));
  f.put("b.txt", "zero\n");
  f.commit("work s0");
  f.prove("s0");
  f.git("checkout", "-q", "-B", "work", "sprint0");
  f.plan("s1", says("a.txt", "hello"));
  f.put("a.txt", "hello\n");
  f.commit("work s1");
  f.prove("s1");
  f.git("checkout", "-q", "main");
  f.git("merge", "-q", "--squash", "sprint0");
  f.commit("s0 (squashed)");
  f.git("checkout", "-q", "work");
  f.git("merge", "-q", "--no-edit", "main");
  const r = f.ci();
  wantCleanPass(r, "onus ci on s1, with the earlier sprint s0 in main as one squashed commit");
  return `onus ci: work before the plan commit is tamper; s1 on a branch cut from s0, with s0 squashed into main, gives "${r.last}" and no "work before the plan commit" line`;
});

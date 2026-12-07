// level: surface
// `onus ci --base main`: one sprint with a work commit before its plan commit is
// tamper (the base goes to verify); the same pull request with a second sprint
// added passes, with no line "work before the plan commit".
import { check, earlyWork, says, wantCleanPass, wantEarlyTamper } from "./lib.mjs";

check(() => {
  const f = earlyWork();
  wantEarlyTamper(f.ci(), "onus ci on s1 alone, with a work commit (b.txt) before its plan commit");
  f.plan("s2", says("c.txt", "bye"));
  f.put("c.txt", "bye\n");
  f.commit("work s2");
  f.prove("s2");
  const r = f.ci();
  wantCleanPass(r, "onus ci on the same pull request with a second sprint, s2");
  return `onus ci: s1 alone with work before its plan commit is tamper; with s2 added (two sprints) it gives "${r.last}" and no "work before the plan commit" line`;
});

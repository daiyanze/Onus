// level: surface
// `onus ci --base main`: a work commit before the plan commit (a plan commit
// that holds a workflow file) is tamper while the base is the first commit;
// when the base already holds the plan commit, the gate passes with no line
// "work before the plan commit".
import { WORKFLOW, check, fixture, repo, says, wantCleanPass, wantEarlyTamper } from "./lib.mjs";

check(() => {
  const f = repo();
  f.put("b.txt", "early\n");
  f.commit("early work");
  f.put(".onus/workflows/triage-desk.md", WORKFLOW);
  f.plan("s1", says("a.txt", "hello"), { flags: ["--workflow", "triage-desk"], extra: [".onus"] });
  const plan = f.git("rev-parse", "HEAD");
  if (!f.git("show", "--name-only", "--format=", plan).split("\n").includes(".onus/workflows/triage-desk.md")) fixture("the plan commit holds no workflow file");
  f.put("a.txt", "hello\n");
  f.commit("work");
  f.prove("s1");
  wantEarlyTamper(f.ci(), "onus ci with the base before the work commit (b.txt) and the plan commit");
  f.git("branch", "-f", "main", plan);
  const r = f.ci();
  wantCleanPass(r, "onus ci with the plan commit (and its workflow file) in the base");
  return `onus ci: work before the plan commit is tamper while the base is older; with the plan commit (holding .onus/workflows/triage-desk.md) in the base it gives "${r.last}" and no "work before the plan commit" line`;
});

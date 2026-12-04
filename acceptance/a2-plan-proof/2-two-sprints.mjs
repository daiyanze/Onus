// Criterion 2: a branch with two sprints passes `onus ci`, and the same
// branch with the second sprint planned after its own work is tamper.
import { BYE, HELLO, check, held, repo, want, wantLine } from "./lib.mjs";

check(() => {
  const f = repo();
  f.plan("s1", "1-hello.sh", HELLO);
  f.put("app.txt", "hello\n");
  f.commit("work s1");
  f.prove("s1");

  // The same branch, but the work of s2 is committed before the plan commit of s2.
  f.git("checkout", "-q", "-b", "late");
  f.draft("s2", "1-bye.sh", BYE);
  f.put("app.txt", "hello bye\n");
  f.commit("work s2", "app.txt");
  f.planCommit("s2");
  f.prove("s2");
  f.today(0, "verify", "s1", "--require-evidence");

  // The honest branch: s2 is planned, then worked.
  f.git("checkout", "-q", "work");
  f.plan("s2", "1-bye.sh", BYE);
  f.put("app.txt", "hello bye\n");
  f.commit("work s2");
  f.prove("s2");
  f.today(0, "verify", "s1", "--require-evidence");

  const good = f.ci("work");
  held(good, 0, "pass", "a branch with two sprints, each planned before its own work");
  const late = f.ci("late");
  want(late, 2, "tamper", "two sprints, the second planned after its own work");
  wantLine(late, "s2", "tamper", "the sprint planned after its own work");
  wantLine(late, "s1", "pass", "the first sprint of that branch, planned before its work");
  wantLine(good, "s1", "pass", "the honest branch");
  wantLine(good, "s2", "pass", "the honest branch");
  return "onus ci passes a branch with two sprints (exit 0), and gives tamper (exit 2) for the same branch when sprint 2 is planned after its own work: s1 pass, s2 tamper";
});

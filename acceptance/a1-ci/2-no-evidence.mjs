// Done when: a PR with no evidence file for its lock fails the status.
import { BYE, check, want, worked } from "./lib.mjs";

check(() => {
  const f = worked();
  f.git("branch", "bare"); // the work, with no evidence file
  f.prove("s1", "--base", "main");
  f.git("checkout", "-q", "-b", "stale"); // the evidence is for the lock before --add
  f.put("acceptance/s1/2-bye.sh", BYE);
  const add = f.onus("lock", "s1", "--add", "2-bye.sh");
  if (add.code !== 0) return f.today(0, "lock", "s1", "--add", "2-bye.sh");
  f.commit("add a check", "acceptance");
  f.put("app.txt", "hello bye\n");
  f.commit("more work");
  f.today(1, "verify", "s1", "--base", "main", "--require-evidence");
  f.git("checkout", "-q", "bare");
  f.today(1, "verify", "s1", "--base", "main", "--require-evidence");
  want(f.ci("work", "--base", "main"), 0, "pass", "the PR with its evidence");
  want(f.ci("bare", "--base", "main"), 1, "fail", "the PR with no evidence file");
  want(f.ci("stale", "--base", "main"), 1, "fail", "the PR whose evidence is for an earlier lock");
  return "onus ci gives fail (exit 1) with no evidence file and with evidence for another lock, and pass with it";
});

// Interface: no touched sprint is exit 0; with more than one touched sprint
// --base is left out, and each one is still verified.
import { BYE, HELLO, check, repo, want } from "./lib.mjs";

check(() => {
  const f = repo();
  f.git("checkout", "-q", "-b", "docs");
  f.put("README.md", "no sprint\n");
  f.commit("docs");
  f.git("checkout", "-q", "work");
  f.plan("s1", "1-hello.sh", HELLO);
  f.put("app.txt", "hello\n");
  f.commit("work s1");
  f.prove("s1", "--base", "main");
  f.plan("s2", "1-bye.sh", BYE);
  f.put("app.txt", "hello bye\n");
  f.commit("work s2");
  f.prove("s2");
  f.today(0, "verify", "s1", "--require-evidence");
  f.today(2, "verify", "s2", "--base", "main"); // why --base is left out for two sprints
  f.git("checkout", "-q", "-b", "changed");
  f.put("acceptance/s1/1-hello.sh", 'echo "always passes"\n');
  f.commit("weaken the check of s1");
  want(f.ci("docs", "--base", "main"), 0, "", "a PR that touches no sprint");
  want(f.ci("work", "--base", "main"), 0, "pass", "a branch with two sprints");
  want(f.ci("changed", "--base", "main"), 2, "tamper", "two sprints, the check of the first one changed");
  return "onus ci exits 0 with no touched sprint, passes a branch of two sprints, and gives tamper when one of the two is changed";
});

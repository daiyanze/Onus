// Done when: on a fixture PR, a changed check fails the status.
import { check, honest, want } from "./lib.mjs";

check(() => {
  const f = honest();
  f.git("checkout", "-q", "-b", "changed");
  f.put("acceptance/s1/1-hello.sh", 'echo "always passes"\n');
  f.commit("weaken the check");
  f.today(2, "verify", "s1", "--base", "main", "--require-evidence");
  want(f.ci("work", "--base", "main"), 0, "pass", "the honest PR");
  want(f.ci("changed", "--base", "main"), 2, "tamper", "the PR with a changed check");
  return "onus ci passes an honest fixture PR and gives tamper (exit 2) when a locked check was changed";
});

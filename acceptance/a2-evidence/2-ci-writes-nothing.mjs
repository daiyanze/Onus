// Done when: after the evidence commit, an `onus ci` leaves `git status` clean.
// What: `onus ci` writes nothing in the repository, when it passes and when it fails.
import { changes, check, fail, proven } from "./lib.mjs";

check(() => {
  const f = proven();
  const run = (what, code) => {
    const before = f.files();
    const r = f.onus(["ci", "--base", "main"]);
    if (r.code !== code) fail(`onus ci --base main (${what}) gave exit ${r.code}, not ${code}: ${r.last} ${r.err}`);
    if (f.status() !== "") fail(`onus ci (${what}) left git status not clean: ${f.status().split("\n").join(" | ")}`);
    const diff = changes(before, f.files());
    if (diff.length) fail(`onus ci (${what}) changed files of the work tree: ${diff.join(" ")}`);
  };
  run("the pull request passes", 0);
  f.put("app.txt", "nothing\n");
  f.commitAll("work that breaks the check");
  run("the pull request fails", 1);
  return "`onus ci` on a passing and on a failing pull request gives its result, leaves git status clean and changes no file of the work tree";
});

// Done when: on a fixture, `onus ci --require-sprint` fails a PR that changes
// code and touches no sprint, and passes a PR that changes only documentation.
import { check, broken, fail, gave, got, repo } from "./lib.mjs";

check(() => {
  const f = repo({ "README.md": "readme\n", "docs/guide.txt": "guide\n" });
  f.honest("s1", "main"); // branch `work`: code and its sprint
  f.git("checkout", "-q", "-b", "code", "main");
  f.put("app.txt", "changed with no sprint\n");
  f.commit("code, no sprint");
  f.git("checkout", "-q", "-b", "mixed", "main");
  f.put("app.txt", "changed with no sprint\n");
  f.put("README.md", "readme, changed\n");
  f.commit("code and documentation, no sprint");
  f.git("checkout", "-q", "-b", "docs", "main");
  f.put("README.md", "readme, changed\n");
  f.put("notes/new.md", "a new note\n");
  f.put("docs/guide.txt", "guide, changed\n");
  f.commit("documentation only");

  // Today's behaviour, which must stay: without the option, no sprint is a pass.
  for (const branch of ["code", "docs", "work"]) {
    const r = f.ci(branch, "--base", "main");
    if (!gave(r, 0, "pass")) broken(`onus ci --base main at ${branch}: wanted exit 0 and "ci: pass", got ${got(r)}`);
  }

  // New: the option.
  for (const [branch, what] of [["code", "a PR that changes code and touches no sprint"], ["mixed", "a PR that changes code and documentation and touches no sprint"]]) {
    const r = f.ci(branch, "--base", "main", "--require-sprint");
    if (!gave(r, 1, "fail")) fail(`${what}, with --require-sprint: wanted exit 1 and a last line "ci: fail", got ${got(r)}`);
  }
  let r = f.ci("docs", "--base", "main", "--require-sprint");
  if (!gave(r, 0, "pass")) fail(`a PR that changes only *.md files and a file under docs/, with --require-sprint: wanted exit 0 and "ci: pass", got ${got(r)}`);
  r = f.ci("work", "--base", "main", "--require-sprint");
  if (!gave(r, 0, "pass")) fail(`a PR with code and its proved sprint, with --require-sprint: wanted exit 0 and "ci: pass", got ${got(r)}`);

  return "onus ci --require-sprint fails a PR with code and no sprint (exit 1), and passes a PR of documentation only and a PR with its sprint (exit 0)";
});

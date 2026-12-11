// level: surface
// Criterion 1: a locked sprint in a repository with test files whose paths git quotes (the Django file
// tests/staticfiles_tests/apps/test/static/test/⊗.txt, a name with a space, one with a double quote, a non-ASCII
// folder) verifies `pass` when nothing changed. The fixture sets core.quotePath=true (git's default) in the repository
// itself, so a global config of the machine cannot hide the bug.
import { check, fail, repo } from "./lib.mjs";

check(() => {
  const f = repo();
  const v = f.verify();
  const tampers = v.all.split("\n").filter((l) => l.startsWith("tamper: "));
  if (v.code !== 0 || tampers.length) fail(`nothing changed after the plan commit, and onus verify s1 gave exit ${v.code}: ${tampers.length ? tampers.join(" | ") : v.short}`);
  if (!/verify: pass/.test(v.all)) fail(`onus verify s1 gave exit 0 but no "verify: pass": ${v.short}`);
  return "In a repository with test files named ⊗.txt, with a space, with a double quote and in a non-ASCII folder, onus verify passes when nothing changed after the plan commit.";
});

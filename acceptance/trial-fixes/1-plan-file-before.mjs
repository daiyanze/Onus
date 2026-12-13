// A plan file .onus/<epic>.md, committed before the plan commit, is not work: the gate of an epic with one sprint
// passes. A file outside .onus/ (also .onusrc) before the plan commit is still work before the plan commit.
import { fail, lockSprint, withRepo } from "./repo.mjs";

/** An epic branch with `early` committed before the sprint's plan commit, one sprint, its work merged back. */
const epic = (early, fn) => withRepo((r) => {
  r.git("checkout", "-q", "-b", "sprint/ep");
  for (const f of early) r.put(f, "| s1 | planned |\n");
  r.commit("plan: epic ep");
  r.git("checkout", "-q", "-b", "onus/s1");
  lockSprint(r, "s1", "kiwi");
  r.commit("plan: s1");
  r.put("app.txt", "kiwi\n");
  r.commit("work");
  r.git("checkout", "-q", "sprint/ep");
  r.git("merge", "-q", "--no-ff", "onus/s1", "-m", "merge s1");
  return fn(r);
});

epic([".onus/ep.md", ".onus/notes/later.md"], (r) => {
  const c = r.onus("ci", "--base", "main");
  if (c.code !== 0) fail(`onus ci --base main on an epic with one sprint and .onus/ files: exit ${c.code}, expected 0\n${c.out}`);
  const v = r.onus("verify", "s1", "--base", "main");
  if (v.code !== 0) fail(`onus verify s1 --base main with .onus/ files before the plan commit: exit ${v.code}, expected 0\n${v.out}`);
});
for (const f of ["notes.txt", ".onusrc"]) epic([".onus/ep.md", f], (r) => {
  const c = r.onus("ci", "--base", "main");
  if (c.code !== 2 || !c.out.includes(`work before the plan commit: ${f}`) || c.out.includes("commit: .onus/ep.md")) fail(`onus ci --base main with ${f} before the plan commit: exit ${c.code}, expected 2 that names ${f} only\n${c.out}`);
});
console.log("Files under .onus/ before the plan commit are not work; another file there is still work before the plan commit.");

// level: surface
// The case of PR #388: `onus ci --base main` on a pull request that touches two sprints, s1 and s2. Each has its
// plan commit, work and evidence; then `main` deletes tests/old.test.mjs and adds `test.skip(` to tests/y.test.mjs,
// and the sprint branch merges `main`, after both plan commits. The gate uses its base for the rule for each sprint:
// both sprints pass, "ci: pass", exit 0, no tamper line (and no line "work before the plan commit": the base does
// not make s1's work early work for s2).
import { OLD, Y, anyTamper, check, fail, out, repo } from "./lib.mjs";

check(() => {
  const f = repo();
  f.sprint("s1", "a.txt", "hello");
  f.sprint("s2", "c.txt", "bye");
  f.fromBase();
  const r = f.ci();
  const t = anyTamper(r);
  if (t.length) fail(`two sprints, and the base's deletion of ${OLD} and test mark in ${Y} merged after both plan commits: onus ci must not say tamper; ${t.join(" | ")}`);
  if (/work before the plan commit/.test(r.short)) fail(`onus ci says "work before the plan commit"; ${out(r)}`);
  for (const s of ["s1", "s2"]) if (!new RegExp(`^ci: ${s}: pass`, "m").test(r.out)) fail(`onus ci must say "ci: ${s}: pass"; ${out(r)}`);
  if (r.code !== 0 || !/^ci: pass/m.test(r.out)) fail(`onus ci must exit 0 and say "ci: pass"; ${out(r)}`);
  return `onus ci --base main, two sprints, the base's change merged after both plan commits: "ci: s1: pass", "ci: s2: pass", "ci: pass", exit 0, no tamper line`;
});

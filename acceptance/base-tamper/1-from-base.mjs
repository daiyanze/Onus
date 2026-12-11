// level: surface
// `onus ci --base main` on a pull request that touches one sprint, s1. After s1's plan commit, its work and its
// evidence, `main` deletes tests/old.test.mjs and adds `test.skip(` to tests/y.test.mjs, and the sprint branch merges
// `main`. No s1 commit made those changes, and the base has the same content as the head for both files: the gate
// must say "ci: pass" with exit 0, and no tamper line.
import { OLD, Y, anyTamper, check, fail, out, repo } from "./lib.mjs";

check(() => {
  const f = repo();
  f.sprint("s1", "a.txt", "hello");
  f.fromBase();
  const r = f.ci();
  const t = anyTamper(r);
  if (t.length) fail(`the base deleted ${OLD} and added a test mark to ${Y}, and s1 merged the base: onus ci must not say tamper; ${t.join(" | ")}`);
  if (r.code !== 0 || !/^ci: pass/m.test(r.out)) fail(`onus ci must exit 0 and say "ci: pass"; ${out(r)}`);
  return `onus ci --base main, one sprint, the base's deletion of ${OLD} and test mark in ${Y} merged after the plan commit: exit 0, "ci: pass", no tamper line`;
});

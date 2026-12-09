// level: surface
// A change that the sprint's own work made stays tamper. After s1's evidence, a later s1 commit deletes
// tests/x.test.mjs and adds `test.skip(` to tests/z.test.mjs; the base still has tests/x.test.mjs and has no test
// mark in tests/z.test.mjs. Then `main` deletes tests/old.test.mjs and adds `test.skip(` to tests/y.test.mjs, and
// s1 merges `main`. `onus ci --base main`: s1 is tamper, with "test file deleted" for x.test.mjs and "test mark
// added" for z.test.mjs, and no tamper line for old.test.mjs or y.test.mjs, which came from the base.
import { OLD, X, Y, Z, check, fail, out, repo, tamperLines } from "./lib.mjs";

check(() => {
  const f = repo();
  f.sprint("s1", "a.txt", "hello");
  f.ownChange();
  f.fromBase();
  const r = f.ci();
  if (r.code === 0 || !/^ci: s1: tamper/m.test(r.out)) fail(`s1 deleted ${X} and added a test mark to ${Z}: onus ci must say "ci: s1: tamper"; ${out(r)}`);
  const x = tamperLines(r, X).filter((l) => /test file deleted/.test(l));
  const z = tamperLines(r, Z).filter((l) => /test mark added/.test(l));
  if (!x.length) fail(`no line "tamper: test file deleted: ${X}" (the base still has it); ${out(r)}`);
  if (!z.length) fail(`no line "tamper: test mark added: ${Z}" (the base has no such mark); ${out(r)}`);
  const base = [...tamperLines(r, OLD), ...tamperLines(r, Y)];
  if (base.length) fail(`${OLD} and ${Y} came from the base, but onus ci names them as tamper: ${base.join(" | ")}`);
  return `onus ci --base main: s1 tamper, "${x[0].trim()}", "${z[0].trim()}"; no tamper line for ${OLD} or ${Y} (from the base)`;
});

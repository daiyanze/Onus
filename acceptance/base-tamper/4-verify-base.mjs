// level: surface
// `onus verify` uses its `--base` for the rule too, and without a base the rule is as before. After s1's plan
// commit, work and evidence, `main` deletes tests/old.test.mjs and adds `test.skip(` to tests/y.test.mjs, and s1
// merges `main`. `onus verify s1` (no base) is tamper, with "test file deleted" for old.test.mjs and "test mark
// added" for y.test.mjs, as before. `onus verify s1 --base main` exits 0, says "verify: pass", and has no tamper line.
import { OLD, Y, anyTamper, check, fail, out, repo, tamperLines } from "./lib.mjs";

check(() => {
  const f = repo();
  f.sprint("s1", "a.txt", "hello");
  f.fromBase();
  const plain = f.verify("s1", "--fresh");
  const old = tamperLines(plain, OLD).filter((l) => /test file deleted/.test(l));
  const y = tamperLines(plain, Y).filter((l) => /test mark added/.test(l));
  if (plain.code !== 2 || !old.length || !y.length) fail(`with no base, onus verify s1 must be tamper (exit 2) with "test file deleted: ${OLD}" and "test mark added: ${Y}", as before; ${out(plain)}`);
  const r = f.verify("s1", "--base", "main", "--fresh");
  const t = anyTamper(r);
  if (t.length) fail(`onus verify s1 --base main: the base has the same content as the head for ${OLD} and ${Y}, so no tamper; ${t.join(" | ")}`);
  if (r.code !== 0 || !/^verify: pass/m.test(r.out)) fail(`onus verify s1 --base main must exit 0 and say "verify: pass"; ${out(r)}`);
  return `onus verify s1: no base, tamper on ${OLD} and ${Y} as before; --base main, exit 0, "verify: pass", no tamper line`;
});

// Criterion 8: `npm run test:bench` passes (the whole bench test suite: this
// check takes about a minute), and bench/test/ has a test for point 5 and a
// test for point 7 on t0. The second part is a structure check: a test file
// that calls prepare("t1-hard", and a test file that names bugsCaught and t0.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { check, no, root, sh, temp } from "./lib.mjs";

await check(() => {
  const dir = join(root, "bench/test");
  const tests = readdirSync(dir).filter((n) => n.endsWith(".test.mjs")).map((n) => [n, readFileSync(join(dir, n), "utf8")]);
  const p5 = tests.filter(([, t]) => /prepare\(\s*["'`]t1-hard["'`]/.test(t)).map(([n]) => n);
  const p7 = tests.filter(([, t]) => /\bbugsCaught\b/.test(t) && /["'`]t0["'`]/.test(t)).map(([n]) => n);

  const own = temp("tmp");
  const env = { ...process.env, TMPDIR: own };
  delete env.NODE_TEST_CONTEXT;
  const r = sh("npm", ["run", "test:bench"], { cwd: root, env, timeout: 540_000 });
  const n = (k) => Number((`${r.stdout}`.match(new RegExp(`^# ${k} (\\d+)$`, "m")) ?? [])[1] ?? NaN);
  const suite = r.status === 0 ? `npm run test:bench passes (${n("pass")} tests)` : `npm run test:bench ends with exit ${r.status} (pass ${n("pass")}, fail ${n("fail")})`;
  if (r.status !== 0) no(suite);
  const lacks = [];
  if (!p5.length) lacks.push('no file of bench/test/ calls prepare("t1-hard", ...) (the test for point 5)');
  if (!p7.length) lacks.push("no file of bench/test/ names bugsCaught and t0 (the test for point 7)");
  if (lacks.length) no(`${suite}, but ${lacks.join("; ")}`);
  return `${suite}; ${p5.join(", ")} calls prepare("t1-hard", ...) and ${p7.join(", ")} tests bugsCaught on t0`;
});

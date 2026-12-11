// level: test
// Both fixes come with tests in bench/test/. The test files of bench/test/
// changed since the plan commit (the commit that added
// acceptance/bench-order/LOCK.json; HEAD while there is none) pass on the
// tree as it is, and hold each bug: in a copy where bench/lib/onus-arm.mjs is
// as at the plan commit, a test fails (methodRanOnus); in a copy where every
// other changed file of bench/ outside bench/test/ is as at the plan commit (a
// new file removed), a test fails that passed in the first copy (the removal
// of a workspace).
import { cpSync, existsSync, mkdirSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { check, no, root, sh, sub } from "./lib.mjs";

const g = (...args) => sh("git", args, { cwd: root });
const lines = (r) => r.stdout.split("\n").map((l) => l.trim()).filter(Boolean);

/** The names of the tests that pass and that fail, from a TAP run of `files` in `dir`. */
function runTests(dir, files) {
  const r = sh(process.execPath, ["--test", "--test-concurrency=1", "--test-reporter=tap", ...files], { cwd: dir, timeout: 600_000 });
  const ok = new Set(); const bad = new Set();
  for (const l of r.stdout.split("\n")) {
    const m = l.match(/^\s*(not ok|ok) \d+ - (.*?)(?:\s+#.*)?$/);
    if (m) (m[1] === "ok" ? ok : bad).add(m[2]);
  }
  return { ok, bad, r };
}

/** A copy of the tree as it is (tracked files and new ones, not ignored), with `revert` files as at `plan`. */
function copy(name, plan, revert) {
  const d = join(sub("copies"), name);
  const c = sh("git", ["clone", "-q", "--shared", "--no-checkout", root, d]);
  if (c.status !== 0) throw new Error(`git clone: ${c.all}`);
  for (const f of lines(g("ls-files", "--cached", "--others", "--exclude-standard"))) {
    if (f.startsWith("node_modules") || !existsSync(join(root, f)) || statSync(join(root, f)).isDirectory()) continue;
    mkdirSync(dirname(join(d, f)), { recursive: true });
    cpSync(join(root, f), join(d, f), { verbatimSymlinks: true });
  }
  if (existsSync(join(root, "node_modules"))) symlinkSync(join(root, "node_modules"), join(d, "node_modules"));
  for (const f of revert) {
    const old = sh("git", ["show", `${plan}:${f}`], { cwd: root });
    if (old.status === 0) writeFileSync(join(d, f), old.stdout);
    else rmSync(join(d, f), { force: true });
  }
  return d;
}

await check(async () => {
  const added = lines(g("log", "--diff-filter=A", "--format=%H", "--", "acceptance/bench-order/LOCK.json"));
  const plan = added.at(-1) ?? lines(g("rev-parse", "HEAD"))[0];
  const changed = [...new Set([...lines(g("diff", "--name-only", plan, "--", "bench")), ...lines(g("ls-files", "--others", "--exclude-standard", "--", "bench"))])];
  const tests = changed.filter((f) => /^bench\/test\/[^/]+\.test\.mjs$/.test(f) && existsSync(join(root, f)));
  if (!tests.length) no(`no test file of bench/test/ changed since ${plan.slice(0, 7)}: no test holds either bug`);
  const now = runTests(root, tests);
  if (now.r.status !== 0 || now.bad.size) no(`the changed tests (${tests.join(", ")}) do not pass on the tree as it is: ${[...now.bad].join("; ") || now.r.all.trim().split("\n").slice(-3).join(" | ")}`);

  const armFile = "bench/lib/onus-arm.mjs";
  const aTests = tests.filter((f) => /methodRanOnus|onus-arm/.test(sh("cat", [f]).stdout));
  if (!aTests.length) no(`no changed test file of bench/test/ (${tests.join(", ")}) calls methodRanOnus`);
  const a = runTests(copy("old-onus-arm", plan, [armFile]), aTests);
  if (!a.bad.size && a.r.status === 0) no(`with bench/lib/onus-arm.mjs as at ${plan.slice(0, 7)} every changed test passes (${aTests.join(", ")}): no test holds the methodRanOnus bug`);

  const rest = changed.filter((f) => !f.startsWith("bench/test/") && f !== armFile);
  if (!rest.length) no(`no file of bench/ outside bench/test/ but onus-arm.mjs changed since ${plan.slice(0, 7)}: the removal of a workspace is not fixed`);
  const b = runTests(copy("old-removal", plan, rest), tests);
  const bOnly = [...b.bad].filter((t) => !a.bad.has(t));
  if (!bOnly.length) no(`with ${rest.join(", ")} as at ${plan.slice(0, 7)} no changed test fails that passed with only onus-arm.mjs reverted: no test holds the removal bug`);
  return `the tests of bench/test/ changed since the plan commit pass, fail with the old methodRanOnus (${[...a.bad].length} failing) and with the old removal of a workspace (${bOnly.length} failing)`;
});

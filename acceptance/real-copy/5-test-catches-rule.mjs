// level: test
// The new rule has a test in scripts/. Proved by behaviour, not by a name: the test files of
// scripts/ that the work adds or changes pass on a copy of the working tree, and at least one
// of them fails when the core files of scripts/ that the work changed are put back as they were
// at the base. Both runs have TMPDIR set to a symbolic link, so the rule shows on Linux too.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { ROOT, changedFiles, check, env, fail, fileAt, fixture, git, linkedTmp, range, tmp } from "./lib.mjs";

check(() => {
  const r = range();
  const changed = changedFiles(r);
  const tests = changed.filter((f) => /^scripts\/[^/]+\.test\.mjs$/.test(f) && fileAt(r.end, f) !== null);
  const core = changed.filter((f) => /^scripts\/[^/]+\.mjs$/.test(f) && !f.endsWith(".test.mjs"));
  if (!tests.length) fail("the work adds or changes no test file in scripts/");
  if (!core.length) fail(`the work changes no core file in scripts/ (test files changed: ${tests.join(", ")})`);
  const files = git("ls-files", "-co", "--exclude-standard").split("\n").filter(Boolean);
  const copy = (name) => {
    const to = tmp(`onus-rc-${name}-`);
    for (const f of files) {
      if (!existsSync(join(ROOT, f))) continue;
      mkdirSync(dirname(join(to, f)), { recursive: true });
      cpSync(join(ROOT, f), join(to, f), { verbatimSymlinks: true });
    }
    if (existsSync(join(ROOT, "node_modules"))) symlinkSync(join(ROOT, "node_modules"), join(to, "node_modules"), "dir");
    return to;
  };
  const run = (dir) => {
    const t = spawnSync("node", ["--test", ...tests], { cwd: dir, encoding: "utf8", env: { ...env, TMPDIR: linkedTmp() }, timeout: 300_000, maxBuffer: 1 << 28 });
    return { code: t.status, text: `${t.stdout ?? ""}${t.stderr ?? ""}` };
  };
  const asIs = run(copy("asis"));
  if (asIs.code !== 0) fail(`the changed tests (${tests.join(", ")}) fail on the working tree with a linked TMPDIR: exit ${asIs.code}; ${asIs.text.trim().slice(-400)}`);
  const old = copy("old-core");
  for (const f of core) {
    const was = fileAt(r.base, f);
    if (was === null) rmSync(join(old, f), { force: true });
    else writeFileSync(join(old, f), was);
  }
  const m = run(old);
  if (m.code === null) fixture(`the changed tests on the old core did not end: ${m.text.trim().slice(-300)}`);
  if (m.code === 0) fail(`with ${core.join(", ")} as at the base, the changed tests (${tests.join(", ")}) still pass: no test sees the copy named by its real path`);
  const failed = /^ℹ fail (\d+)/m.exec(m.text)?.[1] ?? "some";
  return `the tests ${tests.join(", ")} pass, and ${failed} of them fail when ${core.join(", ")} are put back as at the base: a test in scripts/ holds the rule`;
});

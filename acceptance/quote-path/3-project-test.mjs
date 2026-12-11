// level: test
// Criterion 3: a test for this case is in the project's tests (scripts/*.test.mjs). Proved by behaviour, not by a
// name: in a copy of the working tree, `npm test` passes; in a second copy where scripts/onus.mjs, onus-more.mjs and
// onus-probe.mjs are put back to their text at the plan commit of this sprint (before the fix; before the lock: HEAD),
// with the test files of the working tree, `npm test` must fail. Both runs have a global git config that says
// core.quotePath=false, so a test that leans on the machine's config, not its own, does not count.
import { cpSync, existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { ROOT, check, env, fail, fixture, sh, tmp } from "./lib.mjs";

const SCRIPTS = ["scripts/onus.mjs", "scripts/onus-more.mjs", "scripts/onus-probe.mjs"];

check(() => {
  const ls = sh("git", ["ls-files", "-co", "--exclude-standard", "-z"], { cwd: ROOT });
  if (ls.code !== 0) fixture(`git ls-files: ${ls.err}`);
  const files = ls.out.split("\0").filter((f) => f && !f.startsWith("node_modules"));
  const plan = sh("git", ["log", "--diff-filter=A", "--format=%H", "--", "acceptance/quote-path/LOCK.json"], { cwd: ROOT }).out.trim().split("\n").filter(Boolean).pop() || "HEAD";
  const before = Object.fromEntries(SCRIPTS.map((f) => {
    const r = sh("git", ["show", `${plan}:${f}`], { cwd: ROOT });
    if (r.code !== 0) fixture(`git show ${plan}:${f}: ${r.err}`);
    return [f, r.out];
  }));
  const copy = (name) => {
    const to = tmp(`onus-qp-${name}-`);
    for (const f of files) {
      if (!existsSync(join(ROOT, f))) continue;
      mkdirSync(dirname(join(to, f)), { recursive: true });
      cpSync(join(ROOT, f), join(to, f), { verbatimSymlinks: true });
    }
    if (existsSync(join(ROOT, "node_modules"))) symlinkSync(join(ROOT, "node_modules"), join(to, "node_modules"), "dir");
    return to;
  };
  const script = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).scripts?.test;
  if (!script) fixture("package.json has no test script");
  const global = join(tmp("onus-qp-gitconfig-"), "gitconfig");
  writeFileSync(global, "[core]\n\tquotePath = false\n");
  const test = (dir) => sh("sh", ["-c", script], { cwd: dir, env: { ...env, GIT_CONFIG_GLOBAL: global, GIT_CONFIG_NOSYSTEM: "1" } });

  const a = test(copy("asis"));
  if (a.code !== 0) fixture(`npm test in an unchanged copy of the working tree: exit ${a.code}; ${(a.out + a.err).slice(-400)}`);
  const mutant = copy("before-fix");
  for (const [f, text] of Object.entries(before)) writeFileSync(join(mutant, f), text);
  const m = test(mutant);
  if (m.code === 0) fail(`with ${SCRIPTS.join(", ")} put back to their text at ${plan === "HEAD" ? "HEAD (no lock yet)" : `the plan commit ${plan.slice(0, 7)}`}, npm test still passes: no project test catches a git-quoted path`);
  const failed = /^# fail (\d+)/m.exec(m.out)?.[1] ?? /^ℹ fail (\d+)/m.exec(m.out)?.[1] ?? "some";
  return `npm test passes on the working tree and fails (${failed} tests) with the scripts as they were before the fix: a project test catches a git-quoted test path.`;
});

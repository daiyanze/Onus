// Criterion (Effects 1): the bench tests pass when $TMPDIR has a symbolic
// link in its path, as on macOS (/var -> /private/var). The check makes the
// link itself, so it shows the same on Linux: TMPDIR is a link to a real
// temporary directory, and `npm run test:bench` runs with it.
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { ROOT, broken, check, env, fail, linkTo, realTemp, sh } from "./lib.mjs";

check(() => {
  const tmp = linkTo(realTemp("onus-b249-tmp-"));
  const files = readdirSync(join(ROOT, "bench", "test")).filter((f) => f.endsWith(".test.mjs")).sort().map((f) => join("bench", "test", f));
  if (files.length === 0) broken("no bench/test/*.test.mjs");
  const r = sh("node", ["--test", "--test-concurrency=1", ...files], { cwd: ROOT, env: { ...env, TMPDIR: `${tmp}/` } });
  const count = (name) => Number(new RegExp(`^ℹ ${name} (\\d+)`, "m").exec(r.out)?.[1] ?? NaN);
  const [tests, pass, failed] = [count("tests"), count("pass"), count("fail")];
  if (!Number.isFinite(tests)) broken(`node --test printed no summary: exit ${r.code}, ${r.err.slice(-300)}`);
  if (r.code !== 0 || failed > 0) {
    const names = [...r.out.matchAll(/^\s*✖ (.+?)(?: \([\d.]+m?s\))?$/gm)].map((m) => m[1]).slice(0, 5);
    fail(`npm run test:bench with TMPDIR=${tmp}/ (a symbolic link): ${failed} of ${tests} tests fail, exit ${r.code}; first: ${names.join("; ")}`);
  }
  return `npm run test:bench with TMPDIR set to a symbolic link: ${pass} of ${tests} tests pass`;
});

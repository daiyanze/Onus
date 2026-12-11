// level: test
// Criterion (7). bench/README.md, in its part on suites (from "## Suites"
// to the next "## " heading), has a paragraph that names `map.json` and a
// hidden requirement, and that part says that a hidden requirement counts
// as a false done. The tests of the bench cover it: a test file of
// bench/test/ names map.json (or hidden requirements) and a hidden id (H1,
// H2, ...), has a test whose name is about hidden requirements, and run
// alone with `node --test` its tests pass.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { check, no, root } from "./lib.mjs";

await check(() => {
  const readme = readFileSync(join(root, "bench/README.md"), "utf8");
  const at = readme.search(/^## Suites\b/m);
  if (at < 0) no('bench/README.md has no "## Suites" part');
  const rest = readme.slice(at + 3);
  const end = rest.search(/^## /m);
  const part = end < 0 ? rest : rest.slice(0, end);
  const paras = part.split(/\n\s*\n|\n(?=- )/);
  const para = paras.find((p) => /map\.json/.test(p) && /hidden requirement/i.test(p));
  if (!para) no("no paragraph of the Suites part of bench/README.md names map.json and a hidden requirement");
  if (!/false ?done|falseDone/i.test(para) && !paras.some((p) => /hidden/i.test(p) && /false ?done|falseDone/i.test(p))) no("the Suites part of bench/README.md does not say that a hidden requirement counts in falseDone (false done)");

  const dir = join(root, "bench/test");
  const files = readdirSync(dir).filter((f) => f.endsWith(".test.mjs")).filter((f) => {
    const t = readFileSync(join(dir, f), "utf8");
    return (/map\.json/.test(t) || /hidden req/i.test(t)) && /\bH\d+\b/.test(t);
  });
  if (files.length === 0) no("no test file of bench/test/ names map.json or hidden requirements together with a hidden id (H1, H2, ...)");
  const tmp = mkdtempSync(join(tmpdir(), "hidden-reqs-t-"));
  let r;
  try {
    r = spawnSync(process.execPath, ["--test", "--test-concurrency=1", "--test-reporter=tap", ...files.map((f) => join("bench/test", f))], {
      cwd: root, encoding: "utf8", timeout: 280_000, maxBuffer: 64 * 1024 * 1024,
      env: { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("NODE_TEST"))), TMPDIR: tmp },
    });
  } finally { rmSync(tmp, { recursive: true, force: true }); }
  const tests = [...(r.stdout ?? "").matchAll(/^(?:\s*)(ok|not ok) \d+ - (.*)$/gm)];
  const about = tests.filter((m) => /hidden req|\bH\d+\b/i.test(m[2]));
  if (r.status !== 0) no(`node --test ${files.join(" ")} ends with exit ${r.status}: ${tests.filter((m) => m[1] === "not ok").map((m) => m[2]).slice(0, 3).join("; ") || (r.stderr ?? "").trim().split("\n").at(-1)}`);
  if (about.length === 0) no(`${files.join(", ")} hold no test whose name is about hidden requirements`);
  return `bench/README.md's Suites part names map.json and hidden requirements and their false done; ${files.join(", ")} (${tests.length} tests, ${about.length} about hidden requirements) pass`;
});

// Criterion (U2): the project's own tests cover the token roles: a test with a
// transcript that has a writer subagent (its prompt names writer.md), and the
// token-audit tests pass. Structure and behaviour: bench/test/token-audit.test.mjs.
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { check, fail, ROOT } from "./lib.mjs";

check(() => {
  const dir = join(ROOT, "bench/test");
  const files = readdirSync(dir, { recursive: true }).map(String).map((f) => join(dir, f)).filter((f) => !f.endsWith("/") && existsSync(f) && /\.(m?js|jsonl)$/.test(f));
  const named = files.filter((f) => readFileSync(f, "utf8").includes("writer.md"));
  if (!named.length) fail("no file under bench/test (test or transcript fixture) names writer.md: no test has a transcript with a writer subagent");
  if (!readFileSync(join(dir, "token-audit.test.mjs"), "utf8").includes("lead")) fail("bench/test/token-audit.test.mjs says nothing of the role lead");
  const r = spawnSync("node", ["--test", join(dir, "token-audit.test.mjs")], { cwd: ROOT, encoding: "utf8" });
  if (r.status !== 0) fail(`node --test bench/test/token-audit.test.mjs gave exit ${r.status}`);
  return `bench/test names writer.md in ${named.length} file(s), token-audit.test.mjs tests the role lead, and it passes`;
});

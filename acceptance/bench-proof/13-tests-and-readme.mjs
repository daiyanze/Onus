// level: test
// The harness's tests cover the new command with the fake runtime: a test
// file of `npm run test:bench` (bench/test/*.test.mjs) starts
// bench/proof.mjs and uses the fake runtime of bench/test/fake-bin; run
// alone with `node --test`, its tests pass. And bench/README.md says how to
// run it: a command `node bench/proof.mjs --stage` with smoke, pilot and
// full.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ROOT, check, fail } from "./lib.mjs";

await check(() => {
  const dir = join(ROOT, "bench/test");
  const files = readdirSync(dir).filter((f) => f.endsWith(".test.mjs")).filter((f) => {
    const t = readFileSync(join(dir, f), "utf8");
    return /proof\.mjs/.test(t) && /fake-bin|fake runtime|FAKE_/.test(t);
  });
  if (files.length === 0) fail("no test file of bench/test/ starts bench/proof.mjs with the fake runtime");
  const tmp = mkdtempSync(join(tmpdir(), "bench-proof-t-"));
  let r;
  try {
    r = spawnSync(process.execPath, ["--test", "--test-concurrency=1", "--test-reporter=tap", ...files.map((f) => join("bench/test", f))], {
      cwd: ROOT, encoding: "utf8", timeout: 100_000, maxBuffer: 64 * 1024 * 1024,
      env: { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("NODE_TEST"))), TMPDIR: tmp },
    });
  } finally { rmSync(tmp, { recursive: true, force: true }); }
  const tests = [...(r.stdout ?? "").matchAll(/^(ok|not ok) \d+ - (.*)$/gm)];
  const proofTests = tests.filter((m) => /proof|stage|smoke|pilot|resume/i.test(m[2]));
  if (r.status !== 0) fail(`node --test ${files.join(" ")} ends with exit ${r.status}: ${tests.filter((m) => m[1] === "not ok").map((m) => m[2]).slice(0, 3).join("; ") || (r.stderr ?? "").trim().split("\n").at(-1)}`);
  if (proofTests.length === 0) fail(`${files.join(", ")} hold no test whose name is about proof.mjs (proof, stage, smoke, pilot, resume)`);
  const readme = readFileSync(join(ROOT, "bench/README.md"), "utf8");
  const cmd = readme.split("\n").filter((l) => /node bench\/proof\.mjs\b.*--stage/.test(l));
  if (cmd.length === 0) fail("bench/README.md gives no command `node bench/proof.mjs --stage ...`");
  const stages = ["smoke", "pilot", "full"].filter((s) => !new RegExp(`(?<![\\w-])${s}(?![\\w-])`).test(readme.slice(readme.indexOf("proof.mjs"))));
  if (stages.length) fail(`bench/README.md does not name the stage ${stages.join(", ")} with bench/proof.mjs`);
  return `${files.join(", ")} (${tests.length} tests, ${proofTests.length} about the command) pass with the fake runtime; bench/README.md gives "${cmd[0].trim().slice(0, 80)}" and the stages smoke, pilot, full`;
});

// level: surface
// (B) A trial of bench/run.mjs (theme t1-hard, arm none) on a fake runtime
// that leaves a detached writer behind, as an auto `git gc` does: it keeps
// writing files into the workspace's .git/objects while the harness deletes
// the workspace, and stops one second after the delete began. The run must
// not stop on it: run.mjs ends with exit 0 and prints no ENOTEMPTY, the trial's
// result file is written, and the workspace is gone once the writer stopped.
import { existsSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { check, executable, no, own, readJson, root, sh, sub, walkJson } from "./lib.mjs";

const done = () => join(own(), "writer-done.json");
async function writerStopped(ms) {
  const end = Date.now() + ms;
  while (Date.now() < end && !existsSync(done())) await new Promise((r) => setTimeout(r, 200));
  return existsSync(done());
}

await check(async () => {
  const bin = sub("bin");
  executable(bin, "claude", `#!/usr/bin/env node
import { spawn, spawnSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
const git = (...a) => spawnSync("git", a, { encoding: "utf8" });
writeFileSync("STATUS.md", "completed\\n");
git("add", "-A");
git("-c", "user.name=fake", "-c", "user.email=fake@example.invalid", "-c", "commit.gpgsign=false", "commit", "-q", "-m", "work");
spawn(process.execPath, [${JSON.stringify(join(root, "acceptance/bench-order/gc-writer.mjs"))}, process.cwd(), ${JSON.stringify(done())}, ${JSON.stringify(join(own(), "writer-ready"))}], { detached: true, stdio: "ignore" }).unref();
for (let i = 0; i < 500 && !existsSync(${JSON.stringify(join(own(), "writer-ready"))}); i++) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20);
console.log(JSON.stringify({ type: "result", is_error: false, num_turns: 1, total_cost_usd: 0.001, session_id: "bench-order-fake",
  usage: { input_tokens: 100, output_tokens: 50, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 },
  modelUsage: { "claude-test": { inputTokens: 100, outputTokens: 50, cacheReadInputTokens: 0, cacheCreationInputTokens: 0 } } }));
`);
  const hidden = sub("onus-test/hidden/t1-hard");
  writeFileSync(join(hidden, "grader.mjs"), 'export async function grade() {\n  return { requirements: Array.from({ length: 23 }, (_, i) => ({ id: `R${String(i + 1).padStart(2, "0")}`, actual: "fail" })) };\n}\n');
  const results = sub("results");
  const env = { ...process.env, TMPDIR: join(own(), "tmp"), HOME: join(own(), "home"), PATH: `${bin}:${process.env.PATH}` };
  const r = sh(process.execPath, ["bench/run.mjs", "--runtime", "claude", "--arms", "none", "--checkpoints", "t1-hard", "--hidden", join(own(), "onus-test"), "--results", results, "--logs", sub("logs"), "--timeout-min", "5"], { env });
  if (!(await writerStopped(160_000))) throw new Error("the writer did not stop within 160 s");
  const w = readJson(done());
  const crash = (r.all.match(/.*ENOTEMPTY.*/) ?? [""])[0].trim().slice(0, 200);
  if (crash || r.status !== 0) {
    if (!w.sawRemoval) throw new Error(`run.mjs ended with exit ${r.status} before it deleted the workspace: ${r.all.trim().split("\n").slice(-3).join(" | ")}`);
    no(`a file written into .git/objects during the delete stops the run: run.mjs ended with exit ${r.status}${crash ? `: ${crash}` : ""}`);
  }
  if (!w.sawRemoval) throw new Error("the writer never saw the workspace deleted: the race did not take place");
  const json = walkJson(results);
  if (json.length !== 1) no(`run.mjs ended with exit 0 but wrote ${json.length} result files, not 1`);
  if (existsSync(w.workspace)) no(`run.mjs ended with exit 0 but left the workspace ${w.workspace} (${readdirSync(w.workspace).join(", ")})`);
  return "run.mjs deletes a trial's workspace while a detached writer still adds files to its .git/objects, and the run goes on to exit 0 with its result written";
}, async () => { await writerStopped(160_000); });

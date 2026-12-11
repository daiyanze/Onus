import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { runTimeLines, runTimes } from "./onus-more.mjs";
import { tokens } from "./onus-lead.mjs";

// Weighted tokens: input + 1.25 cache write + 5 output. Raw tokens: their sum.
const said = (at, content, agentId) => ({ type: "user", isSidechain: Boolean(agentId), timestamp: `2026-12-06T10:${at}:00Z`, message: { role: "user", content }, ...(agentId && { agentId }) });
const call = (at, id, input, output, agentId, content = [{ type: "text", text: "ok" }], cacheWrite = 0) => ({ type: "assistant", isSidechain: Boolean(agentId), timestamp: `2026-12-06T10:${at}:00Z`, message: { id, usage: { input_tokens: input, output_tokens: output, cache_creation_input_tokens: cacheWrite }, content }, ...(agentId && { agentId }) });
const bash = (id, command) => [{ type: "tool_use", id, name: "Bash", input: { command } }];
const result = (at, id, failed, agentId) => said(at, [{ type: "tool_result", tool_use_id: id, is_error: failed, content: failed ? "Exit code 1" : "ok" }], agentId);
const MAIN = [said("00", "Run sprint s1."), call("01", "m1", 1000, 100)];
const WRITER = [said("02", "Follow skills/lead/writer.md.", "w1"), call("03", "w1a", 500, 100, "w1")];

/** The table of `onus tokens s1` on the transcripts, in an empty git repository. */
async function table(...sets) { return tableWithLog([], ...sets); }

/** The same, with these run log lines in the git folder. */
async function tableWithLog(log, ...sets) {
  const root = mkdtempSync(join(tmpdir(), "onus-tokens-"));
  execFileSync("git", ["init", "-q"], { cwd: root });
  if (log.length) writeFileSync(join(root, ".git", "onus-log.jsonl"), log.map((l) => JSON.stringify(l)).join("\n") + "\n");
  const files = sets.map((entries, i) => { const f = join(root, `t${i}.jsonl`); writeFileSync(f, entries.map((e) => JSON.stringify(e)).join("\n")); return f; });
  try { return await tokens(root, "s1", files); } finally { rmSync(root, { recursive: true, force: true }); }
}

test("tokens prints a Lead row first when a writer subagent makes the main session lead", async () => {
  const t = await table(MAIN, WRITER);
  assert.match(t, /\| Part [^\n]*\n[^\n]*\n\| Lead \| 1500 \| 1100 \| 1 \| 60% \|/);
  assert.match(t, /\| Writer \| 1000 \| 600 \| 1 \| 40% \|/);
});

test("tokens prints no Lead row when the main session is the writer", async () => {
  const t = await table(MAIN);
  assert.doesNotMatch(t, /\| Lead \|/);
  assert.match(t, /\| Writer \| 1500 \| 1100 \| 1 \| 100% \|/);
});

test("tokens gives each row its raw tokens and its count of model calls beside the weighted tokens", async () => {
  // Two lines of one message id are one call; cache write counts 1.25 in the weighted tokens and 1 in the raw.
  const two = [said("02", "Follow skills/lead/writer.md.", "w1"), call("03", "w1a", 500, 100, "w1"), call("03", "w1a", 500, 100, "w1"), call("04", "w1b", 100, 0, "w1", undefined, 400)];
  const t = await table(MAIN, two);
  assert.match(t, /\| Part \| Tokens \| Raw tokens \| Calls \| Share \|/);
  assert.match(t, /\| Writer \| 1600 \| 1100 \| 2 \|/);
});

test("tokens puts each subagent whose role is not known in Other subagents, and the total holds that row", async () => {
  const other = [said("04", "List the files.", "u1"), call("05", "u1a", 300, 40, "u1")];
  const other2 = [said("04", "Read the docs.", "u2"), call("05", "u2a", 200, 0, "u2")];
  const t = await table(MAIN, WRITER, other, other2);
  assert.match(t, /\| Other subagents \| 700 \| 540 \| 2 \| 22% \| 2 subagents whose role is not known \|/);
  assert.match(t, /\| Total \| 3200 \| 2240 \| 4 \| 100% \|/);
  assert.match(t, /\| Lead \| 1500 \| 1100 \| 1 \| 47% \|/);
  assert.doesNotMatch(await table(MAIN, WRITER), /Other subagents/);
});

test("tokens gives the rework as a line below the table, with no share", async () => {
  const w = [said("02", "Follow skills/lead/writer.md.", "w1"),
    call("03", "w1", 100, 0, "w1", bash("b1", "npm test")), result("03", "b1", true, "w1"),
    call("04", "w2", 100, 0, "w1", [{ type: "tool_use", id: "e1", name: "Edit", input: { file_path: "a" } }]), result("04", "e1", false, "w1"),
    call("05", "w3", 100, 0, "w1", bash("b2", "npm test")), result("05", "b2", true, "w1"),
    call("06", "w4", 300, 0, "w1")];
  const t = await table(MAIN, w);
  assert.doesNotMatch(t, /^\| Rework/m);
  const line = t.split("\n").find((l) => /^Rework/.test(l));
  assert.equal(line, "Rework (in the writer's tokens): 300 weighted tokens after the first failed fix");
  assert.ok(t.indexOf(line) > t.indexOf("| Total |"));
});

test("tokens counts the lead's calls after a sleep or a wait for CI, and the calls after a wait longer than the cache keeps", async () => {
  const lead = [said("00", "Run sprint s1."),
    call("01", "m1", 100, 0, undefined, bash("s", "sleep 300")), result("06", "s", false),
    call("07", "m2", 100, 0, undefined, bash("c", "gh pr checks 3 --watch"), 800), result("08", "c", false),
    call("08", "m3", 100, 0, undefined, bash("l", "ls")), result("08", "l", false),
    call("09", "m4", 100, 0)];
  // A subagent's sleep is not the lead's; its call 5 minutes later is a long wait, with its cache write.
  const sub = [said("02", "Follow skills/lead/writer.md.", "w1"), call("02", "w1a", 100, 0, "w1", bash("z", "sleep 30")), call("08", "w1b", 100, 0, "w1", undefined, 200)];
  const t = await table(lead, sub);
  assert.match(t, /\nLead calls after a sleep or a wait for CI: 2\n/);
  assert.match(t, /\nCalls after a wait longer than the cache keeps \(over 4 minutes\): 2 calls, 1000 cache-write tokens\n/);
  assert.match(await table(MAIN), /\nMain-session calls after a sleep or a wait for CI: 0\n/);
});

const timed = (checks, tests) => ({ sprint: "s1", result: "pass", failing: [], found: [], ms: { checks, tests } });

test("tokens prints the count of verify runs, their seconds, and the three slowest checks by their mean time", async () => {
  const log = [timed({ "1-a.sh": 200, "2-b.sh": 10, "3-c.sh": 900, "4-d.sh": 400 }, 300), timed({ "1-a.sh": 400, "2-b.sh": 30, "3-c.sh": 700, "4-d.sh": 600 }, 500),
    { ...timed({ "9-x.sh": 5000 }, 0), sprint: "other" }];
  const t = await tableWithLog(log, MAIN);
  assert.match(t, /\nVerify runs in the run log: 2; 4\.0 s in all \(1\.8 s, 2\.2 s\)\n/);
  assert.match(t, /\nSlowest checks \(mean time in one verify\): 3-c\.sh 0\.8 s, 4-d\.sh 0\.5 s, 1-a\.sh 0\.3 s$/);
});

test("tokens takes an old run log line (no times) as a run with no seconds", async () => {
  const old = { sprint: "s1", result: "fail", failing: ["1-a.sh"], found: [], stuck: "[]", state: "x", note: "" };
  const t = await tableWithLog([old, timed({ "1-a.sh": 1500 }, 100)], MAIN);
  assert.match(t, /\nVerify runs in the run log: 2, 1 with times; 1\.6 s in all \(1\.6 s\)\n/);
  assert.doesNotMatch(t, /NaN|undefined|null/);
  assert.deepEqual(runTimeLines([old]), ["Verify runs in the run log: 1, 0 with times", "Slowest checks (mean time in one verify): none with times"]);
});

test("runTimes gives the ms of each check and of the tests; a tamper (nothing ran) has its checks {} and no tests", () => {
  assert.deepEqual(runTimes([{ file: "1-a.sh", ms: 12 }], { ms: 34 }), { ms: { checks: { "1-a.sh": 12 }, tests: 34 } });
  assert.deepEqual(runTimes([], null), { ms: { checks: {} } });
});

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { tokens } from "./onus-more.mjs";

// Weighted tokens: input + 5 output, with no cache.
const said = (at, content, agentId) => ({ type: "user", isSidechain: Boolean(agentId), timestamp: `2026-12-06T10:${at}:00Z`, message: { role: "user", content }, ...(agentId && { agentId }) });
const call = (at, id, input, output, agentId) => ({ type: "assistant", isSidechain: Boolean(agentId), timestamp: `2026-12-06T10:${at}:00Z`, message: { id, usage: { input_tokens: input, output_tokens: output }, content: [{ type: "text", text: "ok" }] }, ...(agentId && { agentId }) });
const MAIN = [said("00", "Run sprint s1."), call("01", "m1", 1000, 100)];
const WRITER = [said("02", "Follow skills/onus/writer.md.", "w1"), call("03", "w1a", 500, 100, "w1")];

/** The table of `onus tokens s1` on the transcripts, in an empty git repository. */
async function table(...sets) {
  const root = mkdtempSync(join(tmpdir(), "onus-tokens-"));
  execFileSync("git", ["init", "-q"], { cwd: root });
  const files = sets.map((entries, i) => { const f = join(root, `t${i}.jsonl`); writeFileSync(f, entries.map((e) => JSON.stringify(e)).join("\n")); return f; });
  try { return await tokens(root, "s1", files); } finally { rmSync(root, { recursive: true, force: true }); }
}

test("tokens prints a Lead row first when a writer subagent makes the main session lead", async () => {
  const t = await table(MAIN, WRITER);
  assert.match(t, /\| Part [^\n]*\n[^\n]*\n\| Lead \| 1500 \| 60% \|/);
  assert.match(t, /\| Writer \| 1000 \| 40% \|/);
});

test("tokens prints no Lead row when the main session is the writer", async () => {
  const t = await table(MAIN);
  assert.doesNotMatch(t, /\| Lead \|/);
  assert.match(t, /\| Writer \| 1500 \| 100% \|/);
});

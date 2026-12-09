import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const ONUS = join(dirname(fileURLToPath(import.meta.url)), "onus.mjs");

/** A repository on main with no lock, and a transcript of one turn. */
function turn(prompts) {
  const root = mkdtempSync(join(tmpdir(), "onus-hook-"));
  execFileSync("git", ["init", "-q", "-b", "main"], { cwd: root });
  const transcript = join(root, "..", `${root.split("/").pop()}.jsonl`);
  const lines = prompts.map((p) => JSON.stringify(p));
  writeFileSync(transcript, `${lines.join("\n")}\n`);
  return { root, transcript };
}
const prompt = (text) => ({ type: "user", message: { role: "user", content: text } });
const ONUS_PROMPT = prompt('<command-message>onus</command-message>\n<command-name>/onus</command-name>\n<command-args>"add a flag"</command-args>');
const SKILL = { type: "user", isMeta: true, message: { role: "user", content: [{ type: "text", text: "Base directory for this skill: x" }] } };
const RESULT = { type: "user", message: { role: "user", content: [{ type: "tool_result", tool_use_id: "t", content: "ok" }] } };

function hook(root, input) {
  return spawnSync("node", [ONUS, "verify", "--hook"], { cwd: root, input: JSON.stringify(input), encoding: "utf8" });
}

test("hook: a turn that /onus started and that stops with no lock is stopped once", () => {
  const { root, transcript } = turn([ONUS_PROMPT, SKILL, RESULT, RESULT]);
  const r = hook(root, { transcript_path: transcript, stop_hook_active: false });
  assert.equal(r.status, 2, r.stderr);
  assert.match(r.stderr, /You started \/onus/);
  assert.equal(hook(root, { transcript_path: transcript, stop_hook_active: true }).status, 0, "the second stop of the turn passes");
});

test("hook: the plugin's command onus:onus counts as /onus", () => {
  const { root, transcript } = turn([prompt("<command-name>/onus:onus</command-name>\n<command-args>x</command-args>"), RESULT]);
  assert.equal(hook(root, { transcript_path: transcript, stop_hook_active: false }).status, 2);
});

test("hook: a turn that another prompt started passes, also after an earlier /onus", () => {
  const { root, transcript } = turn([ONUS_PROMPT, RESULT, prompt("now fix the typo in the README"), RESULT]);
  assert.equal(hook(root, { transcript_path: transcript, stop_hook_active: false }).status, 0);
  const other = turn([prompt("explain /onus to me"), RESULT]);
  assert.equal(hook(other.root, { transcript_path: other.transcript, stop_hook_active: false }).status, 0);
});

test("hook: no input or no transcript passes", () => {
  const { root } = turn([ONUS_PROMPT]);
  assert.equal(hook(root, {}).status, 0);
  assert.equal(hook(root, { transcript_path: join(root, "no-such.jsonl") }).status, 0);
  assert.equal(spawnSync("node", [ONUS, "verify", "--hook"], { cwd: root, input: "not json", encoding: "utf8" }).status, 0);
});

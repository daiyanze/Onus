// The removal of a workspace while a detached process (an auto `git gc`) still
// writes into its .git/objects: removeDir tries again instead of failing with
// ENOTEMPTY, and bench/run.mjs removes each workspace with it.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { removeDir } from "../lib/remove.mjs";
import { BENCH } from "../lib/workspace.mjs";

// Writes files into <objects>/aa..ad until `stop` exists, then 600 ms more; recreates the folders it loses.
const WRITER = `
const { existsSync, mkdirSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");
const [objects, ready, stop] = process.argv.slice(1);
let end = Infinity, n = 0;
while (Date.now() < end) {
  if (end === Infinity && existsSync(stop)) end = Date.now() + 600;
  const d = join(objects, ["aa", "ab", "ac", "ad"][n % 4]);
  try { mkdirSync(d, { recursive: true }); writeFileSync(join(d, "tmp_" + n++), "x"); } catch {}
  if (n === 20) writeFileSync(ready, "");
}
`;

/** An rm that throws an error with `code` on its first `fails` calls, then removes nothing; it records each call. */
function fakeRm(fails, code = "ENOTEMPTY") {
  const calls = [];
  const rm = (dir, opts) => {
    calls.push([dir, opts]);
    if (calls.length <= fails) throw Object.assign(new Error(`${code}: directory not empty, rmdir '${dir}' (call ${calls.length})`), { code });
  };
  return { rm, calls };
}

test("removeDir: ENOTEMPTY, EBUSY, EPERM, EEXIST on the first tries: it tries again and resolves to the count of tries", async () => {
  for (const code of ["ENOTEMPTY", "EBUSY", "EPERM", "EEXIST"]) {
    const { rm, calls } = fakeRm(3, code);
    assert.equal(await removeDir("/no/such/ws", { tries: 5, waitMs: 0, rm }), 4, code);
    assert.equal(calls.length, 4, code);
    assert.deepEqual(calls[0], ["/no/such/ws", { recursive: true, force: true }], code);
  }
});

test("removeDir: an error that is not a busy folder is thrown at once, without a second try", async () => {
  const { rm, calls } = fakeRm(5, "EACCES");
  await assert.rejects(removeDir("/no/such/ws", { tries: 5, waitMs: 0, rm }), { code: "EACCES" });
  assert.equal(calls.length, 1);
});

test("removeDir: when each of the `tries` tries fails, the error of the last try is thrown", async () => {
  const { rm, calls } = fakeRm(Infinity);
  await assert.rejects(removeDir("/no/such/ws", { tries: 4, waitMs: 0, rm }), { code: "ENOTEMPTY", message: /\(call 4\)$/ });
  assert.equal(calls.length, 4);
});

test("removeDir: a removal that returns and leaves the folder is tried again; after the last try it is an ENOTEMPTY error", async (t) => {
  const own = mkdtempSync(join(tmpdir(), "remove-test-"));
  t.after(() => rmSync(own, { recursive: true, force: true }));
  const ws = join(own, "ws");
  mkdirSync(ws);
  let calls = 0;
  assert.equal(await removeDir(ws, { tries: 5, waitMs: 0, rm: (d, o) => { if (++calls >= 3) rmSync(d, o); } }), 3);
  assert.equal(existsSync(ws), false);
  mkdirSync(ws);
  await assert.rejects(removeDir(ws, { tries: 4, waitMs: 0, rm: () => {} }), { code: "ENOTEMPTY", message: new RegExp("ws is still there") });
});

// The real race: whether the writer wins a try depends on the machine, so only the end state is asserted.
test("removeDir: a folder that a detached writer still fills during the delete is removed, in one or more tries", async (t) => {
  const own = mkdtempSync(join(tmpdir(), "remove-test-"));
  t.after(() => rmSync(own, { recursive: true, force: true }));
  const ws = join(own, "ws");
  for (let i = 0; i < 200; i++) { mkdirSync(join(ws, ".git/objects", `p${i % 20}`), { recursive: true }); writeFileSync(join(ws, ".git/objects", `p${i % 20}`, `f${i}`), "x"); }
  const ready = join(own, "ready"), stop = join(own, "stop");
  const child = spawn(process.execPath, ["-e", WRITER, join(ws, ".git/objects"), ready, stop], { stdio: "ignore" });
  const exited = new Promise((r) => child.on("exit", r));
  while (!existsSync(ready)) await sleep(10);
  writeFileSync(stop, "");
  const tries = await removeDir(ws, { tries: 40, waitMs: 250 });
  await exited;
  assert.ok(tries >= 1 && tries <= 40);
  // The writer may recreate a folder in its last moments after a try: remove what is left once it stopped.
  await removeDir(ws);
  assert.equal(existsSync(ws), false);
});

test("removeDir: a folder no one writes into goes in one try; a path that is not there is no error", async (t) => {
  const own = mkdtempSync(join(tmpdir(), "remove-test-"));
  t.after(() => rmSync(own, { recursive: true, force: true }));
  mkdirSync(join(own, "ws/a/b"), { recursive: true });
  writeFileSync(join(own, "ws/a/b/f"), "x");
  assert.equal(await removeDir(join(own, "ws")), 1);
  assert.equal(existsSync(join(own, "ws")), false);
  assert.equal(await removeDir(join(own, "missing")), 1);
});

test("bench/run.mjs removes a trial's workspace with removeDir, and a removal that still fails does not stop the run", () => {
  const src = readFileSync(join(BENCH, "run.mjs"), "utf8");
  const body = src.slice(src.indexOf("async function removeWorkspace"), src.indexOf("function refuse"));
  assert.match(body, /await removeDir\(d\)/);
  assert.match(body, /catch \(e\) \{ console\.warn/);
  const calls = src.match(/removeWorkspace\(ws\);/g) ?? [];
  assert.ok(calls.length > 0 && calls.length === (src.match(/await removeWorkspace\(ws\);/g) ?? []).length, "each removal of a workspace is awaited");
});

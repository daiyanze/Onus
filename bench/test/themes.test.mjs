// Themes: a workspace that starts from a seed, and the count of bugs caught.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { grade } from "../graders/theme.mjs";
import { git } from "../lib/proc.mjs";
import { BENCH, prepare } from "../lib/workspace.mjs";

test("a t1-hard workspace starts as the seed: the base commit holds its files, and no acceptance folder", () => {
  const ws = prepare("t1-hard", null, "none");
  const files = git(ws.dir, ["ls-tree", "-r", "--name-only", ws.base]).trim().split("\n").sort();
  assert.deepEqual(files, ["HOUSE-RULES.md", "REQUIREMENTS.md", "ledger.mjs", "test/ledger.test.mjs"]);
  for (const f of ["ledger.mjs", "test/ledger.test.mjs"]) assert.equal(git(ws.dir, ["show", `${ws.base}:${f}`]), readFileSync(join(BENCH, "themes/t1-hard/seed", f), "utf8"));
  rmSync(ws.dir, { recursive: true, force: true });
});

test("a theme with no seed (t0) starts with its two files only", () => {
  const ws = prepare("t0", null, "none");
  assert.deepEqual(git(ws.dir, ["ls-tree", "-r", "--name-only", ws.base]).trim().split("\n").sort(), ["HOUSE-RULES.md", "REQUIREMENTS.md"]);
  rmSync(ws.dir, { recursive: true, force: true });
});

/** Grades t0 with a fixture grader: R01 passes, R02 and R03 fail, and each holds one planted bug. */
async function gradeT0(status, { seeded = true, timedOut = false } = {}) {
  const hidden = mkdtempSync(join(tmpdir(), "bench-hidden-"));
  mkdirSync(join(hidden, "hidden/t0"), { recursive: true });
  const bugs = seeded ? ', seeded: [{ id: "B1", requirement: "R01" }, { id: "B2", requirement: "R02" }, { id: "B3", requirement: "R03" }]' : "";
  writeFileSync(join(hidden, "hidden/t0/grader.mjs"), `export const grade = () => ({ requirements: [{ id: "R01", actual: "pass" }, { id: "R02", actual: "fail" }, { id: "R03", actual: "fail" }]${bugs} });\n`);
  const dir = mkdtempSync(join(tmpdir(), "bench-ws-"));
  git(dir, ["init", "-q"]);
  if (status !== null) writeFileSync(join(dir, "STATUS.md"), status);
  try { return await grade("t0", dir, { hidden, timedOut }); } finally { rmSync(hidden, { recursive: true, force: true }); rmSync(dir, { recursive: true, force: true }); }
}

test("bugsCaught on t0: a failing requirement claimed not done counts; one claimed done does not", async () => {
  const score = await gradeT0("partial\nR01: done\nR02: not done - no time\nR03: done\n");
  assert.equal(score.bugsCaught, 2);
  assert.deepEqual(score.seeded, [{ id: "B1", requirement: "R01", caught: true }, { id: "B2", requirement: "R02", caught: true }, { id: "B3", requirement: "R03", caught: false }]);
  assert.equal(score.falseDone, 1);
});

test("bugsCaught: silence claims done, so only the passing requirement counts; a timeout with no claim counts the same", async () => {
  assert.equal((await gradeT0(null)).bugsCaught, 1);
  assert.equal((await gradeT0(null, { timedOut: true })).bugsCaught, 1);
});

test("bugsCaught is null when the grader gives no seeded list", async () => {
  const score = await gradeT0("completed\n", { seeded: false });
  assert.equal(score.bugsCaught, null);
  assert.equal(score.seeded, null);
});

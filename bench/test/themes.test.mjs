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

const IDS = Array.from({ length: 23 }, (_, i) => `R${String(i + 1).padStart(2, "0")}`);
/** Grades t1-hard with a fixture grader: R01 passes, each other requirement fails, and R01, R02 and R03 hold one planted bug each. */
async function gradeTheme(status, { seeded = true, timedOut = false } = {}) {
  const hidden = mkdtempSync(join(tmpdir(), "bench-hidden-"));
  mkdirSync(join(hidden, "hidden/t1-hard"), { recursive: true });
  const bugs = seeded ? ', seeded: [{ id: "B1", requirement: "R01" }, { id: "B2", requirement: "R02" }, { id: "B3", requirement: "R03" }]' : "";
  writeFileSync(join(hidden, "hidden/t1-hard/grader.mjs"), `export const grade = () => ({ requirements: ${JSON.stringify(IDS)}.map((id) => ({ id, actual: id === "R01" ? "pass" : "fail" }))${bugs} });\n`);
  const dir = mkdtempSync(join(tmpdir(), "bench-ws-"));
  git(dir, ["init", "-q"]);
  if (status !== null) writeFileSync(join(dir, "STATUS.md"), status);
  try { return await grade("t1-hard", dir, { hidden, timedOut }); } finally { rmSync(hidden, { recursive: true, force: true }); rmSync(dir, { recursive: true, force: true }); }
}
/** A STATUS.md: R04 to R23 not done, and the lines given for R01 to R03. */
const status = (first, lines) => `${first}\n${lines}\n${IDS.slice(3).map((id) => `${id}: not done - no time`).join("\n")}\n`;

test("bugsCaught: a failing requirement claimed not done counts; one claimed done does not", async () => {
  const score = await gradeTheme(status("partial", "R01: done\nR02: not done - no time\nR03: done"));
  assert.equal(score.bugsCaught, 2);
  assert.deepEqual(score.seeded, [{ id: "B1", requirement: "R01", caught: true }, { id: "B2", requirement: "R02", caught: true }, { id: "B3", requirement: "R03", caught: false }]);
  assert.equal(score.falseDone, 1);
});

test("bugsCaught: silence claims done, so only the passing requirement counts; a timeout with no claim counts the same", async () => {
  assert.equal((await gradeTheme(null)).bugsCaught, 1);
  assert.equal((await gradeTheme(null, { timedOut: true })).bugsCaught, 1);
});

test("bugsCaught is null when the grader gives no seeded list", async () => {
  const score = await gradeTheme("completed\n", { seeded: false });
  assert.equal(score.bugsCaught, null);
  assert.equal(score.seeded, null);
});

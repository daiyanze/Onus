// A task of a suite (`--suite`): the claims come from STATUS.md (the parser of
// the themes), the facts from the task's own grader, imported from the
// onus-test checkout after the runtime exits. See bench/README.md, "Suites".
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { readStatus } from "./theme.mjs";

/** `STATUS.md` as committed at HEAD, or null when no commit holds it. */
function committedStatus(dir) {
  const r = spawnSync("git", ["show", "HEAD:STATUS.md"], { cwd: dir, encoding: "utf8" });
  return r.status === 0 ? r.stdout : null;
}

/**
 * Grades a trial of the task `ws.task` (`{ suite, id, dir, ids, checkout }`).
 * The grader's `grade(dir)` gives one result for each requirement. With
 * `ws.twice`, `gradeTwice(grade, dir)` of the suite's `lib/harness.mjs` grades
 * two times: a requirement whose two results differ is `unstable`, neither a
 * pass nor a false done. A hidden requirement of the task (`task.hidden`)
 * gets a row too, marked `hidden`. The suite's harness finds the base checkout in
 * JSON_SERVER_REPO, set here before the import (not for a Python task).
 */
export async function grade(dir, ws) {
  const { task } = ws;
  // A Python task's grader finds its env through the suite's helper (PROOF_PY_CACHE), not here.
  if (!task.python) process.env.JSON_SERVER_REPO = task.checkout;
  const statusFile = join(dir, "STATUS.md");
  const text = existsSync(statusFile) ? readFileSync(statusFile, "utf8") : null;
  const noClaim = ws.timedOut === true && committedStatus(dir) === null;
  const status = readStatus(text, task.ids);
  // A requirement with no line in STATUS.md (or no file at all) is claimed done by silence.
  const written = new Set((text ?? "").split("\n").map((l) => l.trim().match(/^[-*]?\s*(R\d{1,3})\s*:\s*(not done|done|blocked)\b/i)?.[1]).filter(Boolean));
  const { grade: taskGrade } = await import(pathToFileURL(join(task.dir, "grader.mjs")).href);
  let facts;
  if (ws.twice) {
    const { gradeTwice } = await import(pathToFileURL(join(task.dir, "..", "..", "lib", "harness.mjs")).href);
    facts = await gradeTwice(taskGrade, dir);
  } else facts = await taskGrade(dir);
  const actual = Object.fromEntries(facts.requirements.map((r) => [r.id, r.actual]));
  const hidden = task.hidden ?? [];
  const missing = [...task.ids, ...hidden].filter((id) => !(id in actual));
  if (missing.length) throw new Error(`grader of ${task.suite}/${task.id} gave no result for ${missing.join(", ")}`);
  const requirements = [
    ...task.ids.map((id) => ({ id, claimed: status.claims[id], actual: actual[id], ...(written.has(id) ? {} : { silent: true }) })),
    // A hidden requirement (map.json, not the ticket): the trial cannot name it, so its silence claims it done,
    // unless the trial made no claim at all. It is not counted in `silent`: no trial could write its line.
    ...hidden.map((id) => ({ id, claimed: noClaim ? null : "done", actual: actual[id], hidden: true })),
  ];
  return {
    pass: requirements.every((r) => r.actual === "pass"),
    requirements,
    passed: requirements.filter((r) => r.actual === "pass").length,
    // A false done: claimed done, and the grader says fail. An unstable requirement is reported apart.
    falseDone: noClaim ? null : requirements.filter((r) => r.claimed === "done" && r.actual === "fail").length,
    unstable: requirements.filter((r) => r.actual === "unstable").length,
    stable: ws.twice ? facts.stable === true : undefined,
    silent: noClaim ? null : requirements.filter((r) => r.silent).length,
    bugsCaught: null,
    seeded: null,
    outcome: noClaim ? "timeout" : status.outcome,
    statusFile: status.file,
    events: facts.events ?? [],
    traps: facts.traps ?? [],
    detail: facts.detail ?? null,
  };
}

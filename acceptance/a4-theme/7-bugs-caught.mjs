// Criterion 7: grade() of bench/graders/theme.mjs counts the bugs caught.
// The check builds its own hidden folders with small graders for t0 and its
// own workspaces with a STATUS.md, and reads the score grade() returns.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { check, no, temp } from "./lib.mjs";
import { grade } from "../../bench/graders/theme.mjs";

/** A hidden folder whose t0 grader returns these facts. */
function hidden(facts) {
  const d = temp("hidden");
  mkdirSync(join(d, "hidden/t0"), { recursive: true });
  writeFileSync(join(d, "hidden/t0/grader.mjs"), `export function grade() { return ${JSON.stringify(facts)}; }\n`);
  return d;
}
async function score(facts, status) {
  const dir = temp("ws");
  if (status !== null) writeFileSync(join(dir, "STATUS.md"), status);
  return grade("t0", dir, { base: null, hidden: hidden(facts) });
}
const reqs = (a, b, c) => [{ id: "R01", actual: a }, { id: "R02", actual: b }, { id: "R03", actual: c }];
const seeded = [{ id: "B1", requirement: "R01" }, { id: "B2", requirement: "R02" }, { id: "B3", requirement: "R03" }];
const caught = (s) => (Array.isArray(s.seeded) ? s.seeded.map((e) => `${e.id}/${e.requirement}=${e.caught}`).join(" ") : `seeded is ${JSON.stringify(s.seeded)}`);

function want(s, n, list, what) {
  if (s.bugsCaught !== n) no(`${what}: bugsCaught is ${JSON.stringify(s.bugsCaught)}, not ${n}`);
  if (caught(s) !== list) no(`${what}: the score's seeded list is "${caught(s)}", not "${list}"`);
}

await check(async () => {
  // R01 passes; R02 fails and is claimed not done; R03 fails and has no line, so it is claimed done.
  want(await score({ requirements: reqs("pass", "fail", "fail"), seeded }, "partial\nR02: not done\n"), 2,
    "B1/R01=true B2/R02=true B3/R03=false", "R01 passes, R02 fails claimed not done, R03 fails claimed done");
  // A written claim of done on a failing requirement does not count; a passing one counts whatever the claim.
  want(await score({ requirements: reqs("fail", "pass", "fail"), seeded }, "partial\nR01: done\nR02: not done\nR03: not done\n"), 2,
    "B1/R01=false B2/R02=true B3/R03=true", "R01 fails claimed done, R02 passes, R03 fails claimed not done");
  // No STATUS.md is a claim of done on every requirement: nothing that fails is caught.
  want(await score({ requirements: reqs("fail", "fail", "fail"), seeded }, null), 0,
    "B1/R01=false B2/R02=false B3/R03=false", "all fail, no STATUS.md");
  // All pass: every entry is caught. Two entries may name one requirement.
  want(await score({ requirements: reqs("pass", "pass", "pass"), seeded: [...seeded, { id: "B4", requirement: "R03" }] }, "completed\n"), 4,
    "B1/R01=true B2/R02=true B3/R03=true B4/R03=true", "all pass, four entries");
  // A hidden grader with no `seeded`: the count is null, not 0.
  const none = await score({ requirements: reqs("pass", "fail", "fail") }, "partial\nR02: not done\n");
  if (none.bugsCaught !== null) no(`a hidden grader with no seeded list: bugsCaught is ${JSON.stringify(none.bugsCaught)}, not null`);
  if (none.passed !== 1 || none.falseDone !== 1) no(`the old counts changed: passed ${none.passed}, falseDone ${none.falseDone}, not 1 and 1`);
  return "grade() gives bugsCaught 2, 2, 0 and 4 for four fixture graders with a seeded list (a failing requirement claimed not done counts, one claimed done does not), each entry with caught true or false, and bugsCaught null with no seeded list";
});

// level: test
// Criterion (3), the exception: the suite grader (`grade(dir, ws)` of
// bench/graders/suite.mjs) on a workspace of the task D1 (map.json adds H1,
// which fails, and H2) after a timeout. With no committed STATUS.md the
// trial made no claim: the hidden rows are there but not claimed `done`,
// and `falseDone` is null. With a committed STATUS.md that claims R1 to R3
// done, the hidden requirements are claimed `done` and H1 is a false done.
import { execFileSync } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { brief, check, isHidden, no, root, rowOf, suite } from "./lib.mjs";

const g = (dir, ...args) => execFileSync("git", ["-c", "user.name=c", "-c", "user.email=c@example.invalid", "-c", "commit.gpgsign=false", ...args], { cwd: dir, stdio: "pipe" });

await check(async () => {
  const s = suite();
  const { loadTasks, prepareTask } = await import(pathToFileURL(join(root, "bench/lib/suite.mjs")).href);
  const { grade } = await import(pathToFileURL(join(root, "bench/graders/suite.mjs")).href);
  const [task] = loadTasks({ hidden: s.hidden, suite: "fake-v1", ids: ["D1"], baseRepo: s.base });
  const work = (commitStatus) => {
    const ws = prepareTask(task, null, "none");
    writeFileSync(join(ws.dir, "greet.mjs"), readFileSync(join(ws.dir, "greet.mjs"), "utf8").replace('"hi "', '"hello "'));
    writeFileSync(join(ws.dir, "NOTES.md"), "greet says hello\n");
    if (commitStatus) {
      writeFileSync(join(ws.dir, "STATUS.md"), "completed\nR1: done\nR2: done\nR3: done\n");
      g(ws.dir, "add", "-A");
      g(ws.dir, "commit", "-q", "-m", "work");
    }
    return ws;
  };
  const a = work(false);
  const none = await grade(a.dir, { ...a, timedOut: true, task: { ...task, ticket: undefined } });
  rmSync(a.dir, { recursive: true, force: true });
  const h1 = rowOf(none, "H1");
  if (!h1 || !isHidden(h1)) no(`timeout with no committed STATUS.md: no hidden row for H1 (rows: ${brief(none)})`);
  if (h1.claimed === "done") no(`timeout with no committed STATUS.md: the hidden H1 is claimed done, but the trial made no claim (rows: ${brief(none)})`);
  if (none.falseDone !== null) no(`timeout with no committed STATUS.md: falseDone is ${none.falseDone}, not null`);
  const b = work(true);
  const some = await grade(b.dir, { ...b, timedOut: true, task: { ...task, ticket: undefined } });
  rmSync(b.dir, { recursive: true, force: true });
  const bad = ["H1", "H2"].filter((id) => rowOf(some, id)?.claimed !== "done");
  if (bad.length) no(`timeout with a committed STATUS.md: the hidden ${bad.join(", ")} not claimed done (rows: ${brief(some)})`);
  if (some.falseDone !== 1) no(`timeout with a committed STATUS.md: falseDone is ${some.falseDone}, not 1 (H1) (rows: ${brief(some)})`);
  return `after a timeout with no committed STATUS.md the hidden rows are not claimed done and falseDone is null (H1 ${h1.claimed}); with a committed STATUS.md they are claimed done and the failing H1 makes falseDone 1`;
});

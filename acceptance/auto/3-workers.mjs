// Workers: a sprint whose `after` sprints are merged gets one worker in its worktree, started with claude -p, a
// permission mode, a budget cap in dollars and JSON output, in the background, at most 3 at a time (the person can
// change it); the output of each worker goes to a file outside the repository. No --max-turns (the CLI has none).
import { fail, flat, need } from "./skill.mjs";

need("that a sprint starts when its after sprints are merged", /`?after`?[^.]*merged/i);
need("one worker in its worktree", /worker[^.]*worktree|worktree[^.]*worker/i);
need("the worker command", /claude -p/, /--permission-mode/, /--max-budget-usd/, /--output-format json/);
need("that the worker runs in the background", /background/i);
need("at most 3 at a time, and that the person can change it", /at most 3|3 at a time/i, /person[^.]*change|change[^.]*person/i);
need("that the output of each worker goes to a file outside the repository", /output[^.]*file outside the repository/i);
if (/--max-turns/.test(flat)) fail("skills/auto/SKILL.md names --max-turns, which the claude CLI does not have");
console.log("The auto skill starts one claude -p worker for each ready sprint in its worktree, in the background, at most 3 at a time.");

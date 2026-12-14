// The auto orchestrator runs interrogate for each sprint before it opens the PR, with the adversary as claude -p in a
// copy of the worktree; a finding becomes a check with onus lock --add, the worker goes back or you fix it, and the runs count to the cap.
import { read, flat, need } from "./doc.mjs";

const FILE = "skills/auto/SKILL.md";
const text = read(FILE);
const at = text.search(/skills\/interrogate\/SKILL\.md/);
if (at < 0) { console.log(`${FILE} does not name skills/interrogate/SKILL.md`); process.exit(1); }
const push = text.search(/push `onus\/<sprint>`/);
if (push >= 0 && at > push) { console.log(`${FILE} runs interrogate after the push, not before the PR`); process.exit(1); }
const t = flat(text);
need(FILE, t, "the adversary as claude -p in a copy or worktree", /adversar[^.]*claude -p|claude -p[^.]*adversar/i, /(copy|worktree)[^.]*adversar|adversar[^.]*(copy|worktree)/i);
need(FILE, t, "a finding as a check with --add", /--add/);
need(FILE, t, "the worker sent back", /worker[^.]*back|back[^.]*worker/i);
need(FILE, t, "that it counts to the run cap", /count[^.]*cap|cap[^.]*count/i);
const n = text.trimEnd().split("\n").length;
if (n > 115) { console.log(`${FILE} has ${n} lines; about 100 is the limit`); process.exit(1); }
console.log("The auto orchestrator runs interrogate before the PR, with a claude -p adversary; findings are added with --add.");

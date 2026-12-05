// Criterion: "Approaches" says what is not taken, each with its reason: the PR,
// merge, babysit, session and worktree playbooks (the script and the sprint
// flow hold them); forensics, eval, hillclimb, visual parity (no real use yet).
import { blocks, fail, ok, plan, section } from "./lib.mjs";

const s = section(plan(), "Approaches");
if (!s) fail('the plan has no section "## Approaches"');
const bs = blocks(s);
const faults = [];
const one = bs.find((b) => /babysit/i.test(b));
if (!one) faults.push("no paragraph names the babysit playbook as not taken");
else {
  const miss = [["PR", /\bPR\b/], ["merge", /\bmerg/i], ["session", /\bsession/i], ["worktree", /\bworktree/i], ["reason: the script", /\bscript\b/i], ["reason: the sprint flow", /\bsprint\b/i]].filter(([, re]) => !re.test(one)).map(([w]) => w);
  if (miss.length) faults.push(`the babysit paragraph does not name: ${miss.join(", ")}`);
}
const two = bs.find((b) => /hillclimb/i.test(b));
if (!two) faults.push("no paragraph names hillclimb as not taken");
else {
  const miss = [["forensics", /forensic/i], ["eval", /\beval\b/i], ["visual parity", /visual parity/i], ["reason: no real use yet", /\buse\b/i]].filter(([, re]) => !re.test(two)).map(([w]) => w);
  if (miss.length) faults.push(`the hillclimb paragraph does not name: ${miss.join(", ")}`);
}
if (faults.length) fail(faults.join(" | "));
ok('"Approaches" lists the playbooks not taken (PR, merge, babysit, session, worktree; forensics, eval, hillclimb, visual parity), each group with its reason');

// The interrogate output for the PR has the intent in one line, each verified finding with its command, its output and
// the check added, and the count of dropped findings with the reason, inside the limits of onus report.
import { read, flat, need, SKILL } from "./doc.mjs";

const t = flat(read(SKILL));
const out = /## Output([\s\S]*)$/.exec(read(SKILL))?.[1];
if (!out) { console.log(`${SKILL} has no Output section`); process.exit(1); }
const o = flat(out);
need(SKILL, o, "the intent in one line", /intent[^.]*one line|one line[^.]*intent/i);
need(SKILL, o, "the command, output and check added for each finding", /command/i, /output/i, /check added|added check/i);
need(SKILL, o, "the dropped count and reason", /dropped/i, /reason|why/i);
need(SKILL, t, "the limits of onus report", /onus report[^.]*limit|limit[^.]*onus report/i);
console.log("The output has the intent in one line, each finding's command, output and check, and the dropped count with reason.");

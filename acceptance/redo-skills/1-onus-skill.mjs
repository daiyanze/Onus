// The onus skill (skills/onus/SKILL.md): when the person asks for a change after --confirm, the agent corrects the checks and
// runs `onus lock <sprint> --redo`; no sentence says to delete LOCK.json.
import { fail, flat, sentences } from "./skill.mjs";

const FILE = "skills/onus/SKILL.md", text = flat(FILE);
const step = /\*\*Confirm \(when asked\)\.\*\*(.*?)(?=\d\. \*\*Work\.\*\*)/.exec(text)?.[1] ?? fail(`${FILE}: no step "Confirm (when asked)" before "Work"`);
if (!/`onus lock <sprint> --redo[^`]*`/.test(step)) fail(`${FILE}: the step "Confirm" does not name \`onus lock <sprint> --redo\``);
if (!/chang/i.test(step) || !/correct/i.test(step)) fail(`${FILE}: the step "Confirm" does not say: a change from the person, correct the checks, then --redo`);
const bad = sentences(FILE).find((s) => /delet|remov|\brm\b/i.test(s) && /LOCK\.json/.test(s));
if (bad) fail(`${FILE}: a sentence still says to delete LOCK.json: ${bad.trim()}`);
console.log("The onus skill says: for a change the person asks for, correct the checks and run onus lock <sprint> --redo; it does not say to delete LOCK.json.");

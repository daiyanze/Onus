// The auto skill: workers run in the background; the orchestrator polls their output files and does not block on one worker.
import { flat, need } from "./skill.mjs";

const FILE = "skills/auto/SKILL.md", text = flat(FILE);
need(FILE, text, "a background start (run_in_background or &)", /run_in_background|`&`/);
need(FILE, text, "to poll or wait on the output file", /(poll|read|check)[^.]*output file/i);
need(FILE, text, "not to block on one worker", /(do not|never) (block|wait) (on|for) one worker/i);
console.log("The auto skill starts workers in the background and polls their output files, with no block on one worker.");

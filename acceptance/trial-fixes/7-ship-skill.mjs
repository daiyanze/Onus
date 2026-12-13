// The ship skill, step 2, names the limits of onus report --check: one line for each slot, at most 120 characters
// (80 with CJK), at most 3 items in a list, at most 15 lines that the agent writes.
import { flat, need, part } from "./skill.mjs";

const FILE = "skills/ship/SKILL.md", step = part(FILE, flat(FILE), /## 2\. The report/, /## 3\./);
need(FILE, step, "in step 2 one line for each slot", /one line (for|of) each slot|each slot[^.]*one line/i);
need(FILE, step, "in step 2 at most 120 characters, 80 with CJK", /120 characters/, /80[^.]*CJK|CJK[^.]*80/);
need(FILE, step, "in step 2 at most 3 items in a list", /3 items/);
need(FILE, step, "in step 2 at most 15 lines that you write", /15 lines/);
console.log("The ship skill, step 2, names the limits of --check: one line a slot, 120 characters (80 CJK), 3 items, 15 lines.");

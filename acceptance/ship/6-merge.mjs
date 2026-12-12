// Merge: each required status green and no conflict; to sprint/<epic> and to the base branch too, because the person
// agreed to merge when green; not when the person said to wait; never with a red or missing required status; never
// bypass a ruleset.
import { need } from "./skill.mjs";

need("to merge when each required status is green", /each required status is green/i);
need("no conflict", /no conflict/i);
need("to merge to the base branch too, because the person agreed", /base branch too/i, /person agreed/i);
need("not when the person said to wait", /said to wait/i);
need("never to merge with a red or missing required status", /never merge[^.]*red or missing required status/i);
need("never to bypass a ruleset", /never bypass a ruleset/i);
console.log("The ship skill merges only with each required status green and no conflict, unless told to wait, and never bypasses a ruleset.");

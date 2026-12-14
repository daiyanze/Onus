// The person starts interrogate (/interrogate) for an independent review of a sprint diff, usually after verify and before the PR;
// ship and auto do not run it; docs-only or under 50 changed lines is advice (little value), not an automatic skip.
import { read, flat, need, fail, SKILL } from "./doc.mjs";

const t = flat(read(SKILL));
need(SKILL, t, "that the checks and the code share blind spots", /blind spot/i);
need(SKILL, t, "that the person starts it with /interrogate", /person (starts|runs) it[^.]*\/interrogate/i);
need(SKILL, t, "an independent review, usually after onus verify passes and before the PR", /independent review/i, /after `?onus verify[^.]*pass[^.]*before the PR/i);
need(SKILL, t, "that ship and auto do not run it", /ship and auto do not run it/i);
need(SKILL, t, "little value for docs-only or under 50 changed lines", /little value[^.]*doc[^.]*50 changed lines/i);
if (/once (per|for each|a) sprint/i.test(t)) fail(`${SKILL} still says it runs once per sprint`);
console.log("The person starts interrogate for an independent review; ship and auto do not run it; small diffs are advice.");

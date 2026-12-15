// The onus skill: a conflict between two requirements is only a guess until the work proves it. The agent locks the literal
// checks of both, tries to make every check pass (the pair too) with a reading that meets both as written (each example of
// the request included), and blocks only when the work cannot make both checks of the pair pass and one input gets two
// different results.
import { fail, skill } from "./skill.mjs";

const t = skill("onus");
const need = (what, re) => { if (!re.test(t)) fail(`the onus skill does not say: ${what}`); };
need("a conflict is only a guess until the work proves it", /conflict[^.]*(?:only )?a guess[^.]*until the work proves it/i);
need("try to make every check pass, the pair too", /try to make every check pass[^.]*the pair too/i);
need("look for a reading that meets both requirements as written, each example of the request included", /a reading that meets both requirements as written[^.]*each example (?:in|of) the request included/i);
need("block only when the work cannot make both checks of the pair pass", /block only when the work cannot make both checks of the pair pass/i);
need("one input where the two requirements ask for two different results", /one input where the two requirements ask for two different results/i);
console.log("The onus skill blocks on a conflict only when the work cannot make both literal checks pass for one input.");

// The checks skill: where it asks for the COVERAGE.md conflict line, it says that the line is a guess to test, not a
// decision, and that a conflict is only a guess until the work proves it.
import { fail, skill } from "./skill.mjs";

const t = skill("checks");
const at = t.indexOf("`- conflict: R<a> vs R<b>: <the input where they disagree>`");
if (at < 0) fail("the checks skill does not give the conflict line of COVERAGE.md");
const para = t.slice(Math.max(0, t.lastIndexOf("## ", at)), t.indexOf("## ", at) < 0 ? undefined : t.indexOf("## ", at));
if (!/guess to test,? not a decision/i.test(para)) fail("the checks skill does not say, where it asks for the conflict line, that the line is a guess to test, not a decision");
if (!/(?:only )?a guess until the work proves it/i.test(para)) fail("the checks skill does not say, where it asks for the conflict line, that a conflict is a guess until the work proves it");
if (!/one input where the two requirements ask for two different results/i.test(para)) fail("the checks skill does not say that the conflict line names one input where the two requirements ask for two different results");
console.log("The checks skill calls the COVERAGE.md conflict line a guess to test, not a decision.");

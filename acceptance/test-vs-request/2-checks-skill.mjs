// The checks skill, where it lists conflicts (the section with the COVERAGE.md conflict line): a project test that asserts
// what a requirement forbids is not a conflict; correct that test to the request's words, name the test and the requirement
// in the report, and do not stop on it. Only two requirements of the request itself can conflict.
import { fail, skill } from "./skill.mjs";
import { rule } from "./rule.mjs";

const t = skill("checks");
const at = t.indexOf("`- conflict: R<a> vs R<b>: <the input where they disagree>`");
if (at < 0) fail("the checks skill does not give the conflict line of COVERAGE.md");
const from = t.lastIndexOf("## ", at), to = t.indexOf("## ", at);
rule(t.slice(Math.max(0, from), to < 0 ? undefined : to), "the checks skill, where it lists conflicts,");
console.log("The checks skill, where it lists conflicts, corrects a project test that asserts what a requirement forbids.");

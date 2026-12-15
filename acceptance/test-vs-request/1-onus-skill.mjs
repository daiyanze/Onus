// The onus skill, step 7: a project test that asserts what a requirement forbids is not a conflict; correct that test to the
// request's words, name the test and the requirement in the report, and do not stop on it. Only two requirements of the
// request itself can conflict.
import { fail, skill } from "./skill.mjs";
import { rule } from "./rule.mjs";

const t = skill("onus");
const from = t.indexOf("7. **A wrong check.**"), to = t.indexOf("8. **Deliver.**");
if (from < 0 || to < from) fail("the onus skill has no step 7 (A wrong check) before step 8 (Deliver)");
rule(t.slice(from, to), "step 7 of the onus skill");
console.log("Step 7 of the onus skill corrects a project test that asserts what a requirement forbids, and does not stop on it.");

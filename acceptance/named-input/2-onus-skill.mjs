// The onus skill, step 7, in one sentence: a requirement that names an input decides that input over one that covers it only
// in general words ('every', 'all', 'any'); that pair is a resolved: line, and the agent follows the specific requirement.
import { fail, flat, raw } from "./skill.mjs";

const t = flat(raw("onus"));
const from = t.indexOf("7. **A wrong check.**"), to = t.indexOf("8. **Deliver.**");
if (from < 0 || to < from) fail("the onus skill has no step 7 (A wrong check) before step 8 (Deliver)");
const pieces = [
  /a requirement that names an input/i,
  /decides that input over (?:one|a requirement) that covers it only in general words/i,
  /'every', 'all', 'any'/i,
  /`resolved:`/,
  /follow the specific requirement/i,
];
const one = t.slice(from, to).split(/(?<=\.)\s+(?=[A-Z`])/).find((s) => pieces.every((re) => re.test(s)));
if (!one) fail("step 7 of the onus skill has no sentence that says: a requirement that names an input decides that input over one that covers it only in general words ('every', 'all', 'any'): a `resolved:` line, follow the specific requirement");
console.log("Step 7 of the onus skill resolves a named input over general words in one sentence.");

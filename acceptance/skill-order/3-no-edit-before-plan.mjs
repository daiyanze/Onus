// level: structure
// Before step 1 the skill holds the rule: before the plan commit, the lead changes, stages or commits no file outside
// acceptance/<sprint>/ (the workflow file of step 2 excepted), not even to try a fix. One paragraph there must name
// acceptance/<sprint>/, the plan commit (or the lock), a negation, a change or edit, staging, a commit, the workflow
// file, and a try (try, attempt, experiment). "Do every step, in order" alone does not pass.
import { before1, fail, NOT, paras, readSkill } from "./lib.mjs";

const ps = paras(before1(readSkill()));
const need = {
  "acceptance/<sprint>/": /acceptance\/<sprint>\/?/,
  "the plan commit or the lock": /\bplan commit\b|\block\b/i,
  "a negation": NOT,
  "a change or edit": /\b(chang|edit|modif|touch|writ)\w*/i,
  "staging": /\bstag(e|es|ed|ing)\b|git add\b/i,
  "a commit": /\bcommit/i,
  "the workflow file": /\bworkflow\b/i,
  "a try at a fix": /\b(try|tries|trying|attempt\w*|experiment\w*|test(ing)? a fix|trial)\b/i,
};
const score = (p) => Object.entries(need).filter(([, re]) => re.test(p)).map(([k]) => k);
const best = ps.map((p) => ({ p, has: score(p) })).sort((a, b) => b.has.length - a.has.length)[0];
const lacks = Object.keys(need).filter((k) => !best?.has.includes(k));
if (lacks.length) fail(`before step 1 no paragraph of the skill forbids changing, staging or committing a file outside acceptance/<sprint>/ before the plan commit; the closest lacks: ${lacks.join("; ")}`);
console.log("Before step 1 the skill forbids changing, staging or committing any file outside acceptance/<sprint>/ and the workflow file before the plan commit, even to try a fix.");

// Helper for the checks of test-vs-request: the rule on a project test that asserts what a requirement forbids, checked in one part of a skill.
import { fail } from "./skill.mjs";

/** Fail unless `part` (the text of `where`) gives each piece of the rule. */
export function rule(part, where) {
  const need = (what, re) => { if (!re.test(part)) fail(`${where} does not say: ${what}`); };
  need("a project test that asserts what a requirement forbids is not a conflict", /a project test that asserts what a requirement forbids is not a conflict/i);
  need("correct that test to the request's words", /correct (?:that|the) test to the request's words/i);
  need("name the test and the requirement in the report", /name the test and the requirement in the report/i);
  need("do not stop on it", /do not stop on it/i);
  need("only two requirements of the request itself can conflict", /only two requirements of the request itself can conflict/i);
}

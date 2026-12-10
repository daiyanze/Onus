// level: structure
// Criterion: item 1, `onus brief <sprint>`, the page of one request, made from
// facts only, no model writes a line; the four forms of the result, word for
// word; the four forms shown in a fixture repository.
import { fail, find, flat, ok, part, sections } from "./lib.mjs";

const p = part();
const r = find(sections(p), [
  ["`onus brief <sprint>`", /onus brief <sprint>/i],
  ["the page of one request", /\brequest\b/i],
  ["facts only", /\bfacts?\b/i],
  ["no model writes a line", /\bno model\b|\bmodel\b[^.]*\b(no|not|never)\b|\b(no|not|never)\b[^.]*\bmodel\b/i],
  ["a fixture repository", /\bfixture/i],
]);
if (r.missing.length) fail(`no item of revision 13 gives the page of one request; it lacks: ${r.missing.join("; ")}`);
const f = flat(p).toLowerCase();
const forms = [
  ["passed, safe to merge", /passed, safe to merge/],
  ["passed, look at N things first", /passed, look at <?n>? things first/],
  ["blocked, the owner decides", /blocked, the owner decides/],
  ["tamper, do not merge", /tamper, do not merge/],
];
const lack = forms.filter(([, re]) => !re.test(f)).map(([n]) => `"${n}"`);
if (lack.length) fail(`revision 13 lacks the form(s) of the result: ${lack.join(", ")}`);
ok("Revision 13 gives `onus brief <sprint>` as a page made from facts with no model line, with the four result forms, shown in a fixture repository.");

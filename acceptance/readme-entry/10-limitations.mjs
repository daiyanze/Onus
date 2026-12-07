// level: structure
// Criterion 10, in README.md and README.zh-CN.md: the section "Limitations" (in README.zh-CN.md, the section at the
// same place). A text check with wide patterns; a unit is a paragraph, a list item or a table row.
// - The checks may not cover the whole request: a unit with "check" and "cover" (检查 with 覆盖 or 涵盖).
// - The same model can write the checks and the code: a unit with "same model" (同一 or 相同 or 同样, with 模型).
// - Onus costs extra tokens: a unit with "token" (token, 令牌 or 词元).
// The check cannot read that each sentence says the limit plainly.
import { EN, ZH, fail, layout, ok, units } from "./lib.mjs";

const NAME = "Limitations";
const L = layout("there is no list of limits", NAME);
const WANT = {
  en: [["the checks may not cover the whole request", (x) => /\bchecks?\b/i.test(x) && /\bcover/i.test(x)], ["the same model can write the checks and the code", (x) => /\bsame (\w+\s+)?models?\b/i.test(x)], ["Onus costs extra tokens", (x) => /\btokens?\b/i.test(x)]],
  zh: [["the checks may not cover the whole request (检查, 覆盖)", (x) => /检查/.test(x) && /覆盖|涵盖/.test(x)], ["the same model can write the checks and the code (同一/相同, 模型)", (x) => /(同一|相同|同样|同)[^。]{0,6}模型/.test(x)], ["Onus costs extra tokens (token)", (x) => /tokens?|令牌|词元/i.test(x)]],
};
const problems = [];
for (const [file, key] of [[EN, "en"], [ZH, "zh"]]) {
  const s = L[key][NAME];
  const u = units(s.body);
  for (const [what, test] of WANT[key]) if (!u.some(test)) problems.push(`${file}, "${s.heading}": it does not say that ${what}`);
}
if (problems.length) fail(problems.join("; "));
ok('"Limitations" of each README says that the checks may not cover the whole request, that the same model can write the checks and the code, and that Onus costs extra tokens');

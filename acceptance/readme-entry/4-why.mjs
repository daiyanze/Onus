// level: structure
// Criterion 4: the section "Why Onus?" of README.md. A text check, with wide patterns; a unit is a paragraph, a
// list item or a table row.
// - A unit on a coding agent that judges its own work ("its own work", "itself", "self-..." with judge, grade,
//   assess, evaluate, review, report, decide or "done").
// - A unit on an agent that writes its own tests ("test" with "its own", "their own", "itself" or "the same agent").
// - A unit on the autonomous modes of a runtime, which names Claude Code ("autonom...").
// - A unit on skill packs for tests and code review ("skill pack", with "test" and "review").
// - The section says that Onus works beside these (beside, alongside, together with, along with, next to, on top
//   of, complement) and does not replace them (not/never ... replace, "no replacement", "instead of").
// - No claim that another tool cannot do the same: no "only Onus", "no other", "nothing else", "unique",
//   "the only tool/one/way/product", and no unit where a tool, pack, runtime, mode, plugin, product, framework or
//   Claude Code "cannot" (can't, is unable to, is incapable).
// In README.zh-CN.md, the section at the same place has the same count of units (it says each thing), and none of
// 只有 Onus, 唯一, 独一无二, 别的工具都, 其他工具都, 没有其他, 没有别的.
// The check cannot read that each difference is true or well said.
import { EN, ZH, fail, layout, ok, units } from "./lib.mjs";

const NAME = "Why Onus?";
const L = layout("there is no comparison", NAME);
const u = units(L.en[NAME].body);
const all = u.join("\n");
const WANT = [
  ["a coding agent that judges its own work", (x) => /\b(its|their) own (work|result|output|code)|\bitself\b|\bthemselves\b|\bself-/i.test(x) && /judg|grad|assess|evaluat|review|report|decid|done\b/i.test(x)],
  ["an agent that writes its own tests", (x) => /\btests?\b/i.test(x) && /\b(its|their) own\b|\bitself\b|\bthe same agent\b/i.test(x)],
  ["the autonomous modes of a runtime such as Claude Code", (x) => /autonom/i.test(x) && /Claude Code/.test(x)],
  ["skill packs for tests and code review", (x) => /skills?[\s-]+packs?|packs? of skills/i.test(x) && /\btest/i.test(x) && /review/i.test(x)],
];
const problems = [];
for (const [what, test] of WANT) if (!u.some(test)) problems.push(`no paragraph, list item or table row on ${what}`);
if (!/\b(beside|alongside|together with|along with|next to|on top of|complement\w*)\b/i.test(all)) problems.push("it does not say that Onus works beside these (beside, alongside, together with, along with, next to, on top of)");
if (!/\b(not|never|n't)\s+(\w+\s+){0,3}replac|\bno replacement\b|\binstead of\b|\brather than replac/i.test(all)) problems.push("it does not say that Onus does not replace these");
const ONLY = /\bonly Onus\b|\bno other\b|\bnothing else\b|\bunique(ly)?\b|\bthe only (tool|one|way|product)\b/i;
const CANNOT = /\b(tools?|packs?|runtimes?|modes?|plugins?|products?|frameworks?|Claude Code)\b[^.\n]{0,60}\b(cannot|can't|can not|unable to|incapable)\b/i;
const bad = u.find((x) => ONLY.test(x) || CANNOT.test(x));
if (bad) problems.push(`it says that another tool cannot do the same: ${JSON.stringify(bad.slice(0, 120))}`);
const z = units(L.zh[NAME].body);
if (z.length !== u.length) problems.push(`${ZH}, "${L.zh[NAME].heading}": ${z.length} paragraphs, list items and table rows; ${EN} has ${u.length}`);
const badZh = z.find((x) => /只有\s*Onus|唯一|独一无二|(别的|其他|其它)工具都|没有(其他|其它|别的)/.test(x));
if (badZh) problems.push(`${ZH} says that another tool cannot do the same: ${JSON.stringify(badZh.slice(0, 80))}`);
if (problems.length) fail(`"${NAME}": ${problems.join("; ")}`);
ok(`"Why Onus?" has a part on each of ${WANT.map((w) => w[0]).join("; ")}; it says that Onus works beside these and does not replace them; no claim that another tool cannot do the same (${u.length} units in each README)`);

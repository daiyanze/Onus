// level: structure
// Criterion 2.
// - README.md has the "## " sections "See it in action", "Why Onus?", "Quick start", "How it works", "What to use
//   it for", "Evidence", "Supported agents", "Limitations", "Documentation": each one time, in this order (an emoji
//   before the name and the case do not count). Another "## " section may be there.
// - README.zh-CN.md has the same count of "## " sections, each heading in Chinese (one Han character or more), and
//   the section at each place holds the same parts as the section of README.md at that place: the same count of
//   fenced blocks, of tables and of links. So the order is the same.
// - README.md has 220 lines at most.
// The check cannot read that a Chinese heading means the same as the English one.
import { EN, NAMES, ZH, fail, fences, han, links, name, ok, read, resolve, sections, tables } from "./lib.mjs";

const problems = [];
const text = read(EN), en = sections(text), zh = sections(read(ZH));
const at = NAMES.map((n) => en.filter((s) => name(s.heading) === name(n)));
const missing = NAMES.filter((_, k) => at[k].length === 0);
if (missing.length) problems.push(`${EN} has no section ${missing.map((n) => `"${n}"`).join(", ")} (its "## " headings: ${en.map((s) => s.heading).join(" | ") || "none"})`);
else {
  const twice = NAMES.filter((_, k) => at[k].length > 1);
  if (twice.length) problems.push(`${EN} has the section "${twice[0]}" more than one time`);
  const order = at.map((a) => a[0].k);
  const bad = order.findIndex((k, j) => j && k < order[j - 1]);
  if (bad > 0) problems.push(`${EN}: "${NAMES[bad]}" is before "${NAMES[bad - 1]}"; the order is ${NAMES.join(", ")}`);
}
const n = text.replace(/\n+$/, "").split("\n").length;
if (n > 220) problems.push(`${EN} has ${n} lines, more than 220`);

if (zh.length !== en.length) problems.push(`${ZH} has ${zh.length} "## " sections and ${EN} has ${en.length}`);
else {
  const latin = zh.filter((s) => han(s.heading) === 0);
  if (latin.length) problems.push(`${ZH}: the heading${latin.length > 1 ? "s" : ""} ${latin.map((s) => `"${s.heading}"`).join(", ")} ${latin.length > 1 ? "are" : "is"} not in Chinese`);
  const parts = (file, s) => {
    const ls = links(s.body).map((l) => resolve(file, l.target)).filter((r) => !(r.kind === "file" && (r.path === EN || r.path === ZH) && !r.anchor));
    return `${fences(s.body).length} fenced blocks, ${tables(s.body).length} tables, ${ls.length} links`;
  };
  for (const s of en) {
    const a = parts(EN, s), b = parts(ZH, zh[s.k]);
    if (a !== b) problems.push(`section ${s.k + 1}: "${s.heading}" has ${a}, and "${zh[s.k].heading}" of ${ZH} has ${b}`);
  }
}
if (problems.length) fail(problems.join("; "));
ok(`README.md has the ${NAMES.length} sections in order (${NAMES.join(", ")}) in ${n} lines (220 at most); README.zh-CN.md has the same ${zh.length} sections in Chinese, each with the same parts at the same place`);

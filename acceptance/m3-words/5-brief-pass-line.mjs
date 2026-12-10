// level: structure
// Criterion: the author's brief in SKILL.md (the text the lead gives the author word for word) says the line that a
// check prints when it passes says the behaviour, in one plain sentence. The brief keeps acceptance/<sprint>/ and
// COVERAGE.md (true before the work). SKILL.md stays at 80 lines at most. Read at the end of the sprint (span()).
import { SKILL, fail, find, fixture, items, ok, quote, read, section, span } from "./lib.mjs";

const { text, n } = read(span(), SKILL);
const brief = section(text, "The author's brief");
if (!brief) fixture(`${SKILL} has no section "## The author's brief"`);
if (!/acceptance\/<sprint>\//.test(brief) || !/COVERAGE\.md/.test(brief)) fail(`the author's brief in ${SKILL} no longer names acceptance/<sprint>/ and COVERAGE.md`);
const r = find(items(brief), [
  ["when the check passes", /\bpass(es|ed|ing)?\b|\bexit 0\b|\bsucceed/i],
  ["the line it prints", /\bprint|\bline\b/i],
  ["says the behaviour", /\bbehaviou?rs?\b/i],
  ["plain", /\bplain\b/i],
  ["one sentence", /\bsentence\b/i],
]);
if (r.missing.length) fail(`no item of the author's brief in ${SKILL} says the pass line says the behaviour in one plain sentence; the closest lacks: ${r.missing.join("; ")}`);
ok(`The author's brief in ${SKILL} (${n} lines) says the line a check prints when it passes says the behaviour in one plain sentence: "${quote(r.unit)}"`);

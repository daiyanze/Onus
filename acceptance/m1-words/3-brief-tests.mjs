// level: structure
// Criterion: the author's brief in skills/onus/SKILL.md (the text the lead
// gives the author word for word) says a check does not run the whole test
// command of the project, and that `--tests` (of `onus lock`) runs it. The
// brief keeps acceptance/<sprint>/ and COVERAGE.md, and SKILL.md stays at 80
// lines at most (both true before the work, folded in).
import { NEG, SKILL, fail, find, fixture, items, ok, section, skill } from "./lib.mjs";

const { text, n } = skill();
const brief = section(text, "The author's brief");
if (!brief) fixture(`${SKILL} has no section "## The author's brief"`);
if (!/acceptance\/<sprint>\//.test(brief) || !/COVERAGE\.md/.test(brief)) fail(`the author's brief in ${SKILL} no longer names acceptance/<sprint>/ and COVERAGE.md`);
const units = items(brief).filter((u) => /^[-*+]\s/.test(u));
const r = find(units, [
  ["a check", /\bchecks?\b/i],
  ["does not run", NEG],
  ["the whole test command of the project", /\b(test command|test suite|tests of the project|project'?s tests|npm test)\b/i],
  ["--tests runs it", /--tests\b/],
]);
if (r.missing.length) fail(`no item of the author's brief in ${SKILL} says a check does not run the whole test command and --tests runs it; the closest lacks: ${r.missing.join("; ")}`);
ok(`the author's brief in ${SKILL} (${n} lines, 80 at most) says a check does not run the whole test command; --tests runs it: "${r.unit.slice(0, 90)}..."`);

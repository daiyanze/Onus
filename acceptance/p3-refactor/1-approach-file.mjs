// Criterion 1: `skills/onus/approaches/refactor.md` has the five parts of
// an approach (`When`, `Steps`, `Proof`, `Do not`, `Source`) and 60 lines
// at most, and `onus workflow` accepts it. Proved on the real surface:
// `onus workflow skills/onus/approaches/refactor.md` ends with exit 0 and
// says it judged an approach; the file has each of the five headings one
// time, in that order, and 60 lines at most; and in a temporary project
// with no approach of its own, `onus lock s --approach refactor` finds the
// shipped file and writes the approach to LOCK.json.
import { FILE, ROOT, check, count, fail, failsUntil, fixture, locks, onus, project, shipped, short } from "./lib.mjs";

const PARTS = ["When", "Steps", "Proof", "Do not", "Source"];

check(() => {
  const before = onus(ROOT, "workflow", "skills/onus/approaches/text-to-checks.md");
  if (before.code !== 0) fixture(`onus workflow on the shipped text-to-checks.md gave ${short(before)}, not exit 0`);
  const text = shipped();
  const rows = text.split("\n").map((r) => r.trim());
  const at = PARTS.map((name) => {
    const found = rows.flatMap((r, i) => (r === `## ${name}` ? [i] : []));
    if (found.length !== 1) fail(`${FILE} has the heading \`## ${name}\` ${found.length} times; wanted 1`);
    return found[0];
  });
  if (at.some((n, i) => i > 0 && n < at[i - 1])) fail(`${FILE} does not have its parts in the order ${PARTS.join(", ")}`);
  if (count(text) > 60) fail(`${FILE} has ${count(text)} lines; 60 at most`);
  const r = onus(ROOT, "workflow", FILE);
  if (r.code !== 0) fail(`wanted exit 0 from \`onus workflow ${FILE}\`, got ${short(r)}`);
  if (!/approach/.test(r.text)) fail(`\`onus workflow ${FILE}\` did not judge the file as an approach: ${short(r)}`);
  const p = project({}, { local: false });
  p.sprint({ "1-new.sh": failsUntil("done.txt") });
  const lock = locks(p, "a project with no approach of its own, and the shipped refactor.md", "--approach", "refactor");
  if (lock.approach !== "refactor") fail(`LOCK.json has the approach ${JSON.stringify(lock.approach)}; wanted "refactor"`);
  return `${FILE} has the five parts in order and ${count(text)} lines (60 at most); onus workflow accepts it as an approach (exit 0); onus lock --approach refactor finds it from a project with no approach of its own`;
});

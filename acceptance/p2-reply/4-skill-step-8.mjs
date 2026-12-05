// Criterion 4: step 8 of skills/onus/SKILL.md reports with the Reply part of
// the workflow: the text of step 8 names `Reply`, and it no longer gives its
// own size of the report ("two lines"), which the Reply part now holds. A
// text check: it reads the skill, it does not see an agent report
// (COVERAGE.md).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, check, fail, fixture } from "./lib.mjs";

const FILE = "skills/onus/SKILL.md";
check(() => {
  if (!existsSync(join(ROOT, FILE))) fixture(`${FILE} is missing`);
  const rows = readFileSync(join(ROOT, FILE), "utf8").split("\n");
  const at = rows.findIndex((l) => /^8[.)]\s/.test(l));
  if (at < 0) fixture(`${FILE} has no step 8`);
  let end = at + 1;
  while (end < rows.length && /^\s+\S/.test(rows[end])) end++;
  const step = rows.slice(at, end).join(" ").replace(/\s+/g, " ");
  if (!/\breport/i.test(step)) fail(`step 8 of ${FILE} does not say how to report: "${step}"`);
  if (!/\bReply\b/.test(step)) fail(`step 8 of ${FILE} does not name the Reply part of the workflow: "${step}"`);
  if (/\btwo lines\b|\b2 lines\b/i.test(step)) fail(`step 8 of ${FILE} still says to report in two lines; the Reply part of the workflow gives the lines: "${step}"`);
  return `step 8 of ${FILE} reports with the Reply part of the workflow, and gives no size of its own for the report (${end - at} lines of text)`;
});

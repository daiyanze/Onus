// Criterion 3, the skill: skills/onus/SKILL.md names the workflow `bugfix`,
// so that the writer can take it, and is 80 lines at most. The size holds
// before the work too (80 lines): it is a step here that must stay true.
import { broken, check, fail, fileLines } from "./lib.mjs";

const rel = "skills/onus/SKILL.md";

check(() => {
  const lines = fileLines(rel);
  if (!lines) broken(`${rel} is missing; it was there before the work`);
  if (!/\bbugfix\b/.test(lines.join("\n"))) fail(`${rel} does not name the workflow bugfix`);
  if (lines.length > 80) fail(`${rel} has ${lines.length} lines; 80 at most`);
  return `${rel} names the workflow bugfix and has ${lines.length} lines (80 at most)`;
});

// Criterion 3, the skill: skills/onus/SKILL.md names the workflow `examine`.
// Folded in, true today and must stay true: SKILL.md is 80 lines at most.
import { check, fail, read } from "./lib.mjs";

check(() => {
  const rel = "skills/onus/SKILL.md";
  const { text, lines } = read(rel);
  if (lines.length > 80) fail(`${rel} has ${lines.length} lines; 80 at most`);
  if (!/(?<![\w-])examine\b/i.test(text)) fail(`${rel} does not name the workflow \`examine\``);
  return `${rel} names the workflow examine, in ${lines.length} lines (80 at most)`;
});

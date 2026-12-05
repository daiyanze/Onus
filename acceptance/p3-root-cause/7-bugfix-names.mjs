// Criterion 7: skills/onus/workflows/bugfix.md names the approach
// root-cause, in a paragraph or a list item that calls it an approach. The
// file stays at 40 lines at most, and `onus workflow` still accepts it
// (exit 0).
import { NAME, ROOT, check, fail, fixture, flat, lines, onus, read, short } from "./lib.mjs";

const FILE = "skills/onus/workflows/bugfix.md";

check(() => {
  const text = read(FILE);
  if (text === null) fixture(`${FILE} is missing`);
  const blocks = text.split(/\n\s*\n|\n(?=\s*(?:[-*]|\d+[.)])\s)/).map(flat);
  const named = blocks.filter((b) => new RegExp(`(^|[^\\w-])${NAME}([^\\w-]|$)`).test(b));
  if (!named.length) fail(`${FILE} does not name the approach ${NAME}`);
  if (!named.some((b) => /\bapproach(es)?\b/.test(b))) fail(`${FILE} has the word ${NAME}, but not as an approach: "${named[0]}"`);
  if (lines(text) > 40) fail(`${FILE} has ${lines(text)} lines; 40 at most`);
  const r = onus(ROOT, "workflow", FILE);
  if (r.code !== 0) fail(`wanted exit 0 from \`onus workflow ${FILE}\`, got ${short(r)}`);
  return `${FILE} names the approach ${NAME} ("${named.find((b) => /\bapproach(es)?\b/.test(b))}"), has ${lines(text)} lines (40 at most), and \`onus workflow\` accepts it (exit 0)`;
});

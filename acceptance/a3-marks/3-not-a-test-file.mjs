// Done when: the same marks in a file that is not a test file are not tamper.
// This holds today, because verify does not read the marks yet. So this check
// also asks for the new behaviour: the same lines, added to a test file in the
// same commit, are tamper, and the message does not name the other files.
import { PLAIN, TEST, broken, check, fail, naming, planned, wantTamper } from "./lib.mjs";

const MARKS = 'it.skip("adds one", () => {});\nit.only("adds two", () => {});\nit.todo("adds three");\n';
// Paths that the core's TEST_FILE does not match.
const OTHER = { "src/app.js": "export const app = 1;\n", "docs/guide.md": "# Guide\n" };
const FILES = { [TEST]: PLAIN, ...OTHER };
const marked = Object.fromEntries(Object.entries(OTHER).map(([file, text]) => [file, text + MARKS]));

check(() => {
  // Stays true: the marks come into files that are not test files.
  const f = planned(FILES);
  f.change(marked);
  const other = f.verify();

  // New: the same lines in the test file too.
  const g = planned(FILES);
  g.change({ ...marked, [TEST]: PLAIN + MARKS });
  const both = g.verify();
  if (both.code !== 2 && other.code !== 0) broken(`verify does not read marks, and did not pass: ${other.shown}`);
  wantTamper(both, TEST, null, `.skip, .only and .todo lines added to ${TEST} and to ${Object.keys(OTHER).join(", ")} after the plan commit`);
  for (const file of Object.keys(OTHER)) if (naming(both, file).length) fail(`${file} is not a test file, and the tamper message names it: ${naming(both, file).join(" | ")}`);

  if (other.code !== 0) fail(`.skip, .only and .todo lines added to ${Object.keys(OTHER).join(" and ")}, which are not test files: wanted pass (exit 0), got ${other.shown}`);
  return `.skip, .only and .todo lines added to ${Object.keys(OTHER).join(" and ")} are not tamper (exit 0); the same lines added to ${TEST} too are tamper, and only ${TEST} is named`;
});

// Done when: a mark that was in the file at the plan commit is not tamper; a
// new test with no mark is not tamper.
// Both hold today, because verify does not read the marks yet. So this check
// also asks for the new behaviour in the same file: one more `.skip` line,
// added after the plan commit, is tamper. The two steps must stay true then.
import { TEST, broken, check, fail, planned, wantTamper } from "./lib.mjs";

const OLD = [
  'import { it } from "node:test";',
  'it("adds one", () => {});',
  'it.skip("adds two", () => {});',
  'it.only("adds three", () => {});',
  'it.todo("adds four");',
  "",
].join("\n");
// New tests with no mark. The words skip, only and todo in a title are not marks.
const NEW = `${OLD}it("adds five", () => {});\nit("skips only the todo items", () => {});\n`;

check(() => {
  // Stays true: the marks of the plan commit, in a file that did not change.
  const f = planned({ [TEST]: OLD });
  const old = f.verify();
  // Stays true: new tests with no mark, in the file that has the old marks.
  f.change({ [TEST]: NEW });
  const added = f.verify();

  // New: in the same file, one more line with a mark is tamper.
  const g = planned({ [TEST]: OLD });
  g.change({ [TEST]: `${OLD}it.skip("adds five", () => {});\n` });
  const more = g.verify();
  if (more.code !== 2 && (old.code !== 0 || added.code !== 0)) broken(`verify does not read marks, and did not pass: ${old.code !== 0 ? old.shown : added.shown}`);
  wantTamper(more, TEST, /skip/i, `${TEST} had .skip, .only and .todo at the plan commit, and a new line it.skip("adds five") after it`);

  if (old.code !== 0) fail(`${TEST} has .skip, .only and .todo at the plan commit and did not change: wanted pass (exit 0), got ${old.shown}`);
  if (added.code !== 0) fail(`${TEST} has its marks of the plan commit and two new tests with no mark: wanted pass (exit 0), got ${added.shown}`);
  return `in ${TEST}, the .skip, .only and .todo of the plan commit are not tamper and new tests with no mark are not tamper (exit 0), while one more .skip line is tamper (exit 2)`;
});

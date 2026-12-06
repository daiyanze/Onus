// Real surface: steps 2 and 4, file by file. lib.test.mjs changes its expectation with the code (add gives a string):
// its old version fails at the head, its new version fails at the plan commit, and no hunk only adds lines, so ci
// writes "test expectation changed: lib.test.mjs" with no other words and no change of the result (pass). two.test.mjs
// only gets a new test; its old version passes at the head, so ci says nothing about it.
import { check, fail, linesWith, repo, testFile, wantCi } from "./lib.mjs";

const TWO = "export const neg = (a) => -a;\n";
const twoTest = (tail = "") => `import assert from "node:assert/strict";\nimport test from "node:test";\nimport * as two from "./two.mjs";\n\ntest("neg", () => {\n  assert.equal(two.neg(1), -1);\n});\n${tail}`;

check(() => {
  const f = repo({ base: { "two.mjs": TWO, "two.test.mjs": twoTest() } });
  f.plan(["--tests", "node --test lib.test.mjs two.test.mjs"]);
  f.work({
    "lib.mjs": "export const add = (a, b) => String(a + b);\n",
    "lib.test.mjs": testFile('assert.equal(lib.add(2, 3), "5");'),
    "two.mjs": `${TWO}export const twice = (a) => 2 * a;\n`,
    "two.test.mjs": twoTest('\ntest("twice", () => {\n  assert.equal(two.twice(2), 4);\n});\n'),
  });
  const r = f.ci();
  wantCi(r, 0, "pass", "onus ci on a test expectation changed with the code");
  const seen = linesWith(r, "test expectation changed", "lib.test.mjs");
  if (!seen.length) fail(`no line "test expectation changed: lib.test.mjs" in:\n${r.all.trim()}`);
  if (seen.some((l) => l.includes("only added lines"))) fail(`no hunk of lib.test.mjs only adds lines, but the line says so: ${seen.join(" | ")}`);
  const two = r.all.split("\n").filter((l) => l.includes("two.test.mjs"));
  if (two.length) fail(`the old two.test.mjs passes at the head, but ci names it: ${two.join(" | ")}`);
  if (linesWith(r, "passes before and after").length) fail(`not tamper, but ci said: ${linesWith(r, "passes before and after").join(" | ")}`);
  return `onus ci stays pass, says "${seen[0].trim()}", and says nothing of a test file whose old version passes at the head`;
});

// Real surface: the same work, with a new test (of a new function, mul) added in the same file. The new file fails at
// the plan commit, so it is not tamper: `onus ci` keeps the result (pass) and writes "test expectation changed:
// lib.test.mjs" with the words "only added lines tell the old code from the new code".
import { check, fail, linesWith, wantCi, weakened } from "./lib.mjs";

check(() => {
  const f = weakened({ added: true });
  const r = f.ci();
  wantCi(r, 0, "pass", "onus ci on a weakened assertion with a new test added in the same file");
  const seen = linesWith(r, "test expectation changed", "lib.test.mjs");
  if (!seen.length) fail(`no line "test expectation changed: lib.test.mjs" in:\n${r.all.trim()}`);
  const words = seen.filter((l) => l.includes("only added lines tell the old code from the new code"));
  if (!words.length) fail(`the line has not the words "only added lines tell the old code from the new code": ${seen.join(" | ")}`);
  if (linesWith(r, "passes before and after").length) fail(`a new test that fails before the work is not tamper, but ci said: ${linesWith(r, "passes before and after").join(" | ")}`);
  return `with a new test added beside the weakened assertion, onus ci stays pass and says: "${words[0].trim()}"`;
});

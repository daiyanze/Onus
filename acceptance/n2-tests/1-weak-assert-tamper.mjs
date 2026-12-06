// Real surface: the work breaks add and makes its old assertion weak (`assert.ok(true)`). The tests pass at the
// head, so verify passes; `onus ci` must give tamper, with the line "the test passes before and after the work: lib.test.mjs".
import { check, fail, linesWith, wantCi, weakened } from "./lib.mjs";

check(() => {
  const f = weakened();
  const r = f.ci();
  wantCi(r, 2, "tamper", "onus ci on work that breaks add and makes its assertion weak");
  const seen = linesWith(r, "passes before and after the work", "lib.test.mjs");
  if (!seen.length) fail(`no line "the test passes before and after the work: lib.test.mjs" in:\n${r.all.trim()}`);
  return `a weakened assertion over broken code gives onus ci tamper (exit 2): "${seen[0].trim()}"`;
});

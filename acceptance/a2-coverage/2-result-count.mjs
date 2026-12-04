// The result line of `onus verify` (its last line on stdout) counts the lines
// of COVERAGE.md: `not covered` and `not verified` each, and only the lines
// with these marks. Two sprints with different counts.
import { HELLO, check, coverage, exits, repo, wantCounts } from "./lib.mjs";

const sentences = (n, word) => Array.from({ length: n }, (_, i) => `Sentence ${i + 1} about ${word}.`);

check(() => {
  const cases = [["s1", 3, 2], ["s2", 1, 4]].map(([sprint, c, v]) => {
    const f = repo();
    f.plan(sprint, { "1-hello.sh": HELLO }, coverage(sentences(c, "rows"), sentences(v, "the hosted gate")));
    f.work("hello\n");
    const r = f.onus("verify", sprint, "--base", "main");
    exits(r, 0, `sprint ${sprint}`);
    return [r, c, v];
  });
  for (const [r, c, v] of cases) wantCounts(r, c, v, "a sprint that passes");
  return "ok: the result line of onus verify counts the lines of COVERAGE.md: 3 not covered and 2 not verified for one sprint, 1 and 4 for another";
});

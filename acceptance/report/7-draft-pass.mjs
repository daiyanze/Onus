// onus report <sprint>, for pass and fail: "## <sprint>: <result>" (verify's result now), "<passed>/<total> checks · <runs> run(s) · <minutes> min"
// (runs and minutes as the caps count them: a state with no run yet counts as one more run), then What changed, What no check proves
// (the test and none lines of COVERAGE.md, copied; else "- none"), Choices, Next. The run log does not grow.
import { ago, draft, fail, lockSprint, verify, withRepo } from "./repo.mjs";
// Replaces 1-draft-pass.mjs: the facts say "1 run", not "1 runs" (sprint trial-fixes).

const COVERAGE = "# Coverage: p1\n\n- app.txt says hello | check 1-hello.sh\n- the old output stays | test test/app.test.mjs (npm test)\n- app.txt says world | check 2-world.sh\n- the tone of the words | none: a taste\n";
const tail = (copied, next = "<one sentence; none when pass>") => ["", "What changed: <one sentence>", "What no check proves:", ...copied, "Choices:", "- <choice>: <reason>", `Next: ${next}`];
const COPIED = ["- the old output stays | test test/app.test.mjs (npm test)", "- the tone of the words | none: a taste"];
const logIs = (r, n) => { if (r.log().length !== n) fail(`onus report changed the run log: ${r.log().length} lines, expected ${n}`); };

withRepo("onus/p1", (r) => {
  lockSprint(r, "p1", { coverage: COVERAGE });
  r.commit("plan: p1", ago(30));
  r.put("app.txt", "hello\n");
  verify(r, "p1", 1);
  r.put("app.txt", "hello world\n");
  verify(r, "p1", 0);
  draft(r, "p1", ["## p1: pass", "2/2 checks · 2 runs · 30 min", ...tail(COPIED)]);
  logIs(r, 2);
  r.put("app.txt", "bye\n");
  draft(r, "p1", ["## p1: fail", "0/2 checks · 3 runs · 30 min", ...tail(COPIED)]);
  draft(r, "p1", ["## p1: fail", "0/2 checks · 3 runs · 30 min", ...tail(COPIED)]);
  logIs(r, 2);
  if (r.get("acceptance/p1/BLOCKED.md") !== null) fail("onus report wrote BLOCKED.md");
});

withRepo("onus/p2", (r) => {
  lockSprint(r, "p2", { coverage: "- app.txt says hello | check 1-hello.sh\n- app.txt says world | check 2-world.sh\n" });
  r.commit("plan: p2");
  r.put("app.txt", "world\n");
  draft(r, "p2", ["## p2: fail", "1/2 checks · 1 run · 0 min", ...tail(["- none"])]);
  logIs(r, 0);
});

withRepo("onus/p3", (r) => {
  lockSprint(r, "p3");
  r.commit("plan: p3");
  r.put("app.txt", "hello world\n");
  verify(r, "p3", 0);
  draft(r, "p3", ["## p3: pass", "2/2 checks · 1 run · 0 min", ...tail(["- none"])]);
});

console.log("onus report prints the heading with verify's result, the facts, and the pass/fail sections with the copied COVERAGE lines; the run log does not grow.");

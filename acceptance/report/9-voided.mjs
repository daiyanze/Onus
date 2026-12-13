// onus report <sprint>: each voided check gets one script line under the facts, "voided <file>: <reason>"; the facts count the live checks.
import { draft, fail, lockSprint, verify, withRepo } from "./repo.mjs";
// Replaces 3-voided.mjs: the facts say "1 run", not "1 runs" (sprint trial-fixes).

withRepo("onus/v1", (r) => {
  lockSprint(r, "v1");
  r.commit("plan: v1");
  const v = r.onus(["void", "v1", "2-world.sh", "--reason", "the request never says world"]);
  if (v.code !== 0) fail(`void failed: ${v.out}${v.err}`);
  r.commit("void v1/2-world.sh");
  r.put("app.txt", "hello\n");
  verify(r, "v1", 0);
  draft(r, "v1", ["## v1: pass", "1/1 checks · 1 run · 0 min", "voided 2-world.sh: the request never says world", "", "What changed: <one sentence>", "What no check proves:", "- none", "Choices:", "- <choice>: <reason>", "Next: <one sentence; none when pass>"]);
});

console.log("onus report prints one line \"voided <file>: <reason>\" under the facts for each voided check.");

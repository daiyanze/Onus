// onus report prints more facts: the facts line ends with the size of the work (" · <n> file(s) +a -d", from the plan commit, without
// acceptance/ and .onus/), and "What the checks prove:" lists the last output line of each passing check and "- FAIL <file>" for each
// failing one: after What changed for pass and fail, after Needs you for capped and blocked.
import { draft, lockSprint, verify, withRepo } from "./repo.mjs";

const tail = (proves) => ["", "What changed: <one sentence>", "What the checks prove:", ...proves, "What no check proves:", "- none", "Choices:", "- <choice>: <reason>", "Next: <one sentence; none when pass>"];

withRepo("onus/p1", (r) => {
  lockSprint(r, "p1");
  r.commit("plan: p1");
  r.put("app.txt", "hello world\n");
  r.commit("work");
  verify(r, "p1", 0);
  draft(r, "p1", ["## p1: pass", "2/2 checks · 1 run · 0 min · 1 file +1 -1", ...tail(["- app.txt says hello", "- app.txt says world"])]);
  r.put("app.txt", "hello\n");
  r.put("lib/b.txt", "one\ntwo\n");
  r.put(".onus/epic.md", "a plan\nmore plan\n");
  draft(r, "p1", ["## p1: fail", "1/2 checks · 2 runs · 0 min · 2 files +3 -1", ...tail(["- app.txt says hello", "- FAIL 2-world.sh"])]);
});

withRepo("onus/p2", (r) => {
  lockSprint(r, "p2");
  r.commit("plan: p2");
  draft(r, "p2", ["## p2: fail", "0/2 checks · 1 run · 0 min · 0 files +0 -0", ...tail(["- FAIL 1-hello.sh", "- FAIL 2-world.sh"])]);
});

withRepo("onus/c1", (r) => {
  lockSprint(r, "c1", { flags: ["--max-runs", "1"] });
  r.commit("plan: c1");
  r.put("app.txt", "hello\n");
  verify(r, "c1", 3);
  draft(r, "c1", ["## c1: capped", "1/2 checks · 1 run · 0 min · 1 file +1 -1", "", "Stuck at: the cap runs", "Missing: 2-world.sh", "Tried:", "- 1 runs, 0 minutes", "Needs you: <one question or decision>", "What the checks prove:", "- app.txt says hello", "- FAIL 2-world.sh"]);
});

console.log("onus report prints the size of the work in the facts and what each check proves.");

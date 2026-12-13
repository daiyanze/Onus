// onus report <sprint> --check <file> exits 0 on a filled report: pass with 3 choices, a slot of 120 characters and one of 80 CJK characters;
// capped with the lines from BLOCKED.md; capped with Stuck at, Missing and up to 3 Tried items filled by the agent.
import { fail, lockSprint, verify, withRepo } from "./repo.mjs";
// Replaces 4-check-ok.mjs: the facts say "1 run", not "1 runs" (sprint trial-fixes).

const ok = (r, name, text) => { const c = r.check(name, text); if (c.code !== 0) fail(`--check of a filled ${name} report: exit ${c.code}, expected 0\n${text}--- output:\n${c.faults.join("\n")}`); };

withRepo("onus/k1", (r) => {
  lockSprint(r, "k1", { coverage: "- hello | check 1-hello.sh\n- world | check 2-world.sh\n- the tone | none: a taste\n" });
  r.commit("plan: k1");
  r.put("app.txt", "hello world\n");
  r.commit("work");
  verify(r, "k1", 0);
  const body = (changed, next = "none") => ["## k1: pass", "1/1 checks · 1 run · 0 min".replace("1/1", "2/2"), "", `What changed: ${changed}`, "What no check proves:", "- the tone | none: a taste", "Choices:", "- grep, not a parser: app.txt is one line", "- two checks: one for each word", "- no tests: the project has none", `Next: ${next}`, ""].join("\n");
  ok(r, "k1", body("app.txt says hello world."));
  ok(r, "k1", body("a".repeat(120)));
  ok(r, "k1", body("应用".repeat(40)));
  ok(r, "k1", body("app.txt says hello world.").replace("\nWhat changed", "\n\nWhat changed").replace("\nChoices:", "\n\nChoices:"));
});

withRepo("onus/k2", (r) => {
  lockSprint(r, "k2", { flags: ["--max-runs", "1"] });
  r.commit("plan: k2");
  r.put("app.txt", "hello\n");
  verify(r, "k2", 3);
  ok(r, "k2", ["## k2: capped", "1/2 checks · 1 run · 0 min", "", "Stuck at: the cap runs", "Missing: 2-world.sh", "Tried:", "- 1 runs, 0 minutes", "Needs you: May app.txt say world, or is 2-world.sh wrong?", ""].join("\n"));
});

withRepo("onus/k3", (r) => {
  lockSprint(r, "k3", { flags: ["--max-runs", "2"] });
  r.commit("plan: k3");
  r.put("app.txt", "hello 1\n");
  verify(r, "k3", 1);
  r.put("app.txt", "hello 2\n");
  ok(r, "k3", ["## k3: capped", "1/2 checks · 2 runs · 0 min", "", "Stuck at: 2-world.sh", "Missing: the word for the second line", "Tried:", "- hello 1", "- hello 2", "- 世界", "Needs you: Which word goes after hello?", ""].join("\n"));
});

console.log("onus report --check exits 0 on filled pass and capped reports.");

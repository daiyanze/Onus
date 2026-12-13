// onus report <sprint> --check <file> exits 1 with one line for each fault: a section missing, added or out of order; a slot <...> left;
// a free-text slot of more than one line, or of more than 120 characters (80 with CJK); a list of more than 3 items (Choices, Tried);
// more than 15 lines by the agent; a script line (heading, facts, voided lines, copied COVERAGE lines) that differs from onus report now.
import { fail, lockSprint, verify, withRepo } from "./repo.mjs";
// Replaces 5-check-faults.mjs: the facts say "1 run", not "1 runs" (sprint trial-fixes).

/** --check of `text` must exit 1 with one line for each of `res`, each line matching its pattern. */
const faults = (r, name, text, ...res) => {
  const c = r.check(name, text);
  if (c.code !== 1 || c.faults.length !== res.length || !res.every((re) => c.faults.some((l) => re.test(l)))) fail(`--check: exit ${c.code}, expected exit 1 and ${res.length} lines matching ${res.join(", ")}\n${text}--- output:\n${c.faults.join("\n")}`);
};
const at = (rows, i, ...put) => [...rows.slice(0, i), ...put, ...rows.slice(i)];
const join = (rows) => `${rows.join("\n")}\n`;

withRepo("onus/f1", (r) => {
  lockSprint(r, "f1", { coverage: "- hello | check 1-hello.sh\n- world | check 2-world.sh\n- the old output | test test/app.test.mjs\n- the tone | none: a taste\n" });
  r.commit("plan: f1");
  const v = r.onus(["void", "f1", "2-world.sh", "--reason", "world is not asked"]);
  if (v.code !== 0) fail(`void failed: ${v.out}${v.err}`);
  r.commit("void");
  r.put("app.txt", "hello\n");
  r.commit("work");
  verify(r, "f1", 0);
  const good = ["## f1: pass", "1/1 checks · 1 run · 0 min", "voided 2-world.sh: world is not asked", "", "What changed: app.txt says hello.", "What no check proves:", "- the old output | test test/app.test.mjs", "- the tone | none: a taste", "Choices:", "- one check: one word", "Next: none"];
  const c = r.check("f1", join(good));
  if (c.code !== 0) fail(`--check of the good report: exit ${c.code}\n${c.faults.join("\n")}`);
  faults(r, "f1", join(good.slice(0, -1)), /missing.*Next|Next.*missing/i);
  faults(r, "f1", join([...good, "Summary: all good"]), /added.*Summary|Summary.*added/i);
  faults(r, "f1", join([...good.slice(0, 8), good[10], good[8], good[9]]), /order/i);
  faults(r, "f1", join(good.map((l) => (l.startsWith("What changed") ? "What changed: <one sentence>" : l))), /<one sentence>|slot/i);
  faults(r, "f1", join(good.map((l) => (l.startsWith("- one check") ? "- <choice>: <reason>" : l))), /<choice>|slot/i);
  faults(r, "f1", join(at(good, 5, "It also keeps the old lines.")), /line/i);
  faults(r, "f1", join(good.map((l) => (l.startsWith("What changed") ? `What changed: ${"a".repeat(121)}` : l))), /120/);
  faults(r, "f1", join(good.map((l) => (l.startsWith("What changed") ? `What changed: a${"应".repeat(80)}` : l))), /80/);
  faults(r, "f1", join(good.map((l) => (l.startsWith("Next") ? `Next: ${"应".repeat(81)}` : l))), /80/);
  faults(r, "f1", join(at(good, 10, "- two: b", "- three: c", "- four: d")), /\b3\b/);
  faults(r, "f1", join(at(good, 5, ...Array.from({ length: 13 }, (_, i) => `more words ${i}`))), /line/i, /\b15\b/);
  faults(r, "f1", join(good.map((l) => (l.startsWith("## ") ? "## f1: done" : l))), /## f1/);
  faults(r, "f1", join(good.map((l) => (l.startsWith("1/1") ? "1/1 checks · 0 runs · 0 min" : l))), /1\/1 checks/);
  faults(r, "f1", join(good.filter((l) => !l.startsWith("voided"))), /voided 2-world\.sh/);
  faults(r, "f1", join(good.filter((l) => !l.includes("| none:"))), /the tone/);
  faults(r, "f1", join(at(good, 8, "- my own | none: it is fine")), /my own/);
  faults(r, "f1", join(good.slice(0, 5).concat(good.slice(8)).map((l, i) => (i === 0 ? "## f1: fail" : l))), /## f1/, /What no check proves/i);
  r.put("app.txt", "hello again\n");
  r.commit("more work");
  faults(r, "f1", join(good), /1\/1 checks · 1 run\b/);
});

withRepo("onus/f2", (r) => {
  lockSprint(r, "f2", { flags: ["--max-runs", "2"] });
  r.commit("plan: f2");
  r.put("app.txt", "hello 1\n");
  verify(r, "f2", 1);
  r.put("app.txt", "hello 2\n");
  const stuck = ["## f2: capped", "1/2 checks · 2 runs · 0 min", "", "Stuck at: 2-world.sh", "Missing: the second word", "Tried:", "- hello 1", "Needs you: Which word?"];
  const c = r.check("f2", join(stuck));
  if (c.code !== 0) fail(`--check of the good stuck report: exit ${c.code}\n${c.faults.join("\n")}`);
  faults(r, "f2", join(at(stuck, 7, "- hello 2", "- hello 3", "- hello 4")), /\b3\b/);
  faults(r, "f2", join(stuck.map((l) => (l.startsWith("Needs you") ? "Needs you: <one question or decision>" : l))), /<one question or decision>|slot/i);
  faults(r, "f2", join([...stuck.slice(0, 3), "What changed: hello.", ...stuck.slice(3)]), /added.*What changed|What changed.*added/i);
  verify(r, "f2", 3);
  faults(r, "f2", join(stuck), /Stuck at: the cap runs|Stuck at/, /Missing/, /2 runs, 0 minutes|Tried|hello 1/);
});

console.log("onus report --check exits 1 with one line for each fault of a report.");

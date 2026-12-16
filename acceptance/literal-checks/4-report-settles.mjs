// onus report --check refuses a report of a passing verify whose text settles a conflict by itself ("wins", "takes precedence",
// "read as", "interpreted as", "conflict"), with a fault that names the word; the same report with other words passes,
// and a blocked report can name the conflict.
import { fail, lockSprint, verify, withRepo } from "./repo.mjs";

withRepo("onus/w1", (r) => {
  lockSprint(r, "w1");
  r.commit("plan: w1");
  r.put("app.txt", "hello world\n");
  r.commit("work");
  verify(r, "w1", 0);
  const d = r.onus(["report", "w1"]).out;
  const fill = (changed, choice) => d.replace("<one sentence>", changed).replace("- <choice>: <reason>", `- ${choice}`).replace("<one sentence; none when pass>", "none");
  const ok = r.check("w1", fill("app.txt says hello world.", "one line: the request shows one line"));
  if (ok.code !== 0) fail(`--check refused a plain report:\n${ok.faults.join("\n")}`);
  const bad = [
    ["app.txt says hello world.", "R2 wins: the request lists it last", "wins"],
    ["app.txt says hello world.", "R1 takes precedence over R2", "takes precedence"],
    ["app.txt says hello world.", "hello read as a greeting", "read as"],
    ["app.txt says hello world, interpreted as one line.", "one line: the request shows one line", "interpreted as"],
    ["app.txt says hello world.", "the conflict of R1 and R2: R1 holds", "conflict"],
  ];
  for (const [changed, choice, word] of bad) {
    const c = r.check("w1", fill(changed, choice));
    if (c.code !== 1 || !c.faults.some((x) => x.toLowerCase().includes(`"${word}"`))) fail(`--check with "${word}" in a passing report: exit ${c.code}, expected 1 and a fault that names "${word}"\n${c.faults.join("\n")}`);
  }
});

withRepo("onus/b1", (r) => {
  lockSprint(r, "b1");
  r.commit("plan: b1");
  r.put("app.txt", "hello\n");
  r.put("acceptance/b1/BLOCKED.md", "criterion: R1 and R2 (hello and world)\nmissing: a decision of the person on which one holds\ntried: app.txt with one word\n");
  verify(r, "b1", 3);
  const d = r.onus(["report", "b1"]).out.replace("<one question or decision>", "R1 and R2 conflict: which one holds?");
  const c = r.check("b1", d);
  if (c.code !== 0) fail(`--check refused a blocked report that names the conflict:\n${c.faults.join("\n")}`);
});
console.log("onus report --check refuses a passing report that settles a conflict by itself, and accepts a blocked one that names it.");

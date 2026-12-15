// onus report --check refuses a Choices item about the process (push, a pull request or PR, a remote, --confirm) or one that names a
// voided check, and refuses "Next: none when pass" (the slot words copied).
import { fail, lockSprint, verify, withRepo } from "./repo.mjs";

withRepo("onus/c1", (r) => {
  lockSprint(r, "c1");
  r.commit("plan: c1");
  const v = r.onus(["void", "c1", "2-world.sh", "--reason", "world is not asked"]);
  if (v.code !== 0) fail(`void failed: ${v.out}${v.err}`);
  r.commit("void");
  r.put("app.txt", "hello\n");
  r.commit("work");
  verify(r, "c1", 0);
  const d = r.onus(["report", "c1"]).out;
  const fill = (choice, next = "none") => d.replace("<one sentence>", "app.txt says hello.").replace("<choice>: <reason>", choice).replace("<one sentence; none when pass>", next);
  const ok = r.check("c1", fill("grep, not a parser: app.txt is one line"));
  if (ok.code !== 0) fail(`--check of a good report: exit ${ok.code}\n${ok.faults.join("\n")}`);
  for (const bad of ["No push or PR: the repository has no remote", "opened no pull request: no GitHub", "Lock made without --confirm: the request is clear", "voided 2-world.sh: world is not asked"]) {
    const c = r.check("c1", fill(bad));
    if (c.code !== 1 || c.faults.length !== 1 || !/Choices/.test(c.faults[0])) fail(`--check with the choice "${bad}": exit ${c.code}, expected 1 and one Choices fault\n${c.faults.join("\n")}`);
  }
  const n = r.check("c1", fill("grep, not a parser: app.txt is one line", "none when pass"));
  if (n.code !== 1 || n.faults.length !== 1 || !/Next/.test(n.faults[0])) fail(`--check with "Next: none when pass": exit ${n.code}, expected 1 and one Next fault\n${n.faults.join("\n")}`);
});
console.log("onus report --check refuses process choices, a repeated voided check and Next: none when pass.");

// With --base <ref>, onus risks reads acceptance/RISKS.md of the base: a pull request that removes an item still gets it.
import { fail, sprintWithWork, LIST } from "./risks.mjs";
import { withRepo } from "./repo.mjs";

withRepo("main", (r) => {
  sprintWithWork(r, "s1");
  r.put("acceptance/RISKS.md", LIST.split("\n").filter((l) => !l.startsWith("- K1")).join("\n"));
  r.commit("drop K1");
  const head = r.onus(["risks", "s1"]);
  if (`${head.out}${head.err}`.includes("old data file")) fail("onus risks without --base does not read the list of the work tree");
  const base = r.onus(["risks", "s1", "--base", "main"]);
  if (!`${base.out}${base.err}`.includes("Does an old data file still load?")) fail(`onus risks --base main does not take the list of main:\n${base.out}${base.err}`);
});

console.log("onus risks --base <ref> reads the list of the base, so a pull request cannot drop its own items.");

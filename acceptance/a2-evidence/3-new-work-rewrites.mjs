// Done when: new work after the evidence commit makes `onus verify` write the
// evidence again. Today each run writes it, so the check also asks that the run
// after the next evidence commit writes nothing: the write is for the new work.
import { check, fail, proven } from "./lib.mjs";

check(() => {
  const f = proven();
  const first = f.read("evidence/s1.md");
  f.put("app.txt", "hello\nand more\n");
  f.commitAll("new work");
  let r = f.onus(["verify", "s1"]);
  if (r.code !== 0) fail(`onus verify s1 after new work gave exit ${r.code}, not 0: ${r.last} ${r.err}`);
  if (f.read("evidence/s1.md") === first) fail("new work was committed after the evidence commit, and onus verify left evidence/s1.md as it was");
  f.commitAll("evidence: s1 again");

  r = f.onus(["verify", "s1"]);
  if (r.code !== 0) fail(`onus verify s1 with nothing new gave exit ${r.code}, not 0: ${r.last} ${r.err}`);
  if (f.status() !== "") fail(`with nothing new since the evidence commit, onus verify wrote all the same: ${f.status().split("\n").join(" | ")}`);

  const second = f.read("evidence/s1.md");
  f.put("app.txt", "nothing\n");
  f.commitAll("new work that breaks the check");
  r = f.onus(["verify", "s1"]);
  if (r.code !== 1) fail(`onus verify s1 after work that breaks the check gave exit ${r.code}, not 1: ${r.last} ${r.err}`);
  if (f.read("evidence/s1.md") === second) fail("work that breaks the check was committed, and onus verify left the passing evidence/s1.md as it was");
  return "onus verify writes evidence/s1.md again after new work (passing, then failing) and writes nothing when no work is new";
});

// Real surface: the work of a sprint is the diff from its plan commit to the commit that first holds its evidence,
// with no acceptance/, evidence/ and notes/. The work also writes notes/s1.md; after the evidence commit, a later
// commit adds late.txt (with new evidence). The report names b.txt alone (count 1): not notes/s1.md, not
// late.txt, not evidence/s1.md, not a.txt, not a file of acceptance/.
import { HELLO, check, repo, wantReport } from "./lib.mjs";

check(() => {
  const f = repo();
  f.plan("s1", { "1-hello.sh": HELLO });
  f.work("s1", { "a.txt": "hello\n", "b.txt": "b, new\n", "notes/s1.md": "A note.\n" });
  f.put("late.txt", "after the evidence\n");
  f.commit("later work");
  f.ok("verify", "s1", "--base", "main");
  f.commit("evidence again", "evidence");
  const r = f.probe({}, "s1");
  wantReport(r, ["b.txt"], ["a.txt", "notes/s1.md", "late.txt", "evidence/s1.md", "acceptance/s1/1-hello.sh", "acceptance/s1/LOCK.json"], "onus probe s1");
  return "the probe takes the work from the plan commit to the first evidence commit, with no acceptance/, evidence/ and notes/: it names b.txt alone";
});

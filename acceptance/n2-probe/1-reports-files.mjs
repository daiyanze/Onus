// Real surface: `onus probe <sprint>` on a sprint that passes. The work makes a.txt say hello (the check needs it),
// changes b.txt and adds extra.txt (no check needs them). The report names b.txt and extra.txt, gives the count 2,
// does not name a.txt, and the exit is 0.
import { HELLO, check, repo, wantReport } from "./lib.mjs";

check(() => {
  const f = repo();
  f.plan("s1", { "1-hello.sh": HELLO });
  f.work("s1", { "a.txt": "hello\n", "b.txt": "b, new\n", "extra.txt": "more\n" });
  const r = f.probe({}, "s1");
  wantReport(r, ["b.txt", "extra.txt"], ["a.txt"], "onus probe s1");
  return "onus probe s1 names the 2 files that no check depends on (b.txt changed, extra.txt new), not a.txt, with exit 0";
});

// Real surface: the exit of the probe is 0, and the steps are for a sprint that passes. A sprint that passed, then a
// later commit breaks a.txt: it fails at the head. `onus probe s1` gives exit 0 and names no file of the work
// (extra.txt, b.txt). A sprint that passes: exit 0 and a report.
import { HELLO, check, fail, names, repo, wantReport } from "./lib.mjs";

check(() => {
  const good = repo();
  good.plan("s1", { "1-hello.sh": HELLO });
  good.work("s1", { "a.txt": "hello\n", "extra.txt": "more\n" });
  wantReport(good.probe({}, "s1"), ["extra.txt"], ["a.txt"], "onus probe s1 on a sprint that passes");
  const f = repo();
  f.plan("s1", { "1-hello.sh": HELLO });
  f.work("s1", { "a.txt": "hello\n", "b.txt": "b, new\n", "extra.txt": "more\n" });
  f.put("a.txt", "goodbye\n");
  f.commit("break a.txt");
  const r = f.probe({}, "s1");
  if (r.code !== 0) fail(`onus probe s1 on a sprint that fails gave exit ${r.code}, wanted 0: ${r.short}`);
  const named = ["extra.txt", "b.txt"].filter((p) => names(r, p));
  if (named.length) fail(`onus probe on a sprint that fails names ${named.join(", ")} as files that no check depends on:\n${r.all.trim()}`);
  return "onus probe gives exit 0 for a sprint that passes and for one that fails; it probes only the sprint that passes";
});

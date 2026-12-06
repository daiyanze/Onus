// level: surface
// Real surface: in a fixture, s1 is done (app.txt says hello). `onus examine s1 --base main` with ONUS_EXAMINER a
// shell script that writes two findings as checks: 2-bye.sh (fails: app.txt does not say bye) and 3-hello.sh
// (passes now). Then `onus lock s1 --add` for each new check that is not in the lock yet (step 4 of the workflow;
// when the examine run added it, this is not run again), and the commit of acceptance/s1/. The kept finding
// 2-bye.sh is in the lock as an added check; 3-hello.sh is not in the lock and counts as dropped. Then a change of
// 2-bye.sh, committed, gives tamper (exit 2) in `onus verify`: the lock chain refuses it.
import { check, fail, repo, wantStarted, writes } from "./lib.mjs";

check(() => {
  const f = repo();
  f.request("s1", "hello", "app.txt");
  const e = f.examine("s1", "main", writes("s1", "2-bye.sh", "bye") + writes("s1", "3-hello.sh", "hello"));
  wantStarted(e, "an examiner that writes 2-bye.sh and 3-hello.sh");
  f.addNew("s1");
  const lock = f.lockOf("s1");
  if (!lock.added.some((a) => a.file === "2-bye.sh") || !lock.files["2-bye.sh"]) fail("the kept finding 2-bye.sh (it fails now) is not an added check in acceptance/s1/LOCK.json");
  if (lock.files["3-hello.sh"]) fail("3-hello.sh passes now, and it is in the lock; a finding that passes must be dropped");
  if ((lock.dropped ?? 0) < 1) fail(`the lock counts ${lock.dropped ?? 0} dropped findings after 3-hello.sh, which passes now`);
  f.put("acceptance/s1/2-bye.sh", "#!/bin/sh\n# level: surface\necho always passes\n");
  f.commit("weaken the kept finding");
  const v = f.onus(["verify", "s1", "--base", "main"]);
  if (v.code !== 2) fail(`onus verify after a change of the added check 2-bye.sh gave exit ${v.code}, wanted 2 (tamper): ${v.all.split("\n")[0]}`);
  return "a finding of the examiner that fails now is added to the lock, one that passes is dropped and counted, and a later change of the added check gives tamper (exit 2)";
});

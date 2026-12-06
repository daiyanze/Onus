// level: surface
// Real surface, the fixture of the request: s1 is done in a fixture repository. The examine step: `onus examine s1
// --base main` with ONUS_EXAMINER set to a script that writes one failing check, 2-bye.sh; then `onus lock s1 --add`
// when the check is not in the lock yet, and the commit of acceptance/s1/. The check is added (in the lock, with its
// hash), and `onus verify s1` then fails on it (exit 1). A later change of that check, committed, gives tamper:
// exit 2, and evidence/s1.md says tamper and names 2-bye.sh.
import { check, fail, repo, wantStarted, writes } from "./lib.mjs";

check(() => {
  const f = repo();
  f.request("s1", "hello", "app.txt");
  const e = f.examine("s1", "main", writes("s1", "2-bye.sh", "bye"));
  wantStarted(e, "an examiner that writes one failing check");
  f.addNew("s1");
  const lock = f.lockOf("s1");
  if (!lock.files["2-bye.sh"] || !lock.added.some((a) => a.file === "2-bye.sh")) fail("after the examine step, 2-bye.sh is not an added check in acceptance/s1/LOCK.json");
  const first = f.onus(["verify", "s1", "--base", "main"]);
  if (first.code !== 1) fail(`onus verify with the added failing check gave exit ${first.code}, wanted 1 (fail): ${first.all.split("\n")[0]}`);
  f.put("acceptance/s1/2-bye.sh", "#!/bin/sh\n# level: surface\necho app.txt says bye\n");
  f.commit("change the added check");
  const v = f.onus(["verify", "s1", "--base", "main"]);
  const ev = f.read("evidence/s1.md") ?? "";
  if (v.code !== 2) fail(`onus verify after a change of the added check gave exit ${v.code}, wanted 2 (tamper): ${v.all.split("\n")[0]}`);
  if (!/tamper/i.test(ev) || !ev.includes("2-bye.sh")) fail("evidence/s1.md after the change does not say tamper and name 2-bye.sh");
  return "the examine step with ONUS_EXAMINER set to a script adds its one failing check to the lock, and a later change of that check gives tamper (exit 2, the evidence names 2-bye.sh)";
});

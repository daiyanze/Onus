// level: surface
// Real surface: the examine step, `onus examine <sprint> --base <ref>`, in a fixture sprint branch with two
// requests: s1 changes alpha-unit.txt, then s2 changes beta-unit.txt. ONUS_EXAMINER is a shell script that keeps
// $ONUS_PROMPT. On the whole sprint branch (`--base main`) the prompt names both files. On one request (s2, with
// `--base` the commit before its plan commit) the prompt names beta-unit.txt and not alpha-unit.txt: the examiner
// gets the diff that its caller names.
import { check, fixture, fail, repo, wantStarted } from "./lib.mjs";

check(() => {
  const f = repo();
  f.request("s1", "alpha", "alpha-unit.txt");
  const before = f.git("rev-parse", "HEAD");
  f.request("s2", "beta", "beta-unit.txt", before);
  if (!f.read("beta-unit.txt")) fixture("the work of s2 is not there");

  const whole = f.examine("s2", "main");
  wantStarted(whole, "the whole sprint branch, --base main");
  const missing = ["alpha-unit.txt", "beta-unit.txt"].filter((x) => !whole.prompt.includes(x));
  if (missing.length) fail(`on the whole sprint branch (--base main) the examiner's prompt does not name ${missing.join(" and ")}, files of that diff`);

  const one = f.examine("s2", before);
  wantStarted(one, "one request, --base the commit before s2");
  if (!one.prompt.includes("beta-unit.txt")) fail("on one request (s2) the examiner's prompt does not name beta-unit.txt, the file of its diff");
  if (one.prompt.includes("alpha-unit.txt")) fail("on one request (s2) the examiner's prompt names alpha-unit.txt, a file of the earlier request s1 and not of the named diff");
  return "onus examine gives the examiner the diff its caller names: --base main names the files of both requests of the sprint branch; --base the commit before s2 names only the file of s2";
});

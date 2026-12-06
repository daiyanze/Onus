// level: surface
// Real surface: an old lock, as `onus lock` wrote it before this rule (version 1, no level anywhere), with one
// check that states no level, written in a fixture repository and committed as the plan commit. After the work,
// `onus verify` gives pass with no tamper: the old lock stays valid. `onus lock --add` of a check with no level is
// refused for it too. A check with `# level: structure` added by --add, committed, then the work for it: `onus verify`
// gives pass, 2 of 2, with no tamper line (the lock chain of N1 holds).
import { check, fail, LOCK, repo, shCheck, tamperLines } from "./lib.mjs";

check(() => {
  const f = repo();
  f.put("acceptance/s1/1-hello.sh", shCheck("hello"));
  const files = { "1-hello.sh": f.hash("1-hello.sh"), "REQUEST.md": f.hash("REQUEST.md") };
  const old = { version: 1, sprint: "s1", request: "Sprint s1.", tests: null, files, checks: [{ file: "1-hello.sh", failExit: 1, failOutput: "" }], added: [] };
  f.put(LOCK, `${JSON.stringify(old, null, 2)}\n`);
  f.commit("plan: s1, an old lock", "acceptance");
  f.put("app.txt", "hello\n");
  f.commit("work");
  const v1 = f.verify();
  if (v1.code !== 0 || tamperLines(v1)) fail(`onus verify of the old lock after the work gave exit ${v1.code}, "${v1.last}"${tamperLines(v1) ? `, ${tamperLines(v1)}` : ""}; wanted pass`);

  f.put("acceptance/s1/2-bye.sh", shCheck("bye"));
  const no = f.onus("lock", "s1", "--add", "2-bye.sh");
  if (no.code === 0) fail("onus lock s1 --add 2-bye.sh with no level line, on an old lock, gave exit 0; wanted a refusal");
  f.git("checkout", "-q", "--", LOCK);

  f.put("acceptance/s1/2-bye.sh", shCheck("bye", "structure"));
  const a = f.onus("lock", "s1", "--add", "2-bye.sh");
  if (a.code !== 0) fail(`onus lock s1 --add 2-bye.sh at level structure, on an old lock, gave exit ${a.code}: ${a.all}`);
  f.commit("add a check", "acceptance");
  f.put("app.txt", "hello bye\n");
  f.commit("more work");
  const v2 = f.verify();
  if (v2.code !== 0 || tamperLines(v2) || !/\b2 of 2 checks pass\b/.test(v2.last)) fail(`onus verify of the old lock with the added check gave exit ${v2.code}, "${v2.last}"${tamperLines(v2) ? `, ${tamperLines(v2)}` : ""}; wanted pass, 2 of 2, no tamper`);
  return `an old lock with no level gives pass; --add refuses a check with no level and takes one at structure; verify then gives "${v2.last}" with no tamper`;
});

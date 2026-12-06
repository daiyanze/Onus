// level: surface
// Real surface: a lock of before the rule, in a fixture repository. No check states a level: `onus lock s1` takes
// 1-hello.sh, the plan commit is made, `onus lock s1 --add 2-bye.sh` takes a second check with no level, and after
// the work `onus verify` gives pass (exit 0, no tamper line). The evidence says that no level is stated, and does
// not give "stated by the author".
import { NO_LEVEL, check, fail, fixture, repo, shCheck } from "./lib.mjs";

check(() => {
  const f = repo();
  f.put("acceptance/s1/1-hello.sh", shCheck("hello"));
  const l = f.lock();
  if (l.code !== 0) fail(`onus lock s1 with a check that states no level gave exit ${l.code}, wanted 0 (a lock of before the rule): ${l.all}`);
  f.commit("plan: s1", "acceptance");
  f.put("acceptance/s1/2-bye.sh", shCheck("bye"));
  const a = f.add("2-bye.sh");
  if (a.code !== 0) fail(`onus lock s1 --add 2-bye.sh (no level) in a lock with no level gave exit ${a.code}, wanted 0: ${a.all}`);
  f.commit("add a check", "acceptance");
  f.put("app.txt", "hello bye\n");
  f.commit("work");
  const v = f.verify();
  const tamper = v.err.split("\n").filter((x) => x.startsWith("tamper: "));
  if (v.code !== 0 || tamper.length) fail(`onus verify of the lock with no level gave exit ${v.code}, wanted 0 and no tamper: ${v.last} ${tamper.join(" | ")}`);
  if (!v.evidence) fixture("onus verify wrote no evidence/s1.md");
  const says = v.evidence.split("\n").find((x) => NO_LEVEL.test(x));
  if (!says) fail(`onus verify passes, but the evidence of a lock with no level does not say that no level is stated. Its first lines: ${v.evidence.split("\n").slice(0, 4).join(" / ")}`);
  if (/stated by the author/i.test(v.evidence)) fail('the evidence of a lock with no level gives "stated by the author"');
  return `a lock with no level is taken by onus lock and --add, onus verify passes with no tamper, and the evidence says: ${says.trim()}`;
});

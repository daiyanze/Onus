// level: surface
// Real surface: an old lock (1-hello.sh, no level) gets a check with a level by `--add`, in a fixture repository.
// The plan commit, the work and an honest `onus verify` (evidence committed); then `--add 2-bye.sh` with
// `# level: surface` is taken and committed. Now the lock states levels: `--add 3-more.sh` with no level is
// refused (exit not 0, a line that names 3-more.sh, the lock the same). After the work, `onus verify --base main`
// gives pass, exit 0 and no tamper line: the lock chain of N1 holds.
import { LOCK, check, fail, fixture, repo, shCheck } from "./lib.mjs";

check(() => {
  const f = repo();
  f.put("acceptance/s1/1-hello.sh", shCheck("hello"));
  const l = f.lock();
  if (l.code !== 0) fixture(`onus lock s1 with a check that states no level gave exit ${l.code}: ${l.all}`);
  f.commit("plan: s1", "acceptance");
  f.put("app.txt", "hello\n");
  f.commit("work");
  const first = f.onus("verify", "s1", "--base", "main");
  if (first.code !== 0) fixture(`the first onus verify gave exit ${first.code}: ${first.all}`);
  f.commit("evidence: s1", "evidence");

  f.put("acceptance/s1/2-bye.sh", shCheck("bye", "surface"));
  const a = f.add("2-bye.sh");
  if (a.code !== 0) fail(`onus lock s1 --add 2-bye.sh (level surface) in an old lock gave exit ${a.code}, wanted 0: ${a.all}`);
  f.commit("add a check with a level", "acceptance");

  const before = f.read(LOCK);
  f.put("acceptance/s1/3-more.sh", shCheck("more"));
  const r = f.add("3-more.sh");
  const named = r.all.split("\n").some((x) => x.includes("3-more.sh"));
  const same = f.read(LOCK) === before;
  if (r.code === 0 || !named || !same) {
    fail(`after --add of a check with a level, the old lock states levels; onus lock s1 --add 3-more.sh (no level) must be refused: got exit ${r.code}, ${named ? "a line that names it" : "no line that names it"}, ${same ? "the same lock" : "a changed lock"} (${r.all.split("\n")[0]})`);
  }
  f.remove("acceptance/s1/3-more.sh");

  f.put("app.txt", "hello bye\n");
  f.commit("more work");
  const v = f.verify();
  const tamper = v.err.split("\n").filter((x) => x.startsWith("tamper: "));
  if (v.code !== 0 || tamper.length) fail(`onus verify after an old lock got a check with a level by --add gave exit ${v.code}, wanted 0 and no tamper: ${v.last} ${tamper.join(" | ")}`);
  return `an old lock takes a check with a level by --add, then refuses an --add with no level (it states levels), and onus verify gives no tamper: ${v.last}`;
});

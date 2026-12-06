// level: surface
// Real surface: `onus lock s1 --add <file>` in a fixture repository. Sprint s1 is locked with 1-hello.sh
// (`# level: test`) and the plan commit is made. `--add 2-bye.sh` with no level line must be refused (exit not 0),
// with a line that names 2-bye.sh, and the lock must not change. With `# level: surface`, --add takes it, and
// `onus verify` after the work gives pass, 2 of 2, with no tamper.
import { check, fail, fixture, LOCK, repo, shCheck, tamperLines } from "./lib.mjs";

check(() => {
  const f = repo();
  f.put("acceptance/s1/1-hello.sh", shCheck("hello", "test"));
  const l = f.onus("lock", "s1");
  if (l.code !== 0) fixture(`onus lock s1 with one check at level test gave exit ${l.code}: ${l.all}`);
  f.commit("plan: s1", "acceptance");
  const before = f.read(LOCK);
  f.put("acceptance/s1/2-bye.sh", shCheck("bye"));
  const r = f.onus("lock", "s1", "--add", "2-bye.sh");
  if (r.code === 0) fail(`onus lock s1 --add 2-bye.sh with no level line gave exit 0; wanted a refusal`);
  const named = r.all.split("\n").filter((x) => x.includes("2-bye.sh"));
  if (!named.length) fail(`onus lock s1 --add 2-bye.sh was refused, but no line names 2-bye.sh: ${r.all}`);
  if (f.read(LOCK) !== before) fail("onus lock s1 --add of a check with no level changed LOCK.json");
  f.put("acceptance/s1/2-bye.sh", shCheck("bye", "surface"));
  const a = f.onus("lock", "s1", "--add", "2-bye.sh");
  if (a.code !== 0) fail(`onus lock s1 --add 2-bye.sh at level surface gave exit ${a.code}: ${a.all}`);
  f.commit("add a check", "acceptance");
  f.put("app.txt", "hello bye\n");
  f.commit("work");
  const v = f.verify();
  if (v.code !== 0 || tamperLines(v)) fail(`onus verify after the work gave exit ${v.code}, "${v.last}"${tamperLines(v) ? `, ${tamperLines(v)}` : ""}; wanted pass`);
  return `onus lock --add refuses a check with no level with the line "${named[0].trim()}" and leaves the lock as it was; with a level it is added and verify gives pass`;
});

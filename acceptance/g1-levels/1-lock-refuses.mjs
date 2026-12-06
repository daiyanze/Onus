// level: surface
// Real surface: `onus lock s1` in a fixture repository. Sprint s1 has 1-hello.sh (`# level: surface`) and
// 2-bye.sh with no level line. The lock must be refused (exit not 0, no LOCK.json), with a line that names
// 2-bye.sh and not 1-hello.sh. The same with `# level: fast` (not one of the three levels). With a level line
// in 2-bye.sh, the lock is made: each of `surface`, `test` and `structure` is taken.
import { check, fail, fixture, LOCK, repo, shCheck } from "./lib.mjs";

const refused = (f, what) => {
  const r = f.onus("lock", "s1");
  if (r.code === 0 || f.has(LOCK)) fail(`onus lock s1 with ${what} gave exit ${r.code}${f.has(LOCK) ? " and wrote LOCK.json" : ""}; wanted a refusal`);
  const named = r.all.split("\n").filter((l) => l.includes("2-bye.sh"));
  if (!named.length) fail(`onus lock s1 with ${what} was refused, but no line names 2-bye.sh: ${r.all}`);
  if (r.all.includes("1-hello.sh")) fail(`onus lock s1 with ${what} names 1-hello.sh too, which states a level: ${r.all}`);
  return named[0].trim();
};

check(() => {
  const f = repo();
  f.put("acceptance/s1/1-hello.sh", shCheck("hello", "surface"));
  f.put("acceptance/s1/2-bye.sh", shCheck("bye"));
  const line = refused(f, "2-bye.sh with no level line");
  f.put("acceptance/s1/2-bye.sh", shCheck("bye", "fast"));
  refused(f, "2-bye.sh at `# level: fast`");

  const g = repo();
  g.put("acceptance/s1/1-hello.sh", shCheck("hello", "surface"));
  g.put("acceptance/s1/2-bye.sh", shCheck("bye", "test"));
  g.put("acceptance/s1/3-hi.sh", shCheck("hi", "structure"));
  const ok = g.onus("lock", "s1");
  if (ok.code !== 0 || !g.has(LOCK)) fixture(`onus lock s1 with a level line in each check (surface, test, structure) gave exit ${ok.code}: ${ok.all}`);
  return `onus lock refuses a check with no level (or level "fast") with the line "${line}", and locks checks at surface, test and structure`;
});

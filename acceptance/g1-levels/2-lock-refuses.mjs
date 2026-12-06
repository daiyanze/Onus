// level: surface
// Real surface: `onus lock s1` in fixture repositories. Two checks that fail now; 1-hello.sh states
// `# level: surface` on line 2. When 2-bye.sh states no level, or states `# level: unit` (not a level), onus lock
// refuses: exit not 0, a line of its output names 2-bye.sh, and no LOCK.json is written. The control: the same
// two checks, 2-bye.sh with `# level: test`, are locked (exit 0).
import { LOCK, check, fail, fixture, repo, shCheck } from "./lib.mjs";

/** A repository with 1-hello.sh (level surface) and 2-bye.sh as given, and `onus lock s1` run. */
const attempt = (bye) => {
  const f = repo();
  f.put("acceptance/s1/1-hello.sh", shCheck("hello", "surface"));
  f.put("acceptance/s1/2-bye.sh", bye);
  return { f, r: f.lock() };
};

check(() => {
  const ok = attempt(shCheck("bye", "test"));
  if (ok.r.code !== 0 || !ok.f.read(LOCK)) fixture(`onus lock s1 with two checks that state levels gave exit ${ok.r.code}: ${ok.r.all}`);
  const cases = [["no level", shCheck("bye")], ["the word unit, not a level", shCheck("bye", "unit")]];
  for (const [what, text] of cases) {
    const { f, r } = attempt(text);
    const named = r.all.split("\n").some((l) => l.includes("2-bye.sh"));
    if (r.code === 0 || !named || f.read(LOCK)) {
      fail(`onus lock s1, where 1-hello.sh states level surface and 2-bye.sh states ${what}: wanted exit not 0, a line that names 2-bye.sh and no LOCK.json; got exit ${r.code}, ${named ? "a line that names 2-bye.sh" : "no line that names 2-bye.sh"}, ${f.read(LOCK) ? "a LOCK.json" : "no LOCK.json"} (${r.all.split("\n")[0]})`);
    }
  }
  return "onus lock refuses, in a lock that states levels, a check with no level and a check with the word unit (exit not 0, a line that names 2-bye.sh, no LOCK.json), and locks the same checks with levels";
});

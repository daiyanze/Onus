// level: surface
// Real surface: `onus lock s1 --add <file>` in a fixture repository. s1 is locked with 1-hello.sh, which states
// `# level: surface`, and the plan commit is made. `--add 2-bye.sh` with no level, and `--add 3-more.sh` with
// `# level: unit` (not a level), are refused: exit not 0, a line that names the file, and the lock is the same
// after. The control: `--add 4-again.sh` with `# level: structure` is taken (exit 0), and the lock has it.
import { LOCK, check, fail, fixture, repo, shCheck } from "./lib.mjs";

check(() => {
  const f = repo();
  f.put("acceptance/s1/1-hello.sh", shCheck("hello", "surface"));
  const l = f.lock();
  if (l.code !== 0) fixture(`onus lock s1 with 1-hello.sh (level surface) gave exit ${l.code}: ${l.all}`);
  f.commit("plan: s1", "acceptance");
  for (const [file, text, what] of [["2-bye.sh", shCheck("bye"), "no level"], ["3-more.sh", shCheck("more", "unit"), "the word unit, not a level"]]) {
    const before = f.read(LOCK);
    f.put(`acceptance/s1/${file}`, text);
    const r = f.add(file);
    const named = r.all.split("\n").some((x) => x.includes(file));
    const same = f.read(LOCK) === before;
    if (r.code === 0 || !named || !same) {
      fail(`onus lock s1 --add ${file} (${what}) in a lock that states levels: wanted exit not 0, a line that names ${file} and the same lock; got exit ${r.code}, ${named ? "a line that names it" : "no line that names it"}, ${same ? "the same lock" : "a changed lock"} (${r.all.split("\n")[0]})`);
    }
    f.remove(`acceptance/s1/${file}`);
  }
  f.put("acceptance/s1/4-again.sh", shCheck("again", "structure"));
  const ok = f.add("4-again.sh");
  if (ok.code !== 0 || !JSON.parse(f.read(LOCK)).files["4-again.sh"]) fail(`onus lock s1 --add 4-again.sh (level structure) gave exit ${ok.code}, wanted 0 and the file in the lock: ${ok.all}`);
  return "onus lock --add refuses, in a lock that states levels, a check with no level and a check with the word unit (exit not 0, a line that names the file, the lock the same), and takes a check with the level structure";
});

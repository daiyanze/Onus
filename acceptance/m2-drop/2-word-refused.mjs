// level: surface
// A word that is not one of the three is refused: in a fixture repository where `onus examine s1 --drop ... --why
// not-true` adds its line, `--why maybe` and `--why out-of-scope` each exit non-zero, leave
// evidence/s1/examine.md as it was, and say the word given or the three words.
import { EXAMINE, WORDS, check, fail, repo } from "./lib.mjs";

check(() => {
  const f = repo();
  const ok = f.drop("the lock refuses a check with a space in its name", "not-true");
  if (ok.code !== 0) fail(`onus examine s1 --drop "..." --why not-true exits ${ok.code}: ${ok.short}`);
  const before = f.read(EXAMINE);
  if (before === null || !before.includes("not-true")) fail(`--why not-true wrote no line in ${EXAMINE}`);
  for (const bad of ["maybe", "out-of-scope"]) {
    const r = f.drop("onus status prints the sprints in no fixed order", bad);
    if (r.code === 0) fail(`--why ${bad} exits 0: ${r.short}`);
    if (f.read(EXAMINE) !== before) fail(`--why ${bad} changed ${EXAMINE}:\n${f.read(EXAMINE)}`);
    if (!r.all.includes(bad) && !WORDS.some((w) => r.all.includes(w))) fail(`--why ${bad} is refused, but the output says neither "${bad}" nor the three words: ${r.short}`);
  }
  return `onus examine --drop: --why maybe and --why out-of-scope are refused (exit non-zero, ${EXAMINE} unchanged); --why not-true adds its line`;
});

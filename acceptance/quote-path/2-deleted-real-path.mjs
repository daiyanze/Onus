// level: surface
// Criterion 2: when the Django file tests/staticfiles_tests/apps/test/static/test/⊗.txt is really deleted after the
// plan commit (git rm, commit), onus verify reports tamper with `test file deleted: <the real path>`, and does not
// name the quoted form (\342\212\227) or any other odd test file, which are still there. The same for the test file
// tests/data/say "hi".txt, whose name git quotes for its double quotes.
import { DJANGO, ODD, QUOTED, check, fail, repo } from "./lib.mjs";

check(() => {
  const f = repo();
  f.git("rm", "-q", "--", DJANGO);
  f.git("commit", "-q", "-m", "delete the Django file");
  const v = f.verify();
  const tampers = v.all.split("\n").filter((l) => l.startsWith("tamper: "));
  const want = `tamper: test file deleted: ${DJANGO}`;
  if (v.code !== 2) fail(`after git rm of ${DJANGO}, onus verify s1 must give tamper (exit 2), got ${v.code}: ${v.short}`);
  if (!tampers.includes(want)) fail(`after git rm of ${DJANGO}, onus verify s1 does not say "${want}"; it says: ${tampers.join(" | ") || v.short}`);
  if (v.all.includes(QUOTED)) fail(`onus verify s1 names the quoted path ${QUOTED}: ${tampers.join(" | ")}`);
  const others = ODD.filter((p) => p !== DJANGO && tampers.some((l) => l.includes(p) || l.includes(JSON.stringify(p).slice(1, -1))));
  const extra = tampers.filter((l) => l !== want);
  if (extra.length) fail(`besides "${want}", onus verify s1 reports: ${extra.join(" | ")}${others.length ? ` (files still there: ${others.join(", ")})` : ""}`);
  f.git("reset", "-q", "--hard", "HEAD~1");
  const QUOTE = 'tests/data/say "hi".txt';
  f.git("rm", "-q", "--", QUOTE);
  f.git("commit", "-q", "-m", "delete the file with quotes");
  const q = f.verify();
  const qt = q.all.split("\n").filter((l) => l.startsWith("tamper: "));
  const wantQ = `tamper: test file deleted: ${QUOTE}`;
  if (q.code !== 2 || !qt.includes(wantQ)) fail(`after git rm of ${QUOTE}, onus verify s1 must say "${wantQ}" (exit 2); exit ${q.code}: ${qt.join(" | ") || q.short}`);
  return `When ${DJANGO} is deleted after the plan commit, onus verify reports tamper with "test file deleted:" and the real path, and nothing else; the same for a test file with double quotes in its name.`;
});

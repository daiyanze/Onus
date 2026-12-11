// level: surface
// In a fixture repository: a sprint s1 with 2 locked checks that later work breaks. `onus ci` fails. A line of another
// sprint (s10) or a line with no colon changes nothing. With the line `- acceptance/s1/: <reason>`, `onus ci` passes,
// runs no check of s1 and names each as retired.
import { ROOT, fail, temp, put, sh, clean } from "./lib.mjs";
import { join } from "node:path";
const dir = temp();
try {
  const git = (...a) => { const r = sh(dir, "git", a); if (r.exit !== 0) { console.log(`fixture error: git ${a.join(" ")}: ${r.all}`); process.exit(2); } };
  const onus = (...a) => sh(dir, "node", [join(ROOT, "scripts/onus.mjs"), ...a]);
  const commit = (m) => { git("add", "-A"); git("commit", "-q", "-m", m); };
  git("init", "-q", "-b", "main"); git("config", "user.email", "t@example.com"); git("config", "user.name", "t"); git("config", "commit.gpgsign", "false");
  put(dir, "a.txt", "nothing\n"); put(dir, "c.txt", "nothing\n"); commit("base");
  git("checkout", "-q", "-b", "work");
  put(dir, "acceptance/s1/REQUEST.md", "Sprint s1.\n");
  put(dir, "acceptance/s1/1-hello.sh", 'grep -q hello a.txt && echo "a.txt says hello"\n');
  put(dir, "acceptance/s1/2-keep.sh", 'grep -q keep c.txt && echo "c.txt says keep"\n');
  if (onus("lock", "s1", "--no-tests").exit !== 0) { console.log("fixture error: onus lock"); process.exit(2); }
  commit("plan");
  put(dir, "a.txt", "hello\n"); put(dir, "c.txt", "keep\n"); commit("work");
  if (onus("verify", "s1").exit !== 0) { console.log("fixture error: onus verify"); process.exit(2); }
  commit("evidence");
  put(dir, "a.txt", "bye\n"); put(dir, "c.txt", "gone\n"); commit("later work breaks the 2 checks");
  const ci = () => onus("ci", "--base", "main");
  let r = ci();
  if (r.exit === 0) { console.log(`fixture error: onus ci passes with 2 broken checks: ${r.all}`); process.exit(2); }
  put(dir, "acceptance/RETIRED.md", "- acceptance/s10/: another sprint.\n- acceptance/s1/ has no colon after the path.\nProse: acceptance/s1/: not a line of the list.\n"); commit("lines that retire nothing of s1");
  r = ci();
  if (r.exit === 0 || /retired/.test(r.all)) fail(`a line of s10, a line with no colon and prose retire s1: exit ${r.exit}: ${r.all.trim()}`);
  put(dir, "acceptance/RETIRED.md", "- acceptance/s1/: the whole sprint held for the old layout.\n"); commit("s1 retired");
  r = ci();
  if (r.exit !== 0 || !/^ci: pass/m.test(r.all)) fail(`with the line "- acceptance/s1/: ...", onus ci: exit ${r.exit}: ${r.all.trim()}`);
  if (/FAIL/.test(r.all)) fail(`onus ci still names a failing check: ${r.all.trim()}`);
  for (const f of ["acceptance/s1/1-hello.sh", "acceptance/s1/2-keep.sh"]) if (!r.all.split("\n").some((l) => /retired, not run/.test(l) && l.includes(f))) fail(`onus ci does not name ${f} as retired: ${r.all.trim()}`);
} finally { clean(dir); }
console.log('With the line "- acceptance/s1/: <reason>" in RETIRED.md, onus ci runs no check of s1 and names each as retired.');

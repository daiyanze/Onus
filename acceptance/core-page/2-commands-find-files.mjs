// level: surface
// In a fixture repository with a locked sprint: `onus examine s1 --base main` prints a prompt that holds the author's
// brief (read from the moved skill file), and `onus lock s2 --approach perf` is not refused for a missing approach
// while `--approach no-such` is. The scripts run from a copy that holds `scripts/` and `skills/lead/` alone, so the
// files they find are the ones of the skill `lead`.
import { cpSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { ROOT, fail, fixtureError, put, sh, clean, repo, temp } from "./lib.mjs";
if (!existsSync(join(ROOT, "skills/lead"))) fail("no folder skills/lead");
const copy = temp();
for (const f of readdirSync(join(ROOT, "scripts")).filter((x) => /^onus[\w-]*\.mjs$/.test(x) && !x.endsWith(".test.mjs"))) cpSync(join(ROOT, "scripts", f), join(copy, "scripts", f), { recursive: true });
cpSync(join(ROOT, "skills/lead"), join(copy, "skills/lead"), { recursive: true });
const ONUS = join(copy, "scripts/onus.mjs");
const { dir, git } = repo();
try {
  const onus = (...a) => sh(dir, "node", [ONUS, ...a]);
  git("checkout", "-q", "-b", "work");
  put(dir, "acceptance/s1/REQUEST.md", "Sprint s1.\n");
  put(dir, "acceptance/s1/1-hello.sh", '# level: surface\ngrep -q hello a.txt && echo "a.txt says hello"\n');
  if (onus("lock", "s1", "--no-tests").exit !== 0) fixtureError("onus lock s1");
  git("add", "-A"); git("commit", "-q", "-m", "plan");
  const e = sh(dir, "node", [ONUS, "examine", "s1", "--base", "main"], { env: { ...process.env, ONUS_EXAMINER: "" } });
  if (e.exit !== 0) fail(`onus examine s1 --base main: exit ${e.exit}: ${e.all.trim().slice(-300)}`);
  if (!/^## The author's brief/m.test(e.all) || !/Each check must fail now/.test(e.all)) fail("the prompt of onus examine does not hold the author's brief with its rule \"Each check must fail now\"");
  put(dir, "acceptance/s2/REQUEST.md", "Sprint s2.\n");
  put(dir, "acceptance/s2/1-x.sh", '# level: surface\ngrep -q fast a.txt && echo "a.txt says fast"\n');
  const no = onus("lock", "s2", "--no-tests", "--approach", "no-such");
  if (no.exit === 0 || !/no-such/.test(no.all)) fixtureError(`onus lock --approach no-such is not refused: ${no.all}`);
  const yes = onus("lock", "s2", "--no-tests", "--approach", "perf");
  if (yes.exit !== 0) fail(`onus lock s2 --approach perf: exit ${yes.exit}: ${yes.all.trim()}`);
} finally { clean(dir); clean(copy); }
console.log("onus examine gives the author's brief, and onus lock --approach finds a shipped approach, after the move.");

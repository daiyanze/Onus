// level: surface
// `onus lock` has no kept check any more: in a fixture repository with .onus/approaches/refactor.md, a check that
// passes before the work is refused even with `--approach refactor --keep <file>`, and no LOCK.json is written.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fail, fixture, onus } from "./lib.mjs";
const f = fixture();
try {
  f.put(".onus/approaches/refactor.md", "# Approach: refactor\n");
  f.commit("approach");
  f.put("acceptance/s1/REQUEST.md", "Sprint s1.\n");
  f.put("acceptance/s1/1-kept.sh", 'echo "app.txt is there"; exit 0\n');
  f.put("acceptance/s1/2-hello.sh", 'grep -q hello app.txt && { echo "app.txt says hello"; exit 0; }; echo "app.txt does not say hello"; exit 1\n');
  const r = onus(f.dir, "lock", "s1", "--no-tests", "--approach", "refactor", "--keep", "1-kept.sh");
  if (r.exit === 0) fail(`onus lock s1 --approach refactor --keep 1-kept.sh locked a check that passes before the work: ${r.all.trim()}`);
  if (!/1-kept\.sh passes before the work/.test(r.all)) fail(`onus lock refused, but not because 1-kept.sh passes before the work: ${r.all.trim()}`);
  if (existsSync(join(f.dir, "acceptance/s1/LOCK.json"))) fail("onus lock refused and still wrote acceptance/s1/LOCK.json");
} finally { f.done(); }
console.log("onus lock refuses a check that passes before the work, also with --approach refactor --keep, and writes no lock.");

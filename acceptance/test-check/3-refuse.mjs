// level: surface
// `onus lock` refuses a check whose `test:` line names a file that is not
// there, a file that is not in the repository (an absolute path, a path
// with `..`), or a file in acceptance/. The message names the path, and no
// lock is written. With a good path, the same check is locked.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { fail, fixture, fixtureError, last, runsTest, TEST, TESTS, testText } from "./lib.mjs";
const f = fixture();
const out = mkdtempSync(join(tmpdir(), "test-check-out-"));
let msg = null;
try {
  writeFileSync(join(out, "x.test.mjs"), testText());
  f.put(TEST, testText());
  f.put("acceptance/s1/helper.test.mjs", testText());
  const cases = [
    ["a file that is not there", "test/none.test.mjs"],
    ["an absolute path out of the repository", join(out, "x.test.mjs")],
    ["a path with `..` that leaves the repository", `../${basename(out)}/x.test.mjs`],
    ["a file in acceptance/", "acceptance/s1/helper.test.mjs"],
  ];
  for (const [what, path] of cases) {
    f.put("acceptance/s1/1-app.mjs", runsTest(`// level: test\n// test: ${path}`));
    const l = f.onus("lock", "s1", ...TESTS);
    if (f.has("acceptance/s1/LOCK.json")) { msg = `onus lock wrote a lock for a check that names ${what} (${path})`; break; }
    if (l.exit === 0) { msg = `onus lock ended with exit 0 for a check that names ${what} (${path})`; break; }
    if (!l.all.includes(path)) { msg = `the message of onus lock does not name ${path}: ${last(l.all)}`; break; }
  }
  if (!msg) {
    f.put("acceptance/s1/1-app.mjs", runsTest(`// level: test\n// test: ${TEST}`));
    const l = f.onus("lock", "s1", ...TESTS);
    if (l.exit !== 0 || !f.has("acceptance/s1/LOCK.json")) fixtureError(`the check with a good path is not locked: ${last(l.all)}`);
  }
} finally { f.done(); rmSync(out, { recursive: true, force: true }); }
if (msg) fail(msg);
console.log("onus lock refuses a named test file that is not there, is not in the repository, or is in acceptance/; it names the path and writes no lock.");

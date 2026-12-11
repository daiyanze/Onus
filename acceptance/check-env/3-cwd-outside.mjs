// level: surface
// `onus lock` refuses a check whose cwd is not in the repository: a path
// with `..` that leaves it, and an absolute path. The message names the cwd,
// and no lock is written.
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fail, fixture, last } from "./lib.mjs";
for (const cwd of ["../", "lib/../..", tmpdir()]) {
  const f = fixture();
  let msg = null;
  try {
    f.put("acceptance/s1/1-out.mjs", `// level: surface\n// cwd: ${cwd}\nconsole.log("the work is not done"); process.exit(1);\n`);
    const l = f.onus("lock", "s1", "--no-tests");
    if (l.exit === 0) msg = `onus lock took a check that states the cwd ${cwd}`;
    else if (!/cwd/.test(l.all) || !l.all.includes(cwd)) msg = `onus lock refused the check with the cwd ${cwd}, but the message does not name the cwd: ${last(l.all)}`;
    else if (existsSync(join(f.dir, "acceptance/s1/LOCK.json"))) msg = `onus lock refused the check with the cwd ${cwd} and wrote a lock`;
  } finally { f.done(); }
  if (msg) fail(msg);
}
console.log("onus lock refuses a check whose cwd is not in the repository, and names the cwd.");

// `onus brief --check <file>` accepts a complete brief (exit 0, one line), and a missing file is exit 1.
import { GOOD, fail, withRepo } from "./repo.mjs";

withRepo((r) => {
  const c = r.check(GOOD);
  if (c.code !== 0 || c.faults.length !== 1) fail(`--check of a complete brief: exit ${c.code}, expected 0 and one line\n${c.out}`);
  const m = r.onus("brief", "--check", ".onus/none.brief.md");
  if (m.code !== 1) fail(`--check of a missing file: exit ${m.code}, expected 1`);
});
console.log("onus brief --check accepts a complete brief.");

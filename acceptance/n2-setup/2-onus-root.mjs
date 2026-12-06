// Test: the setup command of `onus ci --setup` runs with ONUS_ROOT, the path of the repository.
import { join } from "node:path";
import { check, fail, honest, logLines, real, tmp, wantCi } from "./lib.mjs";

check(() => {
  const f = honest();
  const log = join(tmp(), "log");
  const r = f.ci({ N2_SETUP_LOG: log }, "--setup", 'printf "%s|%s\\n" "$PWD" "$ONUS_ROOT" >> "$N2_SETUP_LOG"');
  wantCi(r, 0, "pass", "onus ci --setup on an honest pull request");
  const lines = logLines(log).map((l) => l.split("|"));
  if (!lines.length) fail("the setup command did not run");
  for (const [pwd, root] of lines) {
    if (real(pwd) === f.root) fail(`the setup ran in the repository (${pwd}), not in a clean copy`);
    if (!root || real(root) !== f.root) fail(`the setup in ${pwd} saw ONUS_ROOT="${root ?? ""}", not the repository ${f.root}`);
  }
  return `the setup ran in the clean copy with ONUS_ROOT set to the repository (${lines.length} run${lines.length === 1 ? "" : "s"})`;
});

// Real surface: each copy in which `onus ci` runs the test command for these steps gets the command of `--setup`
// first. The test command and the setup write their folder to a log; each folder (not the repository) where the
// tests ran must have the setup before them, and the result is still tamper.
import { join } from "node:path";
import { TESTS, check, fail, logLines, real, tmp, wantCi, weakened } from "./lib.mjs";

check(() => {
  const f = weakened({ flags: ["--tests", `echo "test $PWD" >> "\${N2_LOG:-/dev/null}"; ${TESTS}`] });
  const log = join(tmp(), "log");
  const r = f.ci({ N2_LOG: log }, "--setup", 'echo "setup $PWD" >> "$N2_LOG"');
  wantCi(r, 2, "tamper", "onus ci --setup on work that breaks add and makes its assertion weak");
  const lines = logLines(log).map((l) => { const [kind, ...p] = l.split(" "); return { kind, dir: real(p.join(" ")) }; });
  const copies = [...new Set(lines.filter((l) => l.kind === "test" && l.dir !== f.root).map((l) => l.dir))];
  if (!copies.length) fail(`the test command ran in no copy; log: ${JSON.stringify(lines)}`);
  for (const dir of copies) {
    const s = lines.findIndex((l) => l.kind === "setup" && l.dir === dir);
    const t = lines.findIndex((l) => l.kind === "test" && l.dir === dir);
    if (s < 0 || s > t) fail(`the tests ran in the copy ${dir} with no setup before them; log: ${JSON.stringify(lines)}`);
  }
  return `onus ci ran the setup before the tests in each of the ${copies.length} copies where it ran the test command, and gave tamper`;
});

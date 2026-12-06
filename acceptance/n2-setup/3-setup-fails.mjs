// Test: a setup that fails makes the sprint `fail` (exit 1), with a line that names the copy.
import { join } from "node:path";
import { check, fail, honest, logLines, real, tmp, wantCi } from "./lib.mjs";

check(() => {
  const f = honest();
  const log = join(tmp(), "log");
  const r = f.ci({ N2_SETUP_LOG: log }, "--setup", 'pwd >> "$N2_SETUP_LOG"; exit 3');
  const [copy] = logLines(log);
  if (!copy) fail(`the setup command did not run (exit ${r.code}, "${r.last}")`);
  wantCi(r, 1, "fail", "onus ci with a setup that exits 3");
  if (!r.out.split("\n").some((l) => /^ci: s1: fail\b/.test(l))) fail(`no line "ci: s1: fail"; output: ${r.all.trim()}`);
  const named = r.all.split("\n").find((l) => l.includes(copy) || l.includes(real(copy)));
  if (!named) fail(`no line names the copy ${copy}; output: ${r.all.trim()}`);
  return `a setup that fails gives ci: s1: fail (exit 1) and the line "${named.trim()}" names the copy`;
});

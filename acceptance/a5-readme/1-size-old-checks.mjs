// Criterion: README.md is 220 lines at most. Folded in, as steps that must
// stay true (they hold before the work, so they can have no check of their
// own): each check of acceptance/a1-runtimes and acceptance/a1-status still
// passes. Those check files run as child processes; nothing is imported.
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { EN, ROOT, fail, fixture, lines, ok, read } from "./lib.mjs";

const MAX = 220;
const count = lines(read(EN)).length;

const old = [];
for (const dir of ["acceptance/a1-runtimes", "acceptance/a1-status"]) {
  if (!existsSync(join(ROOT, dir))) fixture(`${dir} is missing`);
  const files = readdirSync(join(ROOT, dir)).filter((f) => /^\d+-.*\.mjs$/.test(f)).sort();
  if (!files.length) fixture(`${dir} has no check file`);
  old.push(...files.map((f) => `${dir}/${f}`));
}
const env = { ...process.env, ONUS_ROOT: ROOT };
const broken = [];
for (const rel of old) {
  const r = spawnSync("node", [join(ROOT, rel)], { cwd: ROOT, encoding: "utf8", env, timeout: 60_000 });
  if (r.status !== 0) broken.push(`${rel} (exit ${r.status ?? r.signal}): ${`${r.stderr ?? ""}${r.stdout ?? ""}`.trim().split("\n")[0]}`);
}

if (broken.length) fail(`${broken.length} of the ${old.length} older checks no longer pass: ${broken.join("; ")}`);
if (count > MAX) fail(`${EN} has ${count} lines; ${MAX} at most`);
ok(`${EN} has ${count} lines (${MAX} at most), and the ${old.length} checks of acceptance/a1-runtimes and acceptance/a1-status still pass`);

// The usage names the three cap flags; the README lock row names them and the Stop hook text names the caps and capped;
// the onus skill's Verify step names capped next to the exit codes.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fail } from "./repo.mjs";

const u = spawnSync(process.execPath, ["scripts/onus.mjs", "help"], { encoding: "utf8" });
for (const f of ["--max-runs", "--max-minutes", "--max-tokens"]) if (!new RegExp(`onus lock <sprint>[^\\n]*${f} <n>`).test(u.stderr)) fail(`the usage of onus lock does not name ${f} <n>:\n${u.stderr}`);
const readme = readFileSync("README.md", "utf8");
const row = readme.split("\n").find((l) => l.startsWith("| `onus lock <sprint> --tests")) ?? fail("no README row for onus lock <sprint> --tests");
for (const f of ["--max-runs", "--max-minutes", "--max-tokens"]) if (!row.includes(f)) fail(`the README lock row does not name ${f}`);
const stop = readme.split("\n").find((l) => l.startsWith("**Stop hook.**")) ?? fail("no Stop hook text in the README");
if (!/\bcaps?\b/.test(stop) || !/`?capped`?/.test(stop)) fail(`the README Stop hook text does not name the caps and capped:\n${stop}`);
const skill = readFileSync("skills/onus/SKILL.md", "utf8");
const step = /6\. \*\*Verify\.\*\*[\s\S]*?(?=\n7\. )/.exec(skill)?.[0] ?? fail("no step 6 in the onus skill");
if (!/3 blocked or capped/.test(step)) fail(`step 6 of the onus skill does not say "3 blocked or capped":\n${step}`);
console.log("The usage, the README lock row and Stop hook text, and the skill's Verify step name the caps and capped.");

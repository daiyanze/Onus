// The usage, the README command list and the onus skill's step 8 (Deliver) each name `onus report` in one line.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fail } from "./repo.mjs";

const one = (where, rows) => { const hit = rows.filter((l) => l.includes("onus report")); if (hit.length !== 1 || !/onus report <sprint>/.test(hit[0]) || !hit[0].includes("--check")) fail(`${where}: expected one line that names \`onus report <sprint>\` and --check, got ${hit.length}:\n${hit.join("\n")}`); };
const u = spawnSync(process.execPath, ["scripts/onus.mjs", "help"], { encoding: "utf8" });
one("the usage", u.stderr.split("\n"));
const readme = readFileSync("README.md", "utf8"), commands = /## Commands\n([\s\S]*?)\n## /.exec(readme)?.[1] ?? fail("no ## Commands in README.md");
one("the README command list", commands.split("\n").filter((l) => l.startsWith("| `onus")));
const step = /8\. \*\*Deliver\.\*\*[\s\S]*?(?=\n## )/.exec(readFileSync("skills/onus/SKILL.md", "utf8"))?.[0] ?? fail("no step 8 in the onus skill");
one("step 8 of the onus skill", step.split("\n"));
console.log("The usage, the README command list and the skill's step 8 each name onus report <sprint> and --check in one line.");

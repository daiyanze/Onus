// The usage line of onus and the README command list name onus guard --hook and onus ci --require-sprint.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fail } from "./repo.mjs";

const r = spawnSync(process.execPath, ["scripts/onus.mjs", "help"], { encoding: "utf8" });
if (r.status !== 1) fail(`onus help: exit ${r.status}, expected 1 with the usage`);
if (!/onus guard --hook/.test(r.stderr)) fail(`the usage does not name onus guard --hook:\n${r.stderr}`);
if (!/onus ci --base <ref>[^\n]*--require-sprint/.test(r.stderr)) fail(`the usage of onus ci does not name --require-sprint:\n${r.stderr}`);
const table = readFileSync("README.md", "utf8").split("\n").filter((l) => l.startsWith("| `onus "));
if (!table.some((l) => /^\| `onus guard --hook`/.test(l))) fail("the README command list has no row for onus guard --hook");
if (!table.some((l) => /^\| `onus ci [^`]*--require-sprint/.test(l))) fail("the README row of onus ci does not name --require-sprint");
console.log("The usage and the README command list name onus guard --hook and onus ci --require-sprint.");

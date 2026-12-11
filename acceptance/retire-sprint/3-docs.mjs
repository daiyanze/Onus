// level: structure
// docs/reference.md and acceptance/RETIRED.md state the form of the sprint line.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, fail } from "./lib.mjs";
for (const f of ["docs/reference.md", "acceptance/RETIRED.md"]) if (!readFileSync(join(ROOT, f), "utf8").includes("- acceptance/<sprint>/:")) fail(`${f} does not state the line \`- acceptance/<sprint>/:\``);
console.log("docs/reference.md and acceptance/RETIRED.md state the line `- acceptance/<sprint>/:` that retires a sprint.");

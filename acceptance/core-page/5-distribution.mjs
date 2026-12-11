// level: structure
// The version is 0.24.0 in package.json and plugin.json; the bench's PLUGIN list takes skills/lead; AGENTS.md,
// README.md and docs/reference.md name the skill `lead`.
import { fail, read } from "./lib.mjs";
for (const f of ["package.json", ".claude-plugin/plugin.json"]) if (JSON.parse(read(f)).version !== "0.24.0") fail(`${f}: the version is ${JSON.parse(read(f)).version}, wanted 0.24.0`);
const m = /const PLUGIN = \[([^\]]*)\]/.exec(read("bench/lib/method.mjs") ?? "");
if (!m || !m[1].includes('"skills/lead"')) fail("bench/lib/method.mjs: PLUGIN does not name skills/lead");
for (const f of ["AGENTS.md", "README.md", "docs/reference.md"]) if (!/`\/?lead`/.test(read(f) ?? "")) fail(`${f} does not name the skill \`lead\``);
console.log("The version is 0.24.0, the bench's plugin takes skills/lead, and AGENTS.md, README.md and docs/reference.md name the skill lead.");

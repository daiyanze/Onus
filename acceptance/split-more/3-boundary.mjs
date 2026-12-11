// level: structure
// The boundary: onus.mjs and onus-more.mjs have no static import of onus-lead.mjs; onus-lead.mjs exports brief,
// examine and tokens and onus-more.mjs does not; the plugin script and the bench's file lists name the new file.
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, fail } from "./lib.mjs";
const read = (f) => readFileSync(join(ROOT, f), "utf8");
if (!existsSync(join(ROOT, "scripts/onus-lead.mjs"))) fail("no file scripts/onus-lead.mjs");
for (const f of ["scripts/onus.mjs", "scripts/onus-more.mjs"]) if (/^import\b[^\n]*onus-lead\.mjs/m.test(read(f)) || /\bfrom\s+["']\.\/onus-lead\.mjs["']/.test(read(f))) fail(`${f} has a static import of onus-lead.mjs`);
const lead = await import(pathToFileURL(join(ROOT, "scripts/onus-lead.mjs")).href), more = await import(pathToFileURL(join(ROOT, "scripts/onus-more.mjs")).href);
for (const n of ["brief", "sprintBrief", "examine", "dropFinding", "tokens", "opened", "main"]) if (typeof lead[n] !== "function") fail(`scripts/onus-lead.mjs does not export ${n}`);
for (const n of ["brief", "sprintBrief", "examine", "dropFinding", "tokens", "opened"]) if (n in more) fail(`scripts/onus-more.mjs still exports ${n}`);
for (const n of ["ci", "status", "voidCheck", "lockRules", "coverage"]) if (typeof more[n] !== "function") fail(`scripts/onus-more.mjs does not export ${n}: the gate stays there`);
const plugin = JSON.parse(read("package.json")).scripts.plugin;
if (!plugin.includes("scripts/onus-lead.mjs")) fail("the plugin script of package.json does not take scripts/onus-lead.mjs");
const method = read("bench/lib/method.mjs");
for (const name of ["CORE", "PLUGIN"]) { const m = new RegExp(`const ${name} = \\[([^\\]]*)\\]`).exec(method); if (!m || !m[1].includes("scripts/onus-lead.mjs")) fail(`bench/lib/method.mjs: ${name} does not name scripts/onus-lead.mjs`); }
console.log("The core has no static import of onus-lead.mjs, which holds brief, examine and tokens; the plugin and the bench take the file.");

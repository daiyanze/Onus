// level: surface
// `npm run check` is the version check alone and passes; check.yml has no Bun job; markdown-it is no dependency and
// is not in package-lock.json; the plugin script packs onus.mjs, onus-more.mjs and onus-probe.mjs and no removed file.
import { ROOT, fail, read, sh } from "./lib.mjs";
const pkg = JSON.parse(read("package.json"));
if (pkg.scripts.check !== "node scripts/check-version.mjs") fail(`the check script is "${pkg.scripts.check}", not "node scripts/check-version.mjs"`);
if ("markdown-it" in (pkg.devDependencies ?? {}) || "markdown-it" in (pkg.dependencies ?? {})) fail("package.json still has markdown-it");
const lockfile = JSON.parse(read("package-lock.json"));
const left = Object.keys(lockfile.packages ?? {}).filter((p) => /node_modules\/(markdown-it|linkify-it|mdurl|uc\.micro|punycode\.js|entities)$/.test(p));
if (left.length) fail(`package-lock.json still has ${left.join(", ")}`);
const yml = read(".github/workflows/check.yml") ?? fail(".github/workflows/check.yml is missing");
if (/setup-bun|^\s*bun[\w-]*:\s*$/m.test(yml)) fail("check.yml still has a Bun job");
const plugin = pkg.scripts.plugin ?? fail("package.json has no plugin script");
for (const f of ["scripts/onus.mjs", "scripts/onus-more.mjs", "scripts/onus-probe.mjs"]) if (!plugin.includes(f)) fail(`the plugin script does not pack ${f}`);
for (const f of ["onus-lead.mjs", "token-audit.mjs"]) if (plugin.includes(f)) fail(`the plugin script still packs ${f}`);
const r = sh(ROOT, "npm", "run", "check", "--silent");
if (r.exit !== 0) fail(`npm run check gave exit ${r.exit}: ${r.all.trim().slice(-300)}`);
console.log("npm run check runs the version check alone and passes; no Bun job, no markdown-it; the plugin packs the three core scripts only.");

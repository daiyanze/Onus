// AGENTS.md sends work through /onus and lists no removed skill as shipped;
// the check and test scripts and the CI workflow name no path under the old skills.
import { fail, oldGatePaths, oldInBackticks, pass, read, readJson } from "./lib.mjs";

const agents = read("AGENTS.md");
const scripts = readJson("package.json").scripts ?? {};
const workflow = read(".github/workflows/check.yml");

if (!/(?<![\w/.-])\/onus(?![\w./-])/.test(agents)) fail("AGENTS.md does not name `/onus` as the way to work here");

// The section "What this is", or the text before the second `## ` heading.
const parts = agents.split(/^## /m);
const what = parts.find((p) => /^what this is/i.test(p)) ?? parts.slice(0, 2).join("");
const listed = oldInBackticks(what);
if (listed.length) fail(`AGENTS.md "What this is" still lists removed skills: ${listed.join(", ")}`);

for (const name of ["check", "test"]) {
  if (typeof scripts[name] !== "string") fail(`package.json has no \`${name}\` script`);
  const old = oldGatePaths(scripts[name]);
  if (old.length) fail(`package.json script \`${name}\` still names ${old.join(", ")}`);
}
const old = oldGatePaths(workflow);
if (old.length) fail(`.github/workflows/check.yml still names ${old.join(", ")}`);
pass("AGENTS.md names /onus and lists no removed skill as shipped; check, test and check.yml name no path under skills/charter, skills/brief or skills/exhibit");

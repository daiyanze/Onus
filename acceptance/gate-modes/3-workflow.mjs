// The gate workflow has a `mode` input whose default is enforce and that goes to `onus ci --mode`;
// README names the three modes off, observe and enforce.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fail } from "./repo.mjs";

const root = process.env.ONUS_ROOT ?? process.cwd();
const wf = readFileSync(join(root, ".github", "workflows", "onus-verify.yml"), "utf8");
const input = /\n {6}mode:\n((?: {8}.*\n)+)/.exec(wf);
if (!input || !/default:\s*['"]?enforce['"]?/.test(input[1])) fail("onus-verify.yml has no input mode with default enforce");
if (!/--mode\s+"?\$\{?MODE\}?"?/.test(wf) || !/MODE:\s*\$\{\{\s*inputs\.mode\s*\}\}/.test(wf)) fail("onus-verify.yml does not give inputs.mode to onus ci --mode");
const readme = readFileSync(join(root, "README.md"), "utf8");
for (const m of ["off", "observe", "enforce"]) if (!new RegExp("`" + m + "`").test(readme)) fail(`README.md does not name the mode \`${m}\``);
console.log("The gate workflow takes a mode (default enforce) to onus ci --mode, and README names off, observe and enforce.");

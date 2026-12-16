// README names onus risks and the line format of acceptance/RISKS.md; the onus skill tells the agent to run it before verify.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fail } from "./repo.mjs";

const root = process.env.ONUS_ROOT ?? process.cwd();
const readme = readFileSync(join(root, "README.md"), "utf8");
if (!readme.includes("onus risks <sprint>") || !readme.includes("acceptance/RISKS.md") || !readme.includes("RISK-ANSWERS.md")) fail("README does not name onus risks <sprint>, acceptance/RISKS.md and RISK-ANSWERS.md");
if (!/- <id> \| <path glob or \/regex\/> \| <question> \| from: /.test(readme)) fail("README does not give the line format of acceptance/RISKS.md");
const skill = readFileSync(join(root, "skills", "onus", "SKILL.md"), "utf8");
const step = /^6\. \*\*Verify[\s\S]*?(?=^\d+\. \*\*|^## )/m.exec(skill)?.[0] ?? "";
if (!/onus risks/.test(step)) fail("step 6 (Verify) of the onus skill does not tell the agent to run onus risks");
console.log("README names onus risks and the RISKS.md format, and the onus skill runs it before verify.");

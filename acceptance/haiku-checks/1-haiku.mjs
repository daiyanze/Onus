// The checks skill gives the writing of the check files to a Haiku subagent when the agent can choose its model, and the main agent
// then reads, tightens and runs each check; with no such subagent, the agent writes them itself.
import { readFileSync } from "node:fs";
import { join } from "node:path";

const t = readFileSync(join(process.env.ONUS_ROOT ?? process.cwd(), "skills", "checks", "SKILL.md"), "utf8").replace(/\s+/g, " ");
const fail = (l) => { console.log(l); process.exit(1); };
if (!/subagent[^.]*\bhaiku\b|\bhaiku\b[^.]*subagent/i.test(t)) fail("the checks skill does not give the check files to a Haiku subagent");
if (!/read each check/i.test(t)) fail("the checks skill does not say that the main agent reads each check after the subagent");
if (!/no such subagent[^.]*(yourself|itself)/i.test(t)) fail("the checks skill does not say what to do with no such subagent");
console.log("The checks skill has a Haiku subagent write the check files, and the main agent reads and runs each.");

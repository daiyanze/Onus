// The checks skill orders the Haiku subagent when the Agent tool is there: the main agent does not write the check files itself.
import { readFileSync } from "node:fs";
import { join } from "node:path";

const t = readFileSync(join(process.env.ONUS_ROOT ?? process.cwd(), "skills", "checks", "SKILL.md"), "utf8").replace(/\s+/g, " ");
const fail = (l) => { console.log(l); process.exit(1); };
if (/A cheaper model can write the check files/.test(t)) fail("the checks skill still makes the Haiku subagent optional");
if (!/(do not|never) write the check files yourself[^.]*Agent tool/i.test(t)) fail("the checks skill does not order: with the Agent tool, do not write the check files yourself");
console.log("The checks skill orders a Haiku subagent to write the check files when the Agent tool is there.");

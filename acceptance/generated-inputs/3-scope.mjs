// The checks skill uses generated inputs only when the request has such a requirement, not for each check.
import { fail, skill } from "./skill.mjs";

const s = /## [^\n]*(?:generated|inputs that you did not pick)[\s\S]*?(?=\n## |$)/i.exec(skill("checks"))?.[0] ?? "";
if (!s) fail("the checks skill has no section on generated inputs");
if (!/only when|only for/i.test(s) || !/not (?:for )?(?:each|every) check/i.test(s)) fail("the section on generated inputs does not limit them to requests that need them (not each check)");
console.log("The checks skill uses generated inputs only for a requirement that needs them, not for each check.");

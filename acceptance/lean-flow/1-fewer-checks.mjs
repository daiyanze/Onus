// The checks skill asks for a check only for new behaviour: an old behaviour that a project test covers gets no check.
// It asks for the scratch implementation only for a check that asserts a value that the agent computed itself.
import { fail, skill } from "./skill.mjs";

const t = skill("checks").replace(/\s+/g, " ");
if (!/check only for new behaviou?r/i.test(t)) fail("the checks skill does not say: a check only for new behaviour");
if (!/project test (?:that )?covers[^.]*(?:no check|not a check|write no)/i.test(t)) fail("the checks skill does not say: an old behaviour that a project test covers gets no check");
const five = /## 5\.[\s\S]*?(?=## |$)/.exec(skill("checks"))?.[0].replace(/\s+/g, " ") ?? "";
if (!/scratch implementation/i.test(five) || !/only (?:for|when)[^.]*computed/i.test(five)) fail("step 5 of the checks skill does not limit the scratch implementation to a value that you computed");
console.log("The checks skill asks for checks only for new behaviour, and for a scratch implementation only for a computed value.");

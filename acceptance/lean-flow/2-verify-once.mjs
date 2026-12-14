// The onus skill (Verify) and the auto worker prompt: while working, run single check files; run `onus verify` once, when they pass.
import { fail, skill, step } from "./skill.mjs";

const v = step(skill("onus"), "Verify").replace(/\s+/g, " ");
if (!v) fail("the onus skill has no step Verify");
if (!/single check|one check file|each check file/i.test(v) || !/onus verify <sprint>`? once/i.test(v)) fail(`the Verify step does not say: single checks while working, onus verify once\n${v}`);
if (/until it passes/i.test(v) && !/once/i.test(v)) fail("the Verify step still asks for verify runs until it passes");
const prompt = (/The worker prompt[\s\S]*?(?=^## )/m.exec(skill("auto"))?.[0] ?? "").replace(/\s+/g, " ").replace(/> /g, "");
if (!/single check|one check file|each check file/i.test(prompt) || !/onus verify <sprint>`? once/i.test(prompt)) fail(`the auto worker prompt does not say: single checks while working, onus verify once\n${prompt}`);
console.log("The onus skill and the auto worker prompt run single checks while working and onus verify once.");

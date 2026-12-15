// The auto skill starts each worker with --model haiku, and the person can change the model, as the mode and the budget.
import { readFileSync } from "node:fs";
import { join } from "node:path";

const t = readFileSync(join(process.env.ONUS_ROOT ?? process.cwd(), "skills", "auto", "SKILL.md"), "utf8");
const fail = (l) => { console.log(l); process.exit(1); };
const cmd = /```sh\n([\s\S]*?)```/.exec(t)?.[1] ?? "";
if (!/claude -p[\s\S]*--model haiku/.test(cmd)) fail(`the worker command has no --model haiku:\n${cmd}`);
if (!/person can change[^.]*model/i.test(t.replace(/\s+/g, " "))) fail("the auto skill does not say that the person can change the model");
console.log("The auto skill starts each worker with --model haiku, and the person can change the model.");

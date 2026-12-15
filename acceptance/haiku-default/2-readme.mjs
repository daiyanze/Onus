// The README recommends Haiku for the work with Onus (claude --model haiku), with the measured cost against Sonnet, and says the limit
// of the measure (the tasks did not make plain Haiku fail).
import { readFileSync } from "node:fs";
import { join } from "node:path";

const t = readFileSync(join(process.env.ONUS_ROOT ?? process.cwd(), "README.md"), "utf8").replace(/\s+/g, " ");
const fail = (l) => { console.log(l); process.exit(1); };
if (!/--model haiku/.test(t)) fail("the README does not show --model haiku");
if (!/Haiku[^.]*Onus[^.]*\$0\.0\d/i.test(t) || !/Sonnet[^.]*\$0\.[23]\d/i.test(t)) fail("the README does not give the measured cost of Haiku with Onus against Sonnet");
if (!/plain Haiku|Haiku without Onus/i.test(t)) fail("the README does not say the limit: the tasks did not make Haiku without Onus fail");
console.log("The README recommends Haiku with Onus, with the measured cost and its limit.");

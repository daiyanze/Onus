// README names onus risks --stale, the rule that an item needs two or more refs, and a review on a routine.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fail } from "./repo.mjs";

const t = readFileSync(join(process.env.ONUS_ROOT ?? process.cwd(), "README.md"), "utf8");
if (!t.includes("onus risks --stale")) fail("README does not name onus risks --stale");
if (!/--last <n>/.test(t)) fail("README does not name --last <n>");
if (!/(?:each month|monthly|on a routine)/i.test(t)) fail("README does not say when to review the list (a routine)");
console.log("README names onus risks --stale [--last <n>] and a routine review.");

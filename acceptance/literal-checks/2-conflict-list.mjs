// The checks skill asks, before the lock, for the requirements that cannot all hold for the same input, and for one line
// `- conflict: R<a> vs R<b>: <the input where they disagree>` in COVERAGE.md for each such pair.
import { fail, skill } from "./skill.mjs";

const t = skill("checks").replace(/\s+/g, " ");
if (!/before the lock[^.]*cannot all hold for the same input/i.test(t)) fail("the checks skill does not say: before the lock, look for requirements that cannot all hold for the same input");
if (!t.includes("`- conflict: R<a> vs R<b>: <the input where they disagree>`")) fail("the checks skill does not give the line - conflict: R<a> vs R<b>: <the input where they disagree>");
const para = t.split("`- conflict: R<a> vs R<b>")[0].split(/## /).at(-1);
if (!/COVERAGE\.md/.test(para)) fail("the checks skill does not put the conflict line in COVERAGE.md");
console.log("The checks skill names each pair of requirements that cannot hold together in COVERAGE.md, before the lock.");

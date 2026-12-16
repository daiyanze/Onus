// The checks skill asks for a property check when a requirement holds for every input (round trip, invariant, idempotent,
// same result as a naive version): a seeded random loop over a few hundred inputs that prints the seed on a fail,
// with no new package unless the project already has fast-check or Hypothesis.
import { fail, skill } from "./skill.mjs";

const t = skill("checks").replace(/\s+/g, " ");
if (!/property check/i.test(t)) fail("the checks skill does not name a property check");
for (const w of ["round trip", "invariant", "idempotent", "naive"]) if (!t.toLowerCase().includes(w)) fail(`the checks skill does not name the property kind: ${w}`);
if (!/seed/i.test(t) || !/print[^.]*seed|seed[^.]*print/i.test(t)) fail("the checks skill does not say: print the seed on a fail");
if (!/hundred/i.test(t)) fail("the checks skill does not say how many inputs (a few hundred)");
if (!/fast-check/i.test(t) || !/hypothesis/i.test(t) || !/no new (?:package|dependency)/i.test(t)) fail("the checks skill does not say: no new package unless the project has fast-check or Hypothesis");
console.log("The checks skill asks for a seeded property check over a few hundred inputs, seed printed on a fail, no new package.");

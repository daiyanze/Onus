// The checks skill asks for the check of each requirement from the request's own words and from each example of the request,
// asserted as written, and forbids a narrowed reading that makes one requirement fit another.
import { fail, skill } from "./skill.mjs";

const t = skill("checks").replace(/\s+/g, " ");
if (!/from the (?:request's own words|words of the request)/i.test(t)) fail("the checks skill does not say: write the check of each requirement from the request's own words");
if (!/example[^.]*request[^.]*assert it as written|example[^.]*assert it as written/i.test(t)) fail("the checks skill does not say: a request example is a value of the request, assert it as written");
if (!/not narrow a requirement[^.]*reading[^.]*(?:fit|agree)/i.test(t)) fail("the checks skill does not say: do not narrow a requirement to a reading that makes it fit another one");
console.log("The checks skill asks for literal checks: the request's own words and its examples as written, no narrowed reading.");

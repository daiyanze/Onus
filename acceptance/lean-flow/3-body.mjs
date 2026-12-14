// The onus skill (Deliver), the ship skill and the auto skill make the PR body with `onus report <sprint> --check <file> --body`.
import { fail, skill, step } from "./skill.mjs";

const body = /onus report <sprint> --check <[^>]+> --body/;
const deliver = step(skill("onus"), "Deliver");
if (!body.test(deliver)) fail(`the Deliver step of the onus skill does not use --check <file> --body\n${deliver}`);
for (const name of ["ship", "auto"]) if (!body.test(skill(name))) fail(`the ${name} skill does not make the PR body with onus report <sprint> --check <file> --body`);
if (/a blank line, the report, `<\/details>`/.test(skill("ship"))) fail("the ship skill still builds the details block by hand");
console.log("The onus, ship and auto skills make the PR body with onus report --check --body.");

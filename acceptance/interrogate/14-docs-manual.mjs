// The README says the person starts interrogate (like blast-radius and correct), not ship or auto; AGENTS.md says the person starts the last three.
import { read, flat, fail } from "./doc.mjs";

const readme = flat(read("README.md")), agents = flat(read("AGENTS.md"));
if (/`ship` and `auto` run `interrogate`/i.test(readme)) fail("the README still says ship and auto run interrogate");
if (!/You start `interrogate`, `blast-radius` and `correct`/.test(readme)) fail("the README does not say: You start `interrogate`, `blast-radius` and `correct`");
if (!/`interrogate`, `blast-radius`, `correct`; the last three[^)]*the person starts them/.test(agents)) fail("AGENTS.md does not say the person starts interrogate, blast-radius and correct");
console.log("README and AGENTS.md list interrogate as a manual helper, like blast-radius and correct.");

// The flow uses the brief: onus step 2 copies it to acceptance/<sprint>/BRIEF.md (the lock checks it); checks makes each Evidence
// line a requirement; split runs onus brief --check first and asks only what the brief leaves open; README lists /onus:brief
// and the command; AGENTS names brief; the USAGE of the script names onus brief.
import { read, flat, need, fail } from "./doc.mjs";

const onus = flat(read("skills/onus/SKILL.md")), checks = flat(read("skills/checks/SKILL.md")), split = flat(read("skills/split/SKILL.md"));
need("skills/onus/SKILL.md", onus, "that a brief is copied to acceptance/<sprint>/BRIEF.md", /brief[^.]*acceptance\/<sprint>\/BRIEF·md/i);
need("skills/checks/SKILL.md", checks, "that each Evidence line of a brief is a requirement", /Evidence line[^.]*requirement/i);
need("skills/split/SKILL.md", split, "that split runs onus brief --check and asks only what the brief leaves open", /onus brief --check/, /only what the brief leaves open/i);
const readme = read("README.md");
need("README.md", readme, "the /onus:brief skill and the onus brief command", /\/onus:brief/, /onus brief --check/);
need("AGENTS.md", read("AGENTS.md"), "the brief skill", /`brief`/);
const usage = /const USAGE = "([^\n]*)";/.exec(read("scripts/onus.mjs"))?.[1] ?? fail("no USAGE in scripts/onus.mjs");
if (!/onus brief <name> \| onus brief --check <file>/.test(usage)) fail("USAGE does not name: onus brief <name> | onus brief --check <file>");
console.log("onus, checks and split use the brief; README, AGENTS and USAGE name it.");

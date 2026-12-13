// The ship skill: with no CI or no required status, green is the orchestrator's own onus verify pass and the project tests pass, and the PR says no CI ran.
import { flat, need } from "./skill.mjs";

const FILE = "skills/ship/SKILL.md", text = flat(FILE);
need(FILE, text, "the case of no CI or no required status", /no CI or no required (status|check)/i);
need(FILE, text, "that green is the own onus verify pass and the project tests", /own `onus verify[^`]*`[^.]*tests? pass/i);
need(FILE, text, "that the PR says no CI ran", /no CI ran/i);
console.log("The ship skill counts its own verify and the tests as green when there is no CI, and says in the PR that no CI ran.");

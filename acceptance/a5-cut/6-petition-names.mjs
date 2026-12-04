// skills/petition names no removed skill as a skill of the project.
import { fail, oldInBackticks, pass, read } from "./lib.mjs";

const text = read("skills/petition/SKILL.md");
const old = oldInBackticks(text);
if (old.length) fail(`skills/petition/SKILL.md still names removed skills: ${old.join(", ")}`);
pass("skills/petition/SKILL.md names none of the seven removed skills");

// skills/onus/SKILL.md names the second way to start the author: a new session
// of the runtime with no screen (any wording: "headless", "no screen",
// "new session", `claude -p`, `codex exec`, ...).
// Folded in, true today and must stay true: SKILL.md is 80 lines at most, and
// what the checks of acceptance/a1-skill ask of SKILL.md.
import { SKILL, fail, flat, read, skillStillTrue } from "./lib.mjs";
const text = flat(read(SKILL));
const WAY = /headless|non-?interactive|\b(no|without( a)?) (screen|ui|window|terminal|tui)\b|\b(new|fresh|second|separate|other|another) (\w+ ){0,3}sessions?\b|\bsessions? of the runtime\b|`claude (-p|--print)\b|`codex exec\b/i;
const m = WAY.exec(text);
if (!m) fail(`${SKILL} does not name a second way to start the author: a new session of the runtime with no screen (for example "headless", "new session", \`claude -p\`, \`codex exec\`)`);
const still = skillStillTrue();
console.log(`ok: ${SKILL} names a second way to start the author ("${m[0].trim()}"); ${still}`);

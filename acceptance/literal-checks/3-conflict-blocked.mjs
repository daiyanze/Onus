// The onus skill: a conflict between requirements is a criterion that the work cannot satisfy. The agent does not settle it
// (no "R4 wins", no "read as"), locks the literal checks of both, does the other work, writes BLOCKED.md and stops; never done
// while a conflict is open.
import { fail, skill } from "./skill.mjs";

const t = skill("onus").replace(/\s+/g, " ");
const need = (what, re) => { if (!re.test(t)) fail(`the onus skill does not say: ${what}`); };
need("a conflict between requirements is a criterion that the work cannot satisfy", /conflict between (?:two )?requirements[^.]*cannot satisfy/i);
need("do not settle it yourself (no 'R4 wins', no 'read as')", /do not settle it yourself[^.]*R\d+ wins[^.]*read as/i);
need("lock the literal checks of both requirements", /lock the literal checks? of (?:both|each of the two)/i);
need("do all the other work, then write BLOCKED.md and stop", /do all the other work[^.]*BLOCKED\.md[^.]*stop/i);
need("criterion: both requirements", /criterion:`? both requirements/i);
need("missing: a decision of the person on which one holds", /missing:`? a decision of the person[^.]*which one holds/i);
need("tried: the input where they disagree", /tried:`? the input where they disagree/i);
need("never report done while a conflict is open", /never report done while a conflict is open/i);
console.log("The onus skill stops on a conflict between requirements: both literal checks locked, BLOCKED.md, never done.");

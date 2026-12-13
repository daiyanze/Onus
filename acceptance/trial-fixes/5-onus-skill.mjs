// The onus skill: step 6 says that a sprint of an epic runs onus ci --base origin/sprint/<epic>, fetched first, not the
// base branch. Step 7 says that a locked check of an earlier sprint that the work makes fail for a good reason is voided
// with --replace in that sprint, and acceptance/<that sprint>/ is committed alone.
import { flat, need, part } from "./skill.mjs";

const FILE = "skills/onus/SKILL.md", text = flat(FILE);
const six = part(FILE, text, /\*\*Verify\.\*\*/, /7\. \*\*/), seven = part(FILE, text, /7\. \*\*[^*]+\*\*/, /8\. \*\*/);
need(FILE, six, "in step 6 that a sprint of an epic runs onus ci --base origin/sprint/<epic>", /epic/i, /`onus ci --base origin\/sprint\/<epic>`/);
need(FILE, six, "in step 6 to fetch it first", /fetch/i);
need(FILE, six, "in step 6 not the base branch", /not[^.]*base branch/i);
need(FILE, seven, "in step 7 a locked check of an earlier sprint", /earlier sprint/i);
need(FILE, seven, "in step 7 to void it with --replace in that sprint", /`onus void <that sprint>[^`]*--replace[^`]*`|--replace[^.]*that sprint|that sprint[^.]*--replace/i);
need(FILE, seven, "in step 7 to commit acceptance/<that sprint>/ alone", /`acceptance\/<that sprint>\/` alone/);
console.log("The onus skill says: a sprint of an epic runs onus ci against origin/sprint/<epic>; a check of an earlier sprint is voided with --replace there.");

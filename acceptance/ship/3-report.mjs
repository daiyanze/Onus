// The report: `onus report <sprint>`, fill only its slots, `onus report <sprint> --check <file>` until exit 0. Only
// results a person can see, not the process; no praise words; no repeat of the script's numbers.
import { need } from "./skill.mjs";

need("the command onus report <sprint>", /`onus report <sprint>`/);
need("to fill only its slots", /fill only (its|the) slots/i);
need("the check onus report <sprint> --check <file> until exit 0", /`onus report <sprint> --check <file>`[^.]*until it exits 0/i);
need("to write only results a person can see, not the process", /results that a person can see/i, /not the process/i);
need("no praise words", /no praise/i);
need("not to repeat the numbers of the script", /(do not|never) repeat[^.]*numbers/i);
console.log("The ship skill fills the slots of onus report, runs --check until exit 0, and writes only visible results, short.");

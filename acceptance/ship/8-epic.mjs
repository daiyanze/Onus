// The epic: when each sprint is merged into sprint/<epic>, one PR from sprint/<epic> to the base with a table
// sprint | result | PR | one sentence and at most 3 lines of what the person must do, merged by the same rule.
import { need } from "./skill.mjs";

need("the trigger: each sprint merged into sprint/<epic>", /each sprint[^.]*merged into `sprint\/<epic>`/i);
need("one PR from sprint/<epic> to the base", /one PR from `sprint\/<epic>` to the base/i);
need("the table columns", /\|\s*sprint\s*\|\s*result\s*\|\s*PR\s*\|\s*one sentence\s*\|/);
need("at most 3 lines of what the person must do", /at most (3|three) lines/i, /person must do/i);
need("to merge it by the merge rule", /merge it by/i);
console.log("The ship skill opens one epic PR with the sprint table and at most 3 lines for the person, and merges it by rule.");

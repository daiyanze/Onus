// Split: a sprint is one change that a user can observe and that is accepted alone, about 300 changed lines or less;
// each sprint names the sprints it comes after and whether it can run in parallel.
import { need } from "./skill.mjs";

need("that a sprint is a change a user can observe", /user can (observe|see)/i);
need("that a sprint can be accepted alone", /accepted alone/i);
need("the size of about 300 changed lines", /300 changed lines|300 lines/i);
need("that each sprint names the sprints it comes after", /comes? after|`after`/i);
need("that each sprint says whether it can run in parallel", /in parallel|`parallel`/i);
console.log("The split skill makes sprints that a user can observe, accepted alone, about 300 lines, with after and parallel.");

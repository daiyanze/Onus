// Start: only when `onus verify <sprint>` passes; else go back to the work, step 6 of the onus skill.
import { need } from "./skill.mjs";

need("to start only when onus verify passes", /only when `onus verify <sprint>` passes/i);
need("to go back to the work otherwise, step 6 of the onus skill", /back to the work/i, /step 6/i);
console.log("The ship skill starts only when onus verify passes, else it goes back to the work at step 6.");

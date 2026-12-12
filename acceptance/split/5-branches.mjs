// Branches: sprint/<epic> from the base holds the plan file; onus/<sprint> from sprint/<epic>, its PR to sprint/<epic>;
// at the end one PR from sprint/<epic> to the base.
import { need } from "./skill.mjs";

need("the branch sprint/<epic> from the base branch", /`sprint\/<epic>`[^.]*from the base/i);
need("that sprint/<epic> holds the plan file", /`sprint\/<epic>`[^.]*(holds|has)[^.]*plan file|plan file[^.]*on `sprint\/<epic>`/i);
need("the branch onus/<sprint> from sprint/<epic>", /`onus\/<sprint>`[^.]*from `sprint\/<epic>`/i);
need("that a sprint's PR goes to sprint/<epic>", /PR[^.]*(goes )?to `sprint\/<epic>`/i);
need("one PR from sprint/<epic> to the base at the end", /one PR[^.]*from `sprint\/<epic>` to the base/i);
console.log("The split skill names sprint/<epic> from the base, onus/<sprint> from it, PRs to sprint/<epic>, and one PR to the base.");

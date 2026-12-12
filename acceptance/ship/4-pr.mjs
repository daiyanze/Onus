// The PR: base sprint/<epic> when the sprint is in a plan file .onus/<epic>.md, else the base branch; the body is the
// checked report, with the full onus verify report under it in a <details> block.
import { need } from "./skill.mjs";

need("the base sprint/<epic> when the sprint is in .onus/<epic>.md", /`sprint\/<epic>`[^.]*\.onus\/<epic>\.md/);
need("else the base branch", /else[^.]*the base branch/i);
need("that the PR body is the checked report", /body is the checked report/i);
need("the full onus verify report in a <details> block", /full `onus verify` report/i, /`<details>`/);
console.log("The ship skill opens the PR to sprint/<epic> or the base, with the checked report and the verify report in <details>.");

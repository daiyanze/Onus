// After the merge: the sprint's status merged in .onus/<epic>.md, and the one-line result in the exact form.
import { need } from "./skill.mjs";

need("to set the status merged in .onus/<epic>.md", /`merged`[^.]*`\.onus\/<epic>\.md`|`\.onus\/<epic>\.md`[^.]*`merged`/);
need("the one-line result", /one-line result/i, /`<sprint>: <result>, <passed>\/<total> checks, <runs> runs, <minutes> min, PR #<n>`/);
console.log("The ship skill sets the sprint to merged in the plan file and posts the one-line result.");

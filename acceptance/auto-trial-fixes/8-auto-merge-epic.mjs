// The auto skill: before a dependent sprint's worker starts, the latest sprint/<epic> is merged into its onus/<sprint> worktree.
import { flat, need } from "./skill.mjs";

const FILE = "skills/auto/SKILL.md", text = flat(FILE);
need(FILE, text, "to merge the latest sprint/<epic> into onus/<sprint> before the worker starts",
  /merge[^.]*`sprint\/<epic>`[^.]*into[^.]*`onus\/<sprint>`/i);
need(FILE, text, "that it happens before the worker starts", /before[^.]*worker[^.]*start|before you start[^.]*worker/i);
console.log("The auto skill merges the latest sprint/<epic> into onus/<sprint> before a dependent worker starts.");

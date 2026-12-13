// The auto skill: on a restart, read the plan file and each sprint's state, go on from the first step that is not done, and do not do a finished sprint again.
import { flat, need } from "./skill.mjs";

const FILE = "skills/auto/SKILL.md", text = flat(FILE);
need(FILE, text, "a rule for a restart or resume", /restart|resume/i);
need(FILE, text, "the state to read: plan file, LOCK.json, verify, BLOCKED.md, PR", /`\.onus\/<epic>\.md`/, /LOCK\.json/, /BLOCKED\.md/);
need(FILE, text, "to go on from the first step that is not done", /first (unfinished|step that is not done)/i);
need(FILE, text, "not to do a finished sprint again", /(do not|never) (redo|do) a (finished|merged|done) sprint/i);
console.log("The auto skill resumes from the first unfinished step and does not do a finished sprint again.");

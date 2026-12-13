// The split skill: a status change in the plan file .onus/<epic>.md is committed on sprint/<epic>, not in a sprint worktree.
import { flat, need } from "./skill.mjs";

const FILE = "skills/split/SKILL.md", text = flat(FILE);
need(FILE, text, "that status changes are committed on sprint/<epic>, not in a sprint worktree",
  /status[^.]*`sprint\/<epic>`[^.]*not (in|on) (a|the|any) sprint (worktree|branch)/i);
console.log("The split skill commits each status change of the plan file on sprint/<epic>, not in a sprint worktree.");

// The split skill: one git worktree for each sprint (git worktree add <path> -b onus/<sprint> sprint/<epic>), so that a
// sprint folder that is not committed does not follow a branch switch; the status is planned until the confirmation;
// each onus/<sprint> is pushed after its plan commit.
import { flat, need } from "./skill.mjs";

const FILE = "skills/split/SKILL.md", text = flat(FILE);
need(FILE, text, "the command git worktree add <path> -b onus/<sprint> sprint/<epic>", /`git worktree add <path> -b onus\/<sprint> sprint\/<epic>`/);
need(FILE, text, "one worktree for each sprint", /(one|a) (git )?worktree (for|of) each sprint/i);
need(FILE, text, "why: a folder that is not committed follows a branch switch", /not committed[^.]*branch|branch[^.]*not committed/i);
need(FILE, text, "the status planned until the confirmation", /`planned`[^.]*until[^.]*confirm/i);
need(FILE, text, "to push each onus/<sprint> after its plan commit", /[Pp]ush[^.]*`onus\/<sprint>`[^.]*after[^.]*plan commit|plan commit[^.]*then push[^.]*`onus\/<sprint>`/);
console.log("The split skill makes one git worktree for each sprint, keeps the status planned until the confirmation, and pushes after each plan commit.");

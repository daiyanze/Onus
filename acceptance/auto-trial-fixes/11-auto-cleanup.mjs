// The auto skill: after the epic PR merges, remove the sprint worktrees and the merged onus/<sprint> branches (local and remote); logs stay outside the repository and the person is told where.
import { flat, need } from "./skill.mjs";

const FILE = "skills/auto/SKILL.md", text = flat(FILE);
need(FILE, text, "to remove the sprint worktrees", /git worktree remove|remove[^.]*worktrees/i);
need(FILE, text, "to delete the merged branches, local and remote", /(delete|remove)[^.]*branch[^.]*(local|remote)/i, /remote|origin --delete/i);
need(FILE, text, "logs outside the repository, and to tell the person where", /logs?[^.]*outside the repositor/i, /tell the person where/i);
console.log("The auto skill removes worktrees and merged branches after the epic merges and tells where the logs are.");

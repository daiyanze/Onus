// Split: the auto skill runs the split skill (clarify, sprints, plan file, one worktree per sprint, one confirmation,
// plan commits pushed) before any worker starts.
import { need } from "./skill.mjs";

need("that it runs the split skill by its path", /skills\/split\/SKILL\.md/);
need("to clarify", /clarif/i);
need("the plan file", /\.onus\/<epic>\.md|plan file/i);
need("one worktree for each sprint", /worktree/i);
need("one confirmation", /one confirmation|confirms? once/i);
need("that the plan commits are pushed", /plan commits?[^.]*push|push[^.]*plan commits?/i);
console.log("The auto skill runs the split skill: clarify, plan file, a worktree per sprint, one confirmation, pushed plan commits.");

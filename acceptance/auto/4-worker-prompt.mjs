// The worker prompt names the sprint, the worktree, skills/onus/SKILL.md (steps 5 to 7) and skills/ship/SKILL.md (step 2
// only) by path, and says: do the work, run onus verify until it passes or stops (blocked or capped), write the report
// with onus report and --check to a report file outside the repository, and do not push or open a PR.
import { need } from "./skill.mjs";

need("the paths of the onus skill and the ship skill", /skills\/onus\/SKILL\.md/, /skills\/ship\/SKILL\.md/);
need("steps 5 to 7 of the onus skill", /steps? 5 to 7|steps? 5[–-]7/i);
need("step 2 only of the ship skill", /step 2 only|only step 2/i);
need("the sprint and the worktree in the prompt", /<sprint>/, /<worktree>|<path>/);
need("to run onus verify until it passes or stops (blocked or capped)", /onus verify <sprint>/, /blocked/i, /capped/i);
need("to write the report with onus report and --check to a report file", /onus report/, /--check/, /<report file>/);
need("that the report file is outside the repository", /outside the repository/i);
need("that the worker does not push or open a PR", /(do not|does not|never) push/i, /open a PR|open no PR|opens? a PR/i);
console.log("The worker prompt names the sprint, the worktree, the onus and ship skills by path, verify, the report file, and no push.");

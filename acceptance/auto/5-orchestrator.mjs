// The orchestrator owns ship steps 3 to 7: when a worker ends, it runs onus verify itself (a script, not the worker's
// words, says pass), pushes, opens the PR to sprint/<epic>, waits for PR events, merges by the ship rule and sets the
// plan file status. Blocked or capped: no PR, the report goes to the person, and the sprints after it wait.
import { need } from "./skill.mjs";

need("that the orchestrator owns ship steps 3 to 7", /steps? 3 to 7|steps? 3[–-]7/i, /orchestrator/i);
need("that it runs onus verify itself when a worker ends", /worker ends/i, /onus verify <sprint>/, /itself|yourself/i);
need("that a script, not the worker's words, says pass", /not the worker's words/i);
need("the push and the PR to sprint/<epic>", /push/i, /PR[^.]*`sprint\/<epic>`/);
need("to wait for PR events", /PR events|events of the PR/i);
need("to merge by the ship rule", /merge[^.]*ship/i);
need("to set the plan file status", /status/i, /plan file/i);
need("that blocked or capped opens no PR", /blocked or capped[^.]*no PR|no PR[^.]*blocked or capped/i);
need("that its report goes to the person", /report[^.]*(to the person|person)/i);
need("that the sprints after it wait", /wait/i);
console.log("The orchestrator verifies each sprint itself, pushes, opens the PR to sprint/<epic>, waits for events, merges, and sets the status.");

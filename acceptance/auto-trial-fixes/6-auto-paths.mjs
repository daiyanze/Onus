// The auto skill: the plugin can be outside the project; workers get absolute paths to the skills and scripts/onus.mjs and --add-dir of the plugin folder; the orchestrator can read that folder too.
import { flat, need } from "./skill.mjs";

const FILE = "skills/auto/SKILL.md", text = flat(FILE);
need(FILE, text, "that the plugin can be outside the project", /plugin[^.]*outside[^.]*project/i);
need(FILE, text, "absolute paths to the skills and the script", /absolute path/i, /scripts\/onus\.mjs/);
need(FILE, text, "--add-dir of the plugin folder for the worker", /--add-dir <(onus |the )?plugin[^>]*>/i);
need(FILE, text, "that the orchestrator reads the plugin folder too", /(you|orchestrator)[^.]*(read|access)[^.]*plugin (folder|dir)|plugin (folder|dir)[^.]*(readable|read)[^.]*(you|orchestrator)/i);
console.log("The auto skill gives workers absolute skill and script paths and --add-dir of the plugin folder.");

// The auto skill: when a worker ends, the orchestrator runs onus verify and onus report <sprint> --check itself.
import { flat, need, part } from "./skill.mjs";

const FILE = "skills/auto/SKILL.md", text = flat(FILE);
const ends = part(FILE, text, /## \d+\. When a worker ends/, /## /);
need(FILE, ends, "that the orchestrator runs onus verify itself", /`onus verify <sprint>`/);
need(FILE, ends, "that the orchestrator runs onus report --check itself", /`onus report <sprint> --check[^`]*`/);
console.log("The auto skill runs onus verify and onus report --check itself when a worker ends.");

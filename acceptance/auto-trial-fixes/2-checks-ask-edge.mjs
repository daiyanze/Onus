// The checks skill: an edge case that is not clear goes to the person as a question; `none` is not a way to go on.
import { flat, need } from "./skill.mjs";

const FILE = "skills/checks/SKILL.md", text = flat(FILE);
need(FILE, text, "to ask the person when an edge case is not clear", /edge[^.]*(not clear|unclear)[^.]*ask the person|ask the person[^.]*edge[^.]*(not clear|unclear)/i);
need(FILE, text, "not to write none only to go on", /(do not|never) (write|mark|use) `?none`? (only |just )?to (go on|move on|continue)/i);
console.log("The checks skill says: ask the person about an unclear edge case; do not write none to go on.");

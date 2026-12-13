// The split skill: a choice that changes what the person gets is a question; an assumption is only for a choice that does not, and the assumptions are listed at the confirmation.
import { flat, need, part } from "./skill.mjs";

const FILE = "skills/split/SKILL.md", text = flat(FILE);
need(FILE, text, "to ask when a choice changes what the person gets", /changes what the person gets[^.]*ask|ask[^.]*changes what the person gets/i);
need(FILE, text, "that an assumption is only for a choice that does not change the outcome", /assumption[^.]*only[^.]*(does not|do not) change|only[^.]*(does not|do not) change[^.]*assum/i);
const confirm = part(FILE, text, /## \d+\. One confirmation/, /## /);
need(FILE, confirm, "to list the assumptions at the confirmation", /assumptions/i);
console.log("The split skill asks about each choice that changes the result, and lists the assumptions at the confirmation.");

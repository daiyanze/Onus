// The auto skill: when the after order lets no sprints run in parallel, say so in the progress and run them in order.
import { flat, need } from "./skill.mjs";

const FILE = "skills/auto/SKILL.md", text = flat(FILE);
need(FILE, text, "to say so when no sprints can run in parallel, and run them in order",
  /no (two )?sprints?[^.]*(parallel|at the same time)[^.]*say so[^.]*in order/i);
console.log("The auto skill says so when no sprints can run in parallel, and runs them in order.");

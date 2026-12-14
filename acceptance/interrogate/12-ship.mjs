// The ship skill does not run interrogate: it names no step for skills/interrogate/SKILL.md, and says only that the person can run /interrogate.
import { read, flat, need, fail } from "./doc.mjs";

const FILE = "skills/ship/SKILL.md";
const text = read(FILE), t = flat(text);
if (/skills\/interrogate\/SKILL/.test(text) || /run the interrogate skill/i.test(t)) fail(`${FILE} still runs the interrogate skill as a step`);
need(FILE, t, "that the person can run /interrogate and ship does not run it", /person can run `?\/interrogate`?/i, /ship does not run it/i);
const n = text.trimEnd().split("\n").length;
if (n > 100) fail(`${FILE} has ${n} lines; about 100 is the limit`);
console.log("The ship skill does not run interrogate; it says the person can run /interrogate.");

// level: structure
// The counts red, green and "could not run" in notes/M1-replay.md are the results it gives sprint by sprint and add up to the count of sprints; each sprint that could not run has a reason; a sprint whose lock has no test command is one that could not run.
import { NOTE, RESULTS, counts, fail, note, perSprint, sprints } from "./lib.mjs";

const text = note();
const now = sprints("HEAD");
const per = perSprint(text, [...now.keys()]);
const c = counts(text);
for (const k of ["sprints", ...RESULTS]) if (c[k] === undefined) fail(`${NOTE} has no line "${k}: <number>"`);
const tally = Object.fromEntries(RESULTS.map((r) => [r, [...per.values()].filter((v) => v.words.length === 1 && v.words[0] === r).length]));
for (const r of RESULTS) if (c[r] !== tally[r]) fail(`${NOTE} says ${r}: ${c[r]}, and ${tally[r]} sprints have the result ${r}`);
if (c.red + c.green + c["could not run"] !== c.sprints) fail(`red ${c.red} + green ${c.green} + could not run ${c["could not run"]} is not sprints ${c.sprints}`);
for (const [s, v] of per) {
  if (v.words[0] !== "could not run") continue;
  const words = v.lines.join(" ").replaceAll(s, " ").replace(/could not run/gi, " ").replace(/\b[0-9a-f]{7,40}\b/g, " ").match(/[A-Za-z]{3,}/g) ?? [];
  if (words.length === 0) fail(`${s} could not run, and its line gives no reason`);
}
const noTests = [...now].filter(([, v]) => !v.tests).map(([s]) => s);
const wrong = noTests.filter((s) => per.get(s).words[0] !== "could not run");
if (wrong.length) fail(`the lock of ${wrong.join(", ")} has no test command, and ${NOTE} does not say that it could not run`);
console.log(`${NOTE}: red ${c.red} + green ${c.green} + could not run ${c["could not run"]} = sprints ${c.sprints}, as sprint by sprint; each that could not run has a reason; ${noTests.length} locks with no test command are among them`);

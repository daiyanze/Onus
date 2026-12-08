// level: structure
// notes/M1-replay.md names each sprint of the history (a lock, and an evidence file first added in a commit that holds it), each with one result, and its count of sprints is that number.
import { ASKED_AT, NOTE, counts, fail, git, note, perSprint, sprints } from "./lib.mjs";

const text = note();
if (git("rev-parse", "--verify", `${ASKED_AT}^{commit}`) === null) (await import("./lib.mjs")).fixture(`commit ${ASKED_AT} is not in this clone`);
const asked = sprints(ASKED_AT);
const now = sprints("HEAD");
const per = perSprint(text, [...now.keys()]);
const missing = [...asked.keys()].filter((s) => per.get(s).words.length === 0);
if (missing.length) fail(`${NOTE} gives no result for ${missing.length} of the ${asked.size} sprints of the history: ${missing.slice(0, 8).join(", ")}${missing.length > 8 ? ", ..." : ""}`);
const two = [...per].filter(([, v]) => v.words.length > 1).map(([s, v]) => `${s} (${v.words.join(" and ")})`);
if (two.length) fail(`more than one result for: ${two.join(", ")}`);
const named = [...per].filter(([, v]) => v.words.length === 1).length;
const c = counts(text);
if (c.sprints === undefined) fail(`${NOTE} has no line "sprints: <number>"`);
if (c.sprints !== named) fail(`${NOTE} says sprints: ${c.sprints}, and it gives a result for ${named} sprints of the history`);
console.log(`${NOTE}: sprints: ${c.sprints}, each with one result; the history has ${asked.size} sprints with a lock and evidence at ${ASKED_AT}, ${now.size} at HEAD`);

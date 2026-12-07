// level: structure
// notes/M1-replay.md gives the minutes of the replay as a number greater than 0.
import { NOTE, counts, fail, note } from "./lib.mjs";

const c = counts(note());
if (c.minutes === undefined) fail(`${NOTE} has no line "minutes: <number>"`);
if (!(c.minutes > 0)) fail(`${NOTE} says minutes: ${c.minutes}; a replay of each sprint takes more than 0`);
console.log(`${NOTE}: minutes: ${c.minutes}`);

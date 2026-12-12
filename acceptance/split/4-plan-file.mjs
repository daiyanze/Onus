// The plan file .onus/<epic>.md, outside acceptance/ (ci reads each folder there as a sprint): the requirement word for
// word, the answers or assumptions, the table sprint | after | parallel | status | PR, and the six status values.
import { need } from "./skill.mjs";

need("the plan file .onus/<epic>.md", /\.onus\/<epic>\.md/);
need("that the plan file is outside acceptance/ and why", /outside `?acceptance\/`?/i, /(ci|onus ci)[^.]*(each|every) folder[^.]*sprint/i);
need("the requirement word for word", /word for word/i);
need("the answers or assumptions in the plan file", /answers/i, /assumptions/i);
need("the table columns", /\|\s*sprint\s*\|\s*after\s*\|\s*parallel\s*\|\s*status\s*\|\s*PR\s*\|/);
for (const s of ["planned", "locked", "pass", "blocked", "capped", "merged"]) need(`the status ${s}`, new RegExp(`\`${s}\``));
console.log("The split skill writes .onus/<epic>.md outside acceptance/ with the requirement, the answers, and the sprint table with six statuses.");

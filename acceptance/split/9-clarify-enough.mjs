// Clarify (replaces 2-clarify.mjs, on the owner's word): no limit on the number of questions. The rule is whether
// the context is enough to start the work: ask until it is, stop as soon as it is. Each question has a recommended
// answer; with no open point, no questions and the assumptions are written.
import { fail, flat, need } from "./skill.mjs";

need("that only open points that change the design are asked", /change the design/i);
need("that there is no limit on the number of questions", /no limit/i);
need("that the test is whether the context is enough to start the work", /enough to start/i);
need("to ask again while the context is not enough", /ask again/i);
need("to stop asking as soon as the context is enough", /stop asking/i);
need("a recommended answer for each question", /recommended answer/i);
need("that with no open point the questions are skipped and the assumptions written", /assumptions/i, /\bskip\b/i);
if (/(at most|no more than|up to) (\d+|five) questions/i.test(flat)) fail("skills/split/SKILL.md still limits the number of questions");
console.log("The split skill asks design questions with recommended answers, with no limit, until the context is enough to start the work.");

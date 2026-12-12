// Clarify: only the open points that change the design, in one message, at most 5 questions, each with a recommended
// answer; with none, no questions and the assumptions are written.
import { need } from "./skill.mjs";

need("that only open points that change the design are asked", /change the design/i);
need("one message for the questions", /one message/i);
need("at most 5 questions", /(at most|no more than|up to) (5|five) questions/i);
need("a recommended answer for each question", /recommended answer/i);
need("that with no open point the questions are skipped and the assumptions written", /assumptions/i, /\bskip\b/i);
console.log("The split skill asks only design questions, in one message, at most 5, each with a recommended answer, else writes assumptions.");

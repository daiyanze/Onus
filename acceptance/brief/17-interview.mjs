// The brief skill states the interview with breadth and depth and no limit: read the code, the issue and the docs first and mark
// [inferred]; one question in each message after a restatement of the last answer in one sentence; the order Goal, Done when,
// Evidence; breadth (the problems it could be, neighbour fields, blind spots) and depth (expert method, raw material) as
// questions; one [counter] question; no limit on the number of questions or rounds; the least sure item asked alone; onus brief
// --check until it exits 0; a handoff to /onus, /split or /auto.
import { read, flat, need, fail, SKILL } from "./doc.mjs";

const text = read(SKILL), t = flat(text);
need(SKILL, t, "that it reads the code, the issue and the docs first and marks [inferred]", /read[^.]*code[^.]*issue[^.]*doc/i, /\[inferred\]/);
need(SKILL, t, "one question in each message", /one question/i);
need(SKILL, t, "a restatement of the last answer in one sentence", /restate[^.]*last answer[^.]*one sentence/i);
need(SKILL, t, "the order Goal, Done when, Evidence", /Goal[^.]*Done when[^.]*Evidence/);
need(SKILL, t, "breadth: the problems it could be, neighbour fields, blind spots", /breadth/i, /Problem shapes/, /Neighbour fields/, /Blind spots/);
need(SKILL, t, "depth: expert method and raw material", /depth/i, /Expert method/, /Raw material/);
need(SKILL, t, "that breadth and depth are asked as questions", /(breadth|depth)[^.]*as (a )?questions?/i);
need(SKILL, t, "one counter question marked [counter]", /\[counter\]/);
need(SKILL, t, "no limit on the number of questions or rounds", /no limit[^.]*questions[^.]*rounds|no limit[^.]*rounds[^.]*questions/i);
need(SKILL, t, "the least sure item asked alone", /least sure/i);
need(SKILL, t, "onus brief --check until it exits 0", /onus brief --check[^.]*until it exits 0/i);
need(SKILL, t, "a handoff to /onus, /split or /auto", /\/onus[^.]*\/split[^.]*\/auto/);
if (/at most 10 questions|at most 5 lines/i.test(t)) fail(`${SKILL} still has a limit: at most 10 questions or at most 5 lines`);
console.log("The brief skill states the interview with breadth and depth, and no limit on questions or rounds.");

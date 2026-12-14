// The brief skill states the interview rules: read first and mark [inferred]; one question per message after a one-sentence
// restatement; the next question is for the most important open section (goal first); terms and the expert method asked as
// questions; one [counter] question; at most 10 questions; a summary of at most 5 lines with the least sure item asked alone;
// the person's words in Confirmed; onus brief --check until exit 0; a handoff to /onus, /split or /auto.
import { read, flat, need, SKILL } from "./doc.mjs";

const t = flat(read(SKILL));
need(SKILL, t, "that it reads the code, the issue and the docs first and marks what it infers [inferred]", /read[^.]*code[^.]*issue[^.]*doc/i, /\[inferred\]/);
need(SKILL, t, "one question in each message", /one question/i);
need(SKILL, t, "a restatement of the last answer in one sentence before the question", /restate[^.]*last answer[^.]*one sentence/i);
need(SKILL, t, "that the next question is for the most important open section, goal first", /most important open section/i, /Goal[^.]*Done when[^.]*Evidence/);
need(SKILL, t, "that terms and the expert method are asked as questions", /terms?[^.]*expert method[^.]*as (a )?questions?/i);
need(SKILL, t, "one counter question marked [counter]", /\[counter\]/);
need(SKILL, t, "at most 10 questions", /at most 10 questions/i);
need(SKILL, t, "a summary of at most 5 lines and the least sure item asked alone", /at most 5 lines/i, /least sure/i);
need(SKILL, t, "that it runs onus brief --check until it exits 0", /onus brief --check[^.]*until it exits 0/i);
need(SKILL, t, "a handoff to /onus, /split or /auto", /\/onus[^.]*\/split[^.]*\/auto/);
need(SKILL, t, "no web and no subagent by default", /no (web|network)[^.]*no subagent/i);
console.log("The brief skill states the interview rules, the check and the handoff.");

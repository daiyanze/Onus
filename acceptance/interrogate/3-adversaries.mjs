// The adversaries start with no context from the working session: 2 subagents (general-purpose) get only the diff,
// the intent (REQUEST.md and COVERAGE.md) and the brief to break the change, prove each finding with a run, and that no findings is valid.
import { read, flat, need, SKILL } from "./doc.mjs";

const t = flat(read(SKILL));
need(SKILL, t, "adversaries with no context", /no context/i);
need(SKILL, t, "2 subagents, general-purpose", /\b(2|two) (adversar|subagent)/i, /general-purpose/i);
need(SKILL, t, "the diff scope", /git diff <base>\.\.\.HEAD/);
need(SKILL, t, "the intent from REQUEST.md and COVERAGE.md", /REQUEST.md/, /COVERAGE.md/);
need(SKILL, t, "the brief: break this change", /break this change/i);
need(SKILL, t, "the brief: prove each finding with a run", /prove each finding with a run/i);
need(SKILL, t, "the brief: the exact command and its output", /exact command/i, /output the intent requires/i);
need(SKILL, t, "the brief: leave out what was not run", /leave out[^.]*not run/i);
need(SKILL, t, "the brief: no findings is valid", /no findings is (a )?valid/i);
console.log("Two fresh adversaries get only the diff, the intent and the brief: break it, prove each finding by a run, none is valid.");

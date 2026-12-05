// Criterion (point 6): with no subagent tool, the lead starts the writer in a
// new session, as the author step says. When neither works, the lead follows
// writer.md itself. Read in the steps of SKILL.md that start the writer.
import { SKILL, fail, find, ok, writerSteps } from "./lib.mjs";

const w = writerSteps();
const session = find(w, [
  ["no subagent tool", /\b(no|without( a)?)\b[^.]*\bsub-?agent\b|\bsub-?agent tool\b|\bas (in )?(the )?(author|step \d)/i],
  ["a new session", /\bsession\b|claude -p|codex exec|\bas (in )?(the )?(author|step \d)/i],
]);
if (session.missing.length) fail(`the step of ${SKILL} that starts the writer does not say what to do with no subagent tool (a new session); it lacks: ${session.missing.join("; ")}`);
const self = find(w, [
  ["neither works", /\bneither\b|\bnone\b[^.]*\bworks?\b|\bboth\b[^.]*\bfail|\bno way\b|\bcannot\b|\bcan't\b/i],
  ["the lead follows writer.md itself", /\b(follow|do|does|run|use)\w*\b[^.]*writer\.md\b[^.]*\b(yourself|itself|you)\b|\b(yourself|itself)\b[^.]*writer\.md|writer\.md\b[^.]*\b(yourself|itself)\b|\byou follow\b[^.]*writer\.md/i],
]);
if (self.missing.length) fail(`the step of ${SKILL} that starts the writer does not say that when neither way works the lead follows writer.md itself; it lacks: ${self.missing.join("; ")}`);
ok(`the step of ${SKILL} that starts the writer says: no subagent tool, a new session; neither works, the lead follows writer.md itself`);

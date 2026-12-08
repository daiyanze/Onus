// level: structure
// Criterion: step 5 of skills/onus/SKILL.md (the step that starts the writer
// with writer.md) says how the lead waits: start the writer in the
// foreground, or start it and end the turn; the runtime gives the writer's
// report. SKILL.md stays at 80 lines at most (true before the work, folded in).
import { SKILL, fail, find, leadSteps, ok, skill } from "./lib.mjs";

const { text, n } = skill();
const list = leadSteps(text);
const writer = list.filter((s) => /writer\.md/.test(s));
if (!writer.length) fail(`no step of ${SKILL} names writer.md: the lead does not start a writer with its brief`);
const r = find(writer, [
  ["start it in the foreground", /\bforeground\b|\bblocking\b|\bwait(s|ing)? for (it|the writer)\b/i],
  ["or start it and end the turn", /\bend(s|ing)? (the|your|its|this) turn\b|\bturn ends\b/i],
  ["the runtime gives its report", /\bruntime\b[^.]*\b(report|result)|\b(report|result)\b[^.]*\b(runtime|new turn|next turn|arrives|comes back)\b/i],
]);
if (r.missing.length) fail(`the step of ${SKILL} that starts the writer does not say how the lead waits; it lacks: ${r.missing.join("; ")}`);
ok(`the writer step of ${SKILL} (${n} lines, ${80} at most): start the writer in the foreground, or start it and end the turn; the runtime gives its report: "${r.unit.slice(0, 90)}..."`);

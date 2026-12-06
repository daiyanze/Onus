// A continue that did no work removes the id: a start that does part of the work keeps onus-session-s1; the next
// `onus run` uses the continue command, which does nothing; the run ends with `fail (the agent did no work)`, exit 1,
// after one start, and onus-session-s1 is gone.
import { check, fail, planned } from "./lib.mjs";

check(() => {
  const f = planned();
  const start = 'echo start >> "$OUT/calls"; echo half > app.txt';
  const resume = 'echo continue >> "$OUT/calls"; exit 1';
  const first = f.run(start, resume, "--max", "1");
  if (f.session() === null) fail(`after a start that did work, wanted onus-session-s1 in the git folder; there is none (${first.short})`);
  const second = f.run(start, resume);
  const calls = f.seen("calls").slice(1);
  const problems = [];
  if (calls.length !== 1 || calls[0] !== "continue") problems.push(`calls: ${JSON.stringify(calls)}`);
  if (second.code !== 1) problems.push(`exit ${second.code}`);
  if (!/^onus run: fail \(the agent did no work\) after 1 starts?\b/.test(second.last)) problems.push(`last line "${second.last}"`);
  if (f.session() !== null) problems.push("onus-session-s1 is still there");
  if (problems.length) fail(`wanted one continue, "onus run: fail (the agent did no work) after 1 start", exit 1, no session file; got ${problems.join("; ")}`);
  return `a continue that did no work: one call, "onus run: fail (the agent did no work)", exit 1, onus-session-s1 removed`;
});

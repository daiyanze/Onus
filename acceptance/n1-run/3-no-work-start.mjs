// A start command and a continue command that exit 1 at once: one start, `fail (the agent did no work)`,
// exit 1, no `blocked`, and no session file in the git folder after.
import { check, fail, planned } from "./lib.mjs";

check(() => {
  const f = planned();
  const r = f.run('echo start >> "$OUT/starts"; exit 1', 'echo continue >> "$OUT/starts"; exit 1');
  const starts = f.seen("starts");
  const problems = [];
  if (starts.length !== 1 || starts[0] !== "start") problems.push(`starts: ${JSON.stringify(starts)}`);
  if (r.code !== 1) problems.push(`exit ${r.code}`);
  if (!/^onus run: fail \(the agent did no work\)/.test(r.last)) problems.push(`last line "${r.last}"`);
  if (/blocked/.test(r.all)) problems.push("the output says blocked");
  if (f.session() !== null) problems.push(`${f.sessionPath()} is still there`);
  if (problems.length) fail(`wanted one start, "onus run: fail (the agent did no work)", exit 1, no blocked, no session file; got ${problems.join("; ")}`);
  return `an agent that did no work: 1 start, "onus run: fail (the agent did no work)", exit 1, no blocked, no onus-session-s1 after`;
});

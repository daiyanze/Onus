// level: surface
// The state in the evidence: after `onus verify`, evidence/s1.md has a line of its own with the state of the work,
// the git tree id that the run log line has (and that a temporary index gives for the work tree). The result line
// (line 3) and the line after it keep their form, and the result is pass.
import { check, done, fail } from "./lib.mjs";

check(() => {
  const f = done();
  const r = f.onus("verify", "s1");
  const state = f.tree();
  const logged = f.log().at(-1)?.state;
  if (logged !== state) fail(`fixture: the run log has state ${logged}, the work tree ${state}`);
  const rows = (f.evidence()?.text ?? "").split("\n");
  const problems = [];
  if (r.code !== 0) problems.push(`verify gave exit ${r.code}`);
  if (!/^\*\*pass\*\* · 1 of 1 checks pass · head \w+ · plan \w+ · lock \w+$/.test(rows[2] ?? "")) problems.push(`line 3 is not the result line: ${JSON.stringify(rows[2])}`);
  if (!/^\S+ · onus \S+ · node \S+ · runtime \S+ · model \S+$/.test(rows[3] ?? "")) problems.push(`line 4 is not the line after the result line: ${JSON.stringify(rows[3])}`);
  const at = rows.findIndex((l, i) => i > 3 && l.includes(state));
  if (at < 0) problems.push(`no line after them holds the state ${state}`);
  else if (rows[at].replace(state, "").replace(/[`*_:·\s]/g, "").length > 30) problems.push(`the state is not on a line of its own: ${JSON.stringify(rows[at])}`);
  if (problems.length) fail(problems.join("; "));
  return `evidence/s1.md has the state on a line of its own (${JSON.stringify(rows[at])}); the result line and the line after it keep their form`;
});

// Criterion 7: the evidence file names the workflow. Proved on the real
// surface: in a temporary project, an honest run with the workflow
// triage-desk (the lock names it; the plan commit holds acceptance/s/ and
// the workflow file; the work is done) gives verify: pass, and
// evidence/s.md holds the name "triage-desk". The request, the check and
// its output do not hold that name, and a passing run has no tamper line,
// so the name is there only when the evidence names the workflow. The same
// run with no --workflow gives an evidence file with no such name.
import { CHECK, NAME, all, check, fail, fixture, honest, project, today } from "./lib.mjs";

check(() => {
  today();
  const p = honest();
  const v = p.run("verify", "s");
  if (v.code !== 0 || !/^verify: pass\b/m.test(v.text)) fail(`an honest run with a workflow in the plan commit: wanted verify: pass (exit 0), got exit ${v.code} and "${all(v)}"`);
  const text = p.read("evidence/s.md");
  if (text === null) fail("verify: pass wrote no evidence/s.md");
  const row = text.split("\n").find((l) => l.includes(NAME));
  if (!row) fail(`evidence/s.md of a sprint whose lock names the workflow ${NAME} does not hold "${NAME}"`);

  const plain = project();
  plain.put("acceptance/s/REQUEST.md", "Make done.txt.\n");
  plain.put("acceptance/s/1-done.sh", CHECK);
  const l = plain.run("lock", "s", "--no-tests");
  if (l.code !== 0) fixture(`onus lock s --no-tests with no --workflow gave exit ${l.code} and "${all(l)}"`);
  plain.commit("plan: s", "acceptance");
  plain.work();
  const w = plain.run("verify", "s");
  if (w.code !== 0) fixture(`onus verify s with no workflow gave exit ${w.code} and "${all(w)}"`);
  if ((plain.read("evidence/s.md") ?? "").includes(NAME)) fixture(`the evidence of a sprint with no workflow holds "${NAME}"`);
  return `evidence/s.md of a passing sprint whose lock names the workflow ${NAME} names it: "${row.trim()}"; the evidence of a sprint with no workflow does not`;
});

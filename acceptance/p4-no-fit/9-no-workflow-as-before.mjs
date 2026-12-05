// Criterion 8: a lock with no `--workflow` works as before. The check
// first sees that the work is there (`onus lock --workflow` writes the
// name in the lock; before this sprint the flag is not read), then proves,
// on the real surface in temporary projects, that a sprint with no
// --workflow is as it was:
// - LOCK.json has the keys of before (version, sprint, request, tests,
//   files, checks, added) and no workflow name; no .onus/ folder is asked
//   for;
// - the plan commit of acceptance/s/ alone, then the work: verify: pass
//   (exit 0), and with the evidence in a commit, ci: pass (exit 0);
// - a plan commit that also holds a file of .onus/workflows/ is tamper as
//   before (exit 2, "the plan commit holds work"): only a lock that names
//   the workflow lets that file in.
import { NAME, all, check, ciWord, fail, flowPath, lockedProject, nameKey, project, short, today, workflow } from "./lib.mjs";

const KEYS = ["version", "sprint", "request", "tests", "files", "checks", "added"];

/** A project with the sprint `s` locked with no --workflow. `flow` puts a workflow file in the tree before the lock. */
function plain({ flow = false } = {}) {
  const p = project();
  p.sprint();
  if (flow) p.put(flowPath(), workflow());
  const r = p.run("lock", "s", "--no-tests");
  if (r.code !== 0 || !p.locked()) fail(`a lock with no --workflow${flow ? ", with a workflow file in the project" : ""}: wanted \`onus lock s --no-tests\` to lock, got ${short(r)}`);
  const keys = Object.keys(p.lock());
  if (keys.join(" ") !== KEYS.join(" ")) fail(`a lock with no --workflow: LOCK.json has the keys ${keys.join(", ")}; before, it had ${KEYS.join(", ")}`);
  if (JSON.stringify({ ...p.lock(), request: "" }).includes(NAME)) fail(`a lock with no --workflow names the workflow ${NAME}, which is only a file in the project`);
  return p;
}

check(() => {
  today();
  lockedProject();

  const p = plain();
  p.commit("plan: s", "acceptance");
  p.work();
  const v = p.run("verify", "s");
  if (v.code !== 0 || !/^verify: pass, 1 of 1 checks pass\b/m.test(v.text)) fail(`a sprint with no --workflow: wanted "verify: pass, 1 of 1 checks pass" (exit 0), got exit ${v.code} and "${all(v)}"`);
  p.commit("evidence: s");
  const c = p.run("ci", "--base", "base");
  if (c.code !== 0 || ciWord(c) !== "pass") fail(`a sprint with no --workflow: wanted ci: pass (exit 0), got exit ${c.code} and "${all(c)}"`);

  const q = plain({ flow: true });
  q.commit("plan: s", "acceptance", flowPath());
  q.work();
  const t = q.run("verify", "s");
  if (t.code !== 2 || !t.text.includes(`tamper: the plan commit holds work: ${flowPath()}`)) fail(`a lock with no --workflow and a plan commit that holds ${flowPath()}: wanted tamper as before (exit 2, "the plan commit holds work: ${flowPath()}"), got exit ${t.code} and "${all(t)}"`);
  return `with no --workflow, LOCK.json has the keys of before (${KEYS.join(", ")}) and no workflow name, verify and ci pass (exit 0), and a plan commit that holds ${flowPath()} is still tamper (exit 2)`;
});

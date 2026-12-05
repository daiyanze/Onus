// Criterion 3: `onus lock <sprint> --workflow <name>` writes the name in
// the lock. It refuses when `.onus/workflows/<name>.md` is not there, and
// when `onus workflow` refuses that file. Proved on the real surface, in
// temporary projects:
// - with a good .onus/workflows/triage-desk.md: exit 0, and LOCK.json has
//   a top-level value "triage-desk";
// - with no such file: a refusal (an exit that is not 0, a message, no
//   crash) and no LOCK.json. The same for the name of a shipped workflow
//   (`bugfix`) with no file in the project. With the file put there, the
//   same command locks: the missing file was the reason;
// - with a file that `onus workflow` refuses (no Proof part; a Proof that
//   does not say when a check must fail): a refusal and no LOCK.json. With
//   the good text in the file, the same command locks.
import { BAD, NAME, broke, check, fail, flowPath, lockedProject, nameKey, project, short, today, workflow } from "./lib.mjs";

/** `onus lock s --no-tests --workflow <name>` must refuse now, and lock when `mend` has run. */
function refusesThenLocks(what, name, before, mend) {
  const p = project();
  p.sprint();
  before(p);
  const r = p.run("lock", "s", "--no-tests", "--workflow", name);
  if (r.code === 0 || p.locked()) fail(`${what}: wanted \`onus lock s --no-tests --workflow ${name}\` to refuse and write no LOCK.json, got ${short(r)}${p.locked() ? ", and a LOCK.json" : ""}`);
  if (broke(r)) fail(`${what}: \`onus lock s --no-tests --workflow ${name}\` broke; it did not refuse with a message: ${short(r)}`);
  mend(p);
  const again = p.run("lock", "s", "--no-tests", "--workflow", name);
  if (again.code !== 0 || !p.locked() || nameKey(p.lock(), name) === null) fail(`${what}: with a good ${flowPath(name)} in place, wanted the same command to lock and name "${name}", got ${short(again)}`);
}

check(() => {
  today();
  const p = lockedProject();
  const key = nameKey(p.lock());
  refusesThenLocks("no workflow file in the project", NAME, () => {}, (q) => q.put(flowPath(), workflow()));
  refusesThenLocks("the name of a shipped workflow, with no file in the project", "bugfix", () => {}, (q) => q.put(flowPath("bugfix"), workflow()));
  for (const [what, text] of Object.entries(BAD)) refusesThenLocks(`a workflow file with ${what}`, NAME, (q) => q.put(flowPath(), text), (q) => q.put(flowPath(), workflow()));
  return `onus lock --workflow ${NAME} writes the name in LOCK.json ("${key}": "${NAME}"); it refuses, with no LOCK.json, when ${flowPath("<name>")} is not there (a shipped name too) and when \`onus workflow\` refuses the file (${Object.keys(BAD).join("; ")}); it locks when the file is good`;
});

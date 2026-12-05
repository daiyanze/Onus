// Criterion 6: a workflow name that changes in the lock after the plan
// commit is tamper. Proved on the real surface, in temporary projects with
// an honest run (the lock names triage-desk; the plan commit holds
// acceptance/s/ and the workflow file; the work is done; verify: pass).
// Then LOCK.json is edited, as a writer could:
// - the name becomes night-shift (a good workflow file that was in the
//   project before the sprint): verify: tamper, exit 2;
// - the name is taken out of the lock: verify: tamper, exit 2.
// In each case one `tamper:` line is about the lock or the workflow name,
// so the change of the name is what was seen.
import { NAME, OTHER, all, check, fail, flowPath, honest, nameKey, today, workflow } from "./lib.mjs";

const EDITS = {
  [`the name becomes ${OTHER}`]: (lock, key) => ({ ...lock, [key]: OTHER }),
  "the name is taken out of the lock": (lock, key) => Object.fromEntries(Object.entries(lock).filter(([k]) => k !== key)),
};

check(() => {
  today();
  for (const [what, edit] of Object.entries(EDITS)) {
    const p = honest({ files: { [flowPath(OTHER)]: workflow() } });
    const before = p.run("verify", "s");
    if (before.code !== 0) fail(`an honest run with a workflow in the plan commit: wanted verify: pass (exit 0) before the lock is edited, got exit ${before.code} and "${all(before)}"`);
    const lock = p.lock();
    p.setLock(edit(lock, nameKey(lock)));
    const v = p.run("verify", "s");
    if (v.code !== 2 || !/^verify: tamper\b/m.test(v.text)) fail(`${what} after the plan commit: wanted verify: tamper (exit 2), got exit ${v.code} and "${all(v)}"`);
    const lines = v.text.split("\n").filter((l) => /^tamper: /.test(l));
    if (!lines.some((l) => /\block\b|workflow name|name of the workflow/i.test(l))) fail(`${what} after the plan commit: verify gave tamper, and no \`tamper:\` line is about the lock or the workflow name: "${lines.join(" | ")}"`);
  }
  return `after an honest plan commit with the workflow ${NAME}, a change of the name in LOCK.json (${Object.keys(EDITS).join("; ")}) gives verify: tamper (exit 2) with a tamper line on the lock`;
});

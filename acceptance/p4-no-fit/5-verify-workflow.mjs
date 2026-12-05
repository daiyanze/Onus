// Criterion 5, first sentence: `onus verify <sprint>` fails when the
// workflow that the lock names is not in the plan commit, and when
// `onus workflow` refuses the file of the plan commit. Proved on the real
// surface, in temporary projects; each has a lock that names the workflow
// triage-desk, and the work done. "Fails" is: an exit that is not 0, a
// result line that is not pass, and no crash.
// - honest (the plan commit holds acceptance/s/ and a good workflow file):
//   pass, exit 0;
// - not in the plan commit: the plan commit holds acceptance/s/ alone, and
//   the workflow file comes in the commit of the work: fails;
// - refused, and mended later: the file of the plan commit has no Proof
//   part; the commit of the work gives it the good text: fails, because
//   the file of the plan commit is the one that is judged;
// - refused, and not changed: the file of the plan commit has a Proof that
//   does not say when a check must fail, and stays so: fails.
import { all, check, fail, today } from "./lib.mjs";
import { CASES, HONEST } from "./cases.mjs";

check(() => {
  today();
  const ok = HONEST().run("verify", "s");
  if (ok.code !== 0 || !/^verify: pass\b/m.test(ok.text)) fail(`an honest run with a workflow in the plan commit: wanted verify: pass (exit 0), got exit ${ok.code} and "${all(ok)}"`);
  const seen = [];
  for (const [what, make] of Object.entries(CASES)) {
    const v = make().run("verify", "s");
    const word = /^verify: (\w+)/m.exec(v.text)?.[1];
    if (v.code === 0 || word === "pass") fail(`${what}: wanted \`onus verify s\` to fail, got exit ${v.code} and "${all(v)}"`);
    if (typeof v.code !== "number" || !word || /^\s+at .+:\d+:\d+\)?$/m.test(v.text)) fail(`${what}: \`onus verify s\` broke; it gave no result: exit ${v.code} and "${all(v)}"`);
    seen.push(`${what}: ${word} (exit ${v.code})`);
  }
  return `onus verify passes an honest run with the workflow in the plan commit (exit 0), and fails in these cases: ${seen.join("; ")}`;
});

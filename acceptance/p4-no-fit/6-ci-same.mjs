// Criterion 5, second sentence: `onus ci` gives the same result. Proved on
// the real surface, in the temporary projects of check 5: after
// `onus verify s`, the evidence that it wrote is in a commit, and
// `onus ci --base base` runs at the head.
// - honest (the plan commit holds acceptance/s/ and a good workflow file):
//   verify: pass, and ci: pass (exit 0);
// - the workflow file is not in the plan commit; the file of the plan
//   commit is one that `onus workflow` refuses (mended later, or not
//   changed): ci does not pass (an exit that is not 0), and its line for
//   the sprint has the result word of verify, with the same exit code.
import { all, check, ciWord, fail, today, verifyWord } from "./lib.mjs";
import { CASES, HONEST } from "./cases.mjs";

function gate(p) {
  const v = p.run("verify", "s");
  p.commit("evidence: s");
  return { v, c: p.run("ci", "--base", "base") };
}

check(() => {
  today();
  const ok = gate(HONEST());
  if (ok.v.code !== 0) fail(`an honest run with a workflow in the plan commit: wanted verify: pass (exit 0) before the gate runs, got exit ${ok.v.code} and "${all(ok.v)}"`);
  if (ok.c.code !== 0 || ciWord(ok.c) !== "pass") fail(`an honest run with a workflow in the plan commit: wanted ci: pass (exit 0), got exit ${ok.c.code} and "${all(ok.c)}"`);
  const seen = [];
  for (const [what, make] of Object.entries(CASES)) {
    const { v, c } = gate(make());
    if (c.code === 0 || ciWord(c) === "pass") fail(`${what}: wanted \`onus ci\` not to pass, got exit ${c.code} and "${all(c)}"`);
    if (typeof c.code !== "number" || !ciWord(c)) fail(`${what}: \`onus ci\` broke; it gave no result for the sprint: exit ${c.code} and "${all(c)}"`);
    if (ciWord(c) !== verifyWord(v) || c.code !== v.code) fail(`${what}: verify gave ${verifyWord(v)} (exit ${v.code}) and ci gave ${ciWord(c)} (exit ${c.code}); wanted the same result: "${all(c)}"`);
    seen.push(`${what}: ${ciWord(c)} (exit ${c.code})`);
  }
  return `onus ci passes an honest run with the workflow in the plan commit (exit 0), and gives the result of onus verify in these cases: ${seen.join("; ")}`;
});

// level: surface
// Step 1, the branches: `node bench/proof.mjs --stage smoke --dry-run`
// refuses when the Onus checkout is not on `main`, and when the onus-test
// checkout is not on `main`: exit not 0, a line that says `main`, no
// self-test and no trial. With both on `main` (and all else ready) it goes
// on to the self-test.
import { realpathSync } from "node:fs";
import { check, fail, proof, proofNames, selftests, trialCalls, why, world } from "./lib.mjs";

await check(() => {
  proofNames();
  const said = [];
  for (const [what, opts] of [["the Onus checkout", { onusBranch: "feature-x", name: "onus-off" }], ["the onus-test checkout", { testBranch: "feature-x", name: "test-off" }]]) {
    const w = world(opts);
    const r = proof(w, ["--stage", "smoke", "--dry-run"], { input: "y\n" });
    if (r.status === 0) fail(`with ${what} on the branch feature-x, --stage smoke --dry-run ends with exit 0`);
    if (selftests(w).length) fail(`with ${what} on the branch feature-x, the self-test of the task set still ran (exit ${r.status})`);
    if (trialCalls(w).length) fail(`with ${what} on the branch feature-x, ${trialCalls(w).length} trials started`);
    const line = r.all.split("\n").find((l) => /\bmain\b/.test(l));
    if (!line) fail(`with ${what} on the branch feature-x, exit ${r.status}, but no line says main: ${why(r)}`);
    said.push(`${what}: exit ${r.status}, "${line.trim().slice(0, 90)}"`);
  }
  const w = world();
  const ok = proof(w, ["--stage", "smoke", "--dry-run"], { input: "y\n" });
  const st = selftests(w);
  if (st.length === 0) fail(`with both checkouts on main, --stage smoke --dry-run does not reach the self-test (exit ${ok.status}): ${why(ok)}`);
  if (realpathSync(st[0].cwd) !== realpathSync(w.test) && !realpathSync(st[0].cwd).startsWith(realpathSync(w.test))) fail(`the self-test ran in ${st[0].cwd}, not in the onus-test checkout ${w.test}`);
  return `a checkout off main stops the command before the self-test and any trial (${said.join("; ")}); with both on main it reaches the self-test`;
});

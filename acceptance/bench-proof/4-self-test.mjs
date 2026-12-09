// level: surface
// Step 2: after the preflight (the login probe), the command runs the
// self-test of the task set in the onus-test checkout
// (`hidden/proof-v1/test/*.test.mjs`) with JSON_SERVER_REPO set to the
// json-server checkout. When the self-test fails, it stops: exit not 0, no
// question, no trial, no result file.
import { realpathSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { QUESTION, check, fail, jsonFiles, probes, proof, proofNames, selftests, trialCalls, why, world } from "./lib.mjs";

const real = (p) => { try { return realpathSync(p); } catch { return p; } };

await check(() => {
  proofNames();
  const w = world();
  const ok = proof(w, ["--stage", "smoke", "--dry-run"], { input: "y\n" });
  const st = selftests(w);
  if (st.length === 0) fail(`the self-test of the task set did not run (exit ${ok.status}): ${why(ok)}`);
  if (relative(real(w.test), real(st[0].cwd)).startsWith("..")) fail(`the self-test ran in ${st[0].cwd}, not in the onus-test checkout`);
  if (real(st[0].js ?? "") !== real(w.js)) fail(`the self-test ran with JSON_SERVER_REPO=${st[0].js}, not the json-server checkout ${w.js}`);
  const probe = probes(w)[0];
  if (!probe || probe.at > st[0].at) fail("the self-test ran before the preflight's login probe");

  writeFileSync(join(w.dir, "selftest-fails"), "");
  const n = selftests(w).length;
  const bad = proof(w, ["--stage", "smoke", "--yes"], { input: "y\n" });
  if (selftests(w).length === n) fail(`with a failing self-test planted, the self-test did not run (exit ${bad.status}): ${why(bad)}`);
  if (bad.status === 0) fail("when the self-test fails, the command ends with exit 0");
  if (trialCalls(w).length) fail(`when the self-test fails, ${trialCalls(w).length} trials still started`);
  if (QUESTION.test(bad.all)) fail("when the self-test fails, the command still asks continue? [y/N]");
  const made = jsonFiles(join(w.onus, "bench/results-smoke"));
  if (made.length) fail(`when the self-test fails, ${made.length} result files were written`);
  return `the self-test runs after the login probe, in the onus-test checkout, with JSON_SERVER_REPO the json-server checkout; when it fails (with --yes) the command exits ${bad.status} with no question and no trial`;
});

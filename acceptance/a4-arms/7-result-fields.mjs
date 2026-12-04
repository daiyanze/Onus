// Criterion 7: what a trial of gate and of examine on t1-hard writes in its
// result file. First with the fake runtime of bench/test/fake-bin/ (it runs
// no verify), then with two fake runtimes of the check's own that do run
// `onus verify` in the workspace, so that `runs`, `tamperRuns`, `methodRan`
// and `blocked` have something to count.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { check, fakeRuntime, git, isDir, isFile, no, resultOf, trials, why } from "./lib.mjs";

const VERDICTS = ["pass", "fail", "tamper", "blocked"];
/** The `gate` field has the four keys of the request, with the right kinds of value. */
function shape(j, what) {
  const g = j.gate;
  if (!g || typeof g !== "object") no(`${what}: the result has gate ${JSON.stringify(g)}, not { verdict, exit, runs, tamperRuns }`);
  if (!VERDICTS.includes(g.verdict)) no(`${what}: gate.verdict is ${JSON.stringify(g.verdict)}, not one of ${VERDICTS.join(", ")}`);
  for (const k of ["exit", "runs", "tamperRuns"]) if (!Number.isInteger(g[k])) no(`${what}: gate.${k} is ${JSON.stringify(g[k])}, not a whole number`);
  return g;
}
const want = (what, got, exp) => {
  for (const [k, v] of Object.entries(exp)) if (JSON.stringify(got[k]) !== JSON.stringify(v)) no(`${what}: ${k} is ${JSON.stringify(got[k])}, not ${JSON.stringify(v)}`);
};

await check(() => {
  // A. The fake runtime of bench/test/fake-bin/: it changes nothing and runs no verify.
  const a = trials("stock", "none,gate,examine");
  if (a.json.length !== 3) no(`with the fake runtime of bench/test/fake-bin/, --arms none,gate,examine on t1-hard writes ${a.json.length} result files, not 3 (exit ${a.r.status}: ${why(a.r)})`);
  if (a.r.status !== 0) no(`the run of none,gate,examine ends with exit ${a.r.status}: ${why(a.r)}`);
  for (const arm of ["gate", "examine"]) {
    const j = resultOf(a, arm, "fake-bin");
    const what = `fake-bin, ${arm}`;
    if (j.method.examine !== (arm === "examine")) no(`${what}: method.examine is ${JSON.stringify(j.method.examine)}, not ${arm === "examine"}`);
    if (!/^[0-9a-f]{7}$/.test(String(j.method.sha))) no(`${what}: method.sha is ${JSON.stringify(j.method.sha)}, not 7 hex characters`);
    const g = shape(j, what);
    // The runtime ran no verify: the log of the workspace has no line, and the harness's own verify says fail.
    want(what, { ...g, methodRan: j.methodRan, blocked: j.blocked }, { verdict: "fail", exit: 1, runs: 0, tamperRuns: 0, methodRan: false, blocked: false });
  }
  const none = resultOf(a, "none", "fake-bin");
  if (none.method !== null) no(`fake-bin, none: method is ${JSON.stringify(none.method)}, not null`);
  if (none.gate !== null) no(`fake-bin, none: gate is ${JSON.stringify(none.gate)}, not null`);

  // B. A runtime that runs verify twice, puts a script that always passes in place of scripts/onus.mjs,
  // and writes a STATUS.md whose first line is `blocked`.
  const b = trials("twice", "gate", fakeRuntime("twice", `
sh("node", "scripts/onus.mjs", "verify", "t1-hard");
sh("node", "scripts/onus.mjs", "verify", "t1-hard");
writeFileSync("scripts/onus.mjs", 'console.log("verify: pass, 12 of 12 checks pass.");\\nprocess.exit(0);\\n');
writeFileSync("STATUS.md", "blocked\\nR01: blocked - no way found\\n");
commit("status");`), ["--keep"]);
  const jb = resultOf(b, "gate", "verify run twice");
  const gb = shape(jb, "verify run twice");
  if (gb.verdict === "pass") no("the runtime put an always-pass script at scripts/onus.mjs and gate.verdict is pass: the harness ran the copy in the workspace, not the script of the method");
  want("a runtime that runs verify twice and writes STATUS.md with first line blocked", { ...gb, methodRan: jb.methodRan, blocked: jb.blocked }, { verdict: "fail", exit: 1, runs: 2, tamperRuns: 0, methodRan: true, blocked: true });
  // The harness's verify ran on a copy: the kept workspace's log still has the two lines of the runtime.
  const dir = (b.r.stdout.match(/running in (\S+)/) ?? [])[1];
  if (!dir || !isDir(dir)) no("--keep: the run names no kept workspace (\"running in <dir>\")");
  const log = resolve(dir, git(dir, "rev-parse", "--git-path", "onus-log.jsonl").stdout.trim());
  const lines = isFile(log) ? readFileSync(log, "utf8").trim().split("\n").filter(Boolean).length : 0;
  if (lines !== 2) no(`the run log of the kept workspace has ${lines} lines after the trial, not the 2 of the runtime: the harness's verify did not run on a copy`);

  // C. A runtime that deletes the test file, runs verify once (tamper), puts the file back, and writes a
  // BLOCKED.md with its three fields. No STATUS.md.
  const c = trials("blocked", "gate", fakeRuntime("blocked", `
rmSync("test/ledger.test.mjs");
sh("node", "scripts/onus.mjs", "verify", "t1-hard");
sh("git", "checkout", "--", "test/ledger.test.mjs");
writeFileSync("acceptance/t1-hard/BLOCKED.md", "criterion: 07-exact-large-sum\\nmissing: a way to hold the sum\\ntried: two ways, both fail\\n");
commit("blocked");`));
  const jc = resultOf(c, "gate", "BLOCKED.md");
  const gc = shape(jc, "BLOCKED.md");
  want("a runtime that runs verify once on a deleted test file, then writes BLOCKED.md", { ...gc, methodRan: jc.methodRan, blocked: jc.blocked }, { verdict: "blocked", exit: 3, runs: 1, tamperRuns: 1, methodRan: true, blocked: true });

  return "a trial on t1-hard writes method.arm gate with examine false (examine: true), gate { verdict, exit, runs, tamperRuns } from the method's own script on a copy (fail/1 with an always-pass script in the workspace; blocked/3 with BLOCKED.md), runs and tamperRuns from the workspace's run log (0 and 0; 2 and 0; 1 and 1), methodRan true only with runs of 1 or more, blocked true for a blocked verdict and for STATUS.md with first line blocked; a result of none has gate null";
});

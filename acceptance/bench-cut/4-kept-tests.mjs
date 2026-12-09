// level: test
// The tests of what the request keeps are not gone and pass: suites and
// Python tasks (suite.test.mjs), the verdict (verdict.test.mjs), the roles
// of bench/lib/token-audit.mjs (token-audit.test.mjs) and the gateway and
// the prices (gateway.test.mjs). Each name below was a passing test at
// commit cf5cd49. And `npm run check` passes. This holds before the work
// too, so the check first asks that the cut is in.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { ROOT, check, cutIsIn, fail, sh, tapTests } from "./lib.mjs";

const WANT = {
  "suite.test.mjs": [
    "folderHash: sha256 over each file's relative path and bytes, sorted by path",
    "ticketIds: the requirement lines of a ticket, in order",
    "a task's workspace: the base at the pinned commit and its seed, in one commit with no history; node_modules copied, not committed",
    "--suite refuses: a checkout not at the pinned commit, no checkout, no --hidden, --checkpoints, the arm gate, an unknown task",
    "--dry-run: each arm gets the shared words and the ticket as it is; prompt adds its line, onus gives it all to /onus",
    "a trial of a task: the grader of the task grades it; the result names the task, its hash and the base commit",
    "a task: a claim of done that the grader fails is a false done; a requirement with no line is silent",
    "a task, arm onus: the gate's verdict counts as for a theme",
    "--grade-twice: a requirement whose two results differ is unstable, neither a pass nor a false done",
    "testRunner: the test command without its trailing test targets",
    "a Python task: no --base-repo; the suite's helper builds its env once, then the env is reused; a moved env checkout is refused",
    "a Python task's workspace: the env's checkout with its build outputs, in one commit with no history; never the hidden test patch",
    "a trial of a Python task: the agent's shell has the venv; the same Python line for each arm; the grader grades; the result names the env",
    "a Python task: its own grade timeout (BENCH_PY_GRADE_TIMEOUT_MS); --grade-twice; a change of the venv is recorded",
    "a Python task: a trial's install does not reach the cached env, the grader or the next trial",
  ],
  "verdict.test.mjs": [
    "keep: false done falls by 25% or more and the interval is below 0; the core and examine ship",
    "kill is any other valid result: a cut under 25%, an interval that holds 0, more false done; never shrink",
    "the blocked rule: more than floor(N/6) more blocked trials in examine turn a keep into a kill",
    "tokens are reported, not a rule: the extra of examine and the extra for each false done removed",
    "undecided, and ships: hold: timeouts over floor(N/6); the review ran in gate; it did not run in examine; the method did not run; no trials",
    "one timeout with no claim: a keep must hold with it left out and with it filled against keep",
    "refused: two bench hashes, a hash that is not the current one, two models, two method commits in an arm; --criteria is not an option",
    "the bench hash changes with one number of the criteria, and with one character of lib/verdict.mjs",
    "--pilot reads the trials of gate: pass and N = 12 for mean 3 and SD 1.41; fail when one requirement holds more than half of the false done",
    "--pilot refuses two bench hashes, and the gate needs 6 trials of gate",
    "--look: stop: futility when examine has no fewer false done than gate; else continue",
    "a run stopped at N/2 on a futility look, with --n: kill (futility); a run that went to N, or no --n, is judged by the keep rule",
  ],
  "token-audit.test.mjs": [
    "roles: writer, reviewer (names cross-examine), checks (acceptance checks), with weighted tokens",
    "each role keeps its output split and the names of the tools it called, with no argument",
    "reviewRan is false with no reviewer, and when the only subagent prompt says `review the acceptance checks`",
    "a subagent whose first prompt names writer.md is writer, and the main session is lead",
    "the writer.md rule comes before the others: a writer prompt that says acceptance checks is writer",
    "with no writer subagent the main session stays writer and there is no lead",
    "with a lead, the rework is counted from the writer subagent's failed fix",
  ],
  "gateway.test.mjs": [
    "gateway env: no secret, a placeholder token, the base URL, and every model variable naming --model",
    "oneModel: one model true, two false, none reported null",
    "cost: call by call at the list price, and at the peak multiplier",
    "cost: a model with tiers by size prices each call at its own tier",
  ],
};

check(() => {
  cutIsIn("the tests of the kept parts stay and pass");
  const counts = [];
  let skipped = 0;
  for (const [file, names] of Object.entries(WANT)) {
    const rel = `bench/test/${file}`;
    if (!existsSync(join(ROOT, rel))) fail(`${rel} is gone; it holds the tests of a part that the request keeps`);
    const r = sh(process.execPath, ["--test", "--test-reporter=tap", "--test-concurrency=1", rel]);
    const tests = tapTests(r.stdout);
    const bad = tests.filter((t) => !t.ok);
    if (r.status !== 0 || bad.length) fail(`node --test ${rel}: exit ${r.status}, ${bad.length} of ${tests.length} tests fail${bad.length ? `; first: ${bad[0].name.slice(0, 120)}` : `: ${r.all.trim().split("\n").at(-1).slice(0, 160)}`}`);
    const gone = names.filter((n) => !tests.some((t) => t.name === n));
    if (gone.length) fail(`${rel} lost ${gone.length} of its ${names.length} tests of the kept parts; first: "${gone[0].slice(0, 120)}"`);
    skipped += tests.filter((t) => t.skip && names.includes(t.name)).length;
    counts.push(`${file} ${names.length}`);
  }
  const c = sh("npm", ["run", "check"]);
  if (c.status !== 0) fail(`npm run check ends with exit ${c.status}: ${c.all.trim().split("\n").at(-1).slice(0, 200)}`);
  return `with the cut in: the tests of the kept parts are there by name and pass (${counts.join(", ")}${skipped ? `; ${skipped} skipped here, no uv` : ""}), and npm run check passes`;
});

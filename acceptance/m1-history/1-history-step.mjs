// level: structure
// Criterion 1 and "Show it": the step "Each locked check of each sprint still passes" of .github/workflows/check.yml
// is still in the job, with the same script. Its condition (the `if:` of the step and of its job), read from the file
// and evaluated with the github context of each event (lib.mjs, the reader of n2-gate), is true for a push to main and
// for a pull request whose base is main, and false for a push to sprint/x and a pull request to sprint/x. The workflow
// still starts for each of the four events, and the other steps of the job still run for each of them.
import { check, condition, fail, workflow } from "./lib.mjs";

const NAME = "Each locked check of each sprint still passes";
const SCRIPT = `git config --global user.email ci@example.com && git config --global user.name ci
# A check on acceptance/RETIRED.md held for its own PR alone: skip it, and say so.
for f in acceptance/*/[0-9]*; do
  if grep -qF -- "- $f:" acceptance/RETIRED.md 2>/dev/null; then echo "SKIP $f (retired: acceptance/RETIRED.md)"; continue; fi
  node "$f" > /tmp/out.txt 2>&1 || { echo "FAIL $f"; cat /tmp/out.txt; exit 1; }
done
`;

const push = (branch) => ({ event_name: "push", ref: `refs/heads/${branch}`, ref_name: branch, base_ref: "", head_ref: "", repository: "owner/repo",
  event: { ref: `refs/heads/${branch}`, repository: { default_branch: "main" } } });
const pr = (base) => ({ event_name: "pull_request", ref: "refs/pull/7/merge", ref_name: "7/merge", base_ref: base, head_ref: "onus/x", repository: "owner/repo",
  event: { number: 7, pull_request: { number: 7, base: { ref: base, sha: "b".repeat(40) }, head: { ref: "onus/x", sha: "c".repeat(40), repo: { full_name: "owner/repo" } } }, repository: { default_branch: "main" } } });
const CASES = [
  ["a push to main", push("main"), true],
  ["a pull request to main", pr("main"), true],
  ["a push to sprint/x", push("sprint/x"), false],
  ["a pull request to sprint/x", pr("sprint/x"), false],
];

// Does the trigger list start the workflow for this event? (branches filters with * and **)
const glob = (p) => new RegExp(`^${p.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*\*/g, "\u0000").replace(/\*/g, "[^/]*").replace(/\u0000/g, ".*")}$`);
function starts(on, gh) {
  const ev = typeof on === "string" ? { [on]: null } : Array.isArray(on) ? Object.fromEntries(on.map((e) => [e, null])) : on ?? {};
  if (!(gh.event_name in ev)) return false;
  const f = ev[gh.event_name] ?? {};
  const branch = gh.event_name === "push" ? gh.ref_name : gh.base_ref;
  if (f.branches) return [f.branches].flat().some((p) => glob(String(p)).test(branch));
  if (f["branches-ignore"]) return ![f["branches-ignore"]].flat().some((p) => glob(String(p)).test(branch));
  return true;
}

check(() => {
  const wf = workflow("check.yml");
  const found = Object.entries(wf.jobs ?? {}).flatMap(([j, job]) => (job.steps ?? []).map((s, n) => ({ j, job, s, n }))).filter((x) => x.s.name === NAME);
  if (found.length !== 1) fail(`check.yml has ${found.length} steps named "${NAME}", not 1`);
  const { j, job, s } = found[0];
  const norm = (t) => String(t ?? "").replace(/\s+$/gm, "").trim();
  if (norm(s.run) !== norm(SCRIPT)) fail(`the script of the step "${NAME}" changed:\n${s.run}`);
  const ctx = (github) => ({ github, inputs: {}, env: {}, vars: {}, secrets: {}, steps: {}, needs: {}, runner: { os: "Linux" }, job: {}, matrix: {}, strategy: {}, failed: false });
  const said = [];
  for (const [label, github, want] of CASES) {
    if (!starts(wf.on ?? wf.true, github)) fail(`check.yml does not start for ${label}`);
    if (!condition(job.if, ctx(github))) fail(`the job ${j} of check.yml does not run for ${label}`);
    const got = condition(s.if, ctx(github));
    if (got !== want) fail(`for ${label}, the condition of the step is ${got}, not ${want} (if: ${JSON.stringify(s.if ?? null)})`);
    const others = (job.steps ?? []).filter((x) => x !== s && x.if !== undefined && !condition(x.if, ctx(github)));
    if (others.length) fail(`for ${label}, other steps of the job ${j} do not run: ${others.map((x) => x.name ?? x.uses ?? x.run).join("; ")}`);
    said.push(`${label}: ${got}`);
  }
  return `the step "${NAME}" of check.yml keeps its name and script; its condition (${JSON.stringify(s.if)}) is ${said.join(", ")}, and the other steps still run`;
});

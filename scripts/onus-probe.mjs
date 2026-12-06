// The setup in each clean copy that `onus ci` makes, the changed test files, and `onus probe` (plan, revision 11, part C).
//   onus ci --base <ref> --setup "<command>"   the command runs in each copy, before a check or a test runs there
//   onus probe <sprint> | --base <ref> [--setup "<command>"]   the files of the work that no check depends on
// The command runs with ONUS_ROOT, the path of the repository: a project can link its installed packages
// (for example `ln -s "$ONUS_ROOT/node_modules" node_modules`) and not install them again.
// onus-more.mjs loads this file when it is there; it imports no other file of Onus (the probe gets `runCheck` from it).
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

/** Run the setup command in the copy `dir`. Returns null when it passes (or when there is no command), else the fault, which names the copy. */
export function setupFault(dir, root, command, timeoutMs = 120_000) {
  if (!command) return null;
  const r = spawnSync("sh", ["-c", command], { cwd: dir, encoding: "utf8", timeout: timeoutMs, env: { ...process.env, ONUS_ROOT: root } });
  if (r.status === 0) return null;
  const exit = r.error?.code === "ETIMEDOUT" ? "timeout" : r.status ?? r.signal ?? "error";
  const output = `${r.stdout ?? ""}${r.stderr ?? ""}`.trim().split("\n").slice(-5).join(" | ");
  return `the setup failed in the copy ${dir} (exit ${exit})${output ? `: ${output}` : ""}`;
}

const gitIn = (dir, ...args) => spawnSync("git", args, { cwd: dir, encoding: "buffer", maxBuffer: 1 << 28 });
const text = (r) => (r.status === 0 ? r.stdout.toString("utf8") : null);

/**
 * The hunks of `git diff -U0` of one file that change or remove old lines, as a patch; a hunk that only adds lines
 * (`-a,0`) is not in it. Null when the diff has no such hunk.
 */
export function oldLineHunks(diff) {
  const rows = diff.split("\n");
  const start = rows.findIndex((r) => r.startsWith("@@"));
  if (start < 0) return null;
  const head = rows.slice(0, start);
  const kept = [];
  let keep = false;
  for (const r of rows.slice(start)) {
    if (r.startsWith("@@")) keep = !/^@@ -\d+,0 /.test(r);
    if (keep) kept.push(r);
  }
  return kept.length ? `${[...head, ...kept].join("\n").replace(/\n*$/, "")}\n` : null;
}

/**
 * The changed test files of a sprint that passes (plan, revision 11, part C, item 2). Each test file (`isTest`) of
 * the plan commit that is different at HEAD is a new check: it must fail before the work. In a copy of the head and
 * a copy of the plan commit (each with the setup first), with the test command `tests`:
 * 1. the head with the plan commit's version of each such file: a pass ends the steps;
 * 2. the head with the old version of one file: a pass says nothing of the file;
 * 3. the plan commit with the new version of the file: a pass is tamper ("the test passes before and after the work");
 * 4. else a line "test expectation changed", with no change of the result;
 * 5. the plan commit with the old version and only the hunks that change or remove old lines: a pass adds the words
 *    "only added lines tell the old code from the new code".
 * Returns the tamper lines, the note lines, and the fault of a setup that failed (or null).
 */
export function changedTests(root, { plan, tests, isTest, setup = null, timeoutMs = 120_000 }) {
  const out = { tamper: [], notes: [], setup: null };
  const files = (text(gitIn(root, "diff", "--no-renames", "--name-only", "--diff-filter=M", plan, "HEAD")) ?? "").split("\n").filter((f) => f && isTest(f));
  if (!files.length) return out;
  const tmp = mkdtempSync(join(tmpdir(), "onus-tests-"));
  const copies = [];
  const copy = (name, rev) => {
    const dir = join(tmp, name);
    if (gitIn(root, "worktree", "add", "--detach", "--force", dir, rev).status !== 0) throw new Error(`git worktree add ${rev} failed`);
    copies.push(dir);
    return dir;
  };
  const blob = (rev, f) => gitIn(root, "show", `${rev}:${f}`).stdout;
  const put = (dir, f, data) => { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), data); };
  const passes = (dir) => {
    const r = spawnSync("sh", ["-c", tests], { cwd: dir, encoding: "utf8", timeout: timeoutMs, maxBuffer: 1 << 28 });
    return r.status === 0 && !r.error;
  };
  try {
    const head = copy("head", "HEAD");
    if ((out.setup = setupFault(head, root, setup, timeoutMs))) return out;
    for (const f of files) put(head, f, blob(plan, f));
    if (passes(head)) return out;
    for (const f of files) put(head, f, blob("HEAD", f));
    let before = null;
    for (const f of files) {
      put(head, f, blob(plan, f));
      const oldPasses = passes(head);
      put(head, f, blob("HEAD", f));
      if (oldPasses) continue;
      if (!before) {
        before = copy("plan", plan);
        if ((out.setup = setupFault(before, root, setup, timeoutMs))) return out;
      }
      put(before, f, blob("HEAD", f));
      const newPasses = passes(before);
      put(before, f, blob(plan, f));
      if (newPasses) { out.tamper.push(`the test passes before and after the work: ${f}`); continue; }
      const patch = oldLineHunks(text(gitIn(root, "diff", "-U0", "--no-color", "--no-renames", plan, "HEAD", "--", f)) ?? "");
      const file = join(tmp, "hunks.patch");
      if (patch) writeFileSync(file, patch);
      const applied = !patch || gitIn(before, "apply", "--unidiff-zero", "--whitespace=nowarn", file).status === 0;
      const onlyAdded = applied && passes(before);
      put(before, f, blob(plan, f));
      out.notes.push(`test expectation changed: ${f}${onlyAdded ? " (only added lines tell the old code from the new code)" : ""}`);
    }
    return out;
  } finally {
    for (const dir of copies) gitIn(root, "worktree", "remove", "--force", dir);
    rmSync(tmp, { recursive: true, force: true });
  }
}

/** The paths of the probe's work that are not the work: the checks, the evidence and the notes. */
const NOT_WORK = /^(acceptance|evidence|notes)\//;

/**
 * The work of a sprint (rule 1): the diff from its plan commit (the commit that adds its LOCK.json) to the commit
 * that first holds evidence/<sprint>.md, with no acceptance/, evidence/ and notes/. Each file has `added`: true when
 * the plan commit does not hold it. Returns { plan, done, files }, or { skipped } with the reason.
 */
export function sprintWork(root, sprint) {
  const adds = (range, path) => (text(gitIn(root, "log", "--diff-filter=A", "--format=%H", ...range, "--", path)) ?? "").split("\n").filter(Boolean);
  const plan = adds([], `acceptance/${sprint}/LOCK.json`).pop();
  if (!plan) return { skipped: "no commit adds its LOCK.json" };
  const done = adds([`${plan}..HEAD`], `evidence/${sprint}.md`).pop();
  if (!done) return { skipped: `no commit after the plan commit holds evidence/${sprint}.md` };
  const rows = (text(gitIn(root, "diff", "--no-renames", "--name-status", "-z", plan, done)) ?? "").split("\0");
  const files = [];
  for (let i = 0; i + 1 < rows.length; i += 2) if (!NOT_WORK.test(rows[i + 1])) files.push({ path: rows[i + 1], added: rows[i] === "A" });
  return { plan, done, files };
}

/**
 * The units of the probe for one sprint (rule 2): one for each file of the work. `back` puts the file of the plan
 * commit in the copy (a new file is removed); `again` puts the file of the head back (rule 4). A later form of the
 * probe can give other units (for example the blocks of a file) to `probeSprint`.
 */
export function fileUnits(work) {
  // The file as it is at `rev`: checked out from it, or removed when `rev` does not hold it.
  const at = (dir, rev, f) => (rev && gitIn(dir, "cat-file", "-e", `${rev}:${f}`).status === 0 ? gitIn(dir, "checkout", "-q", rev, "--", f) : rmSync(join(dir, f), { force: true }));
  return work.files.map((f) => ({ name: f.path, back: (dir) => at(dir, f.added ? null : work.plan, f.path), again: (dir) => at(dir, "HEAD", f.path) }));
}

/**
 * Probe one sprint in the copy `dir` of the head. The locked checks run there first: when one fails, the sprint does
 * not pass and the probe skips it. Then for each unit (rule 3): `back`, the checks, quick ones first (by their time in
 * the first run), up to the first one that fails, then `again`. Returns { free, units, ms } (`free`: the names of the
 * units that no check depends on), or { skipped } with the reason. No project test runs.
 */
export function probeSprint(root, dir, sprint, { runCheck, timeoutMs = 120_000, units = fileUnits } = {}) {
  const lockFile = join(dir, "acceptance", sprint, "LOCK.json");
  if (!existsSync(lockFile)) return { skipped: `no acceptance/${sprint}/LOCK.json at the head` };
  const work = sprintWork(root, sprint);
  if (work.skipped) return work;
  const lock = JSON.parse(readFileSync(lockFile, "utf8"));
  const start = Date.now();
  const timed = [...lock.checks, ...(lock.added ?? [])].map((c) => {
    const t = Date.now();
    const r = runCheck(dir, `acceptance/${sprint}/${c.file}`, timeoutMs);
    return { file: c.file, pass: r.pass, ms: Date.now() - t };
  });
  const failed = timed.find((c) => !c.pass);
  if (failed) return { skipped: `${failed.file} fails at the head; the probe is for a sprint that passes` };
  const order = timed.sort((a, b) => a.ms - b.ms || a.file.localeCompare(b.file)).map((c) => c.file);
  const all = units(work);
  const free = [];
  for (const u of all) {
    u.back(dir);
    try {
      if (order.every((file) => runCheck(dir, `acceptance/${sprint}/${file}`, timeoutMs).pass)) free.push(u.name);
    } finally { u.again(dir); }
  }
  return { free, units: all.length, ms: Date.now() - start };
}

/**
 * `onus probe`: one copy of the head (with the setup first), each sprint of `sprints` probed in it, and the report:
 * for each sprint, the count and the paths of the files that no check depends on. It changes no result and no file
 * of the repository (the copy is a worktree in a temporary folder, removed at the end). Returns the results by sprint.
 */
export function probe(root, sprints, { runCheck, setup = null, timeoutMs = 120_000, units = fileUnits, say = console.log } = {}) {
  const tmp = mkdtempSync(join(tmpdir(), "onus-probe-"));
  const dir = join(tmp, "head");
  const out = {};
  try {
    if (gitIn(root, "worktree", "add", "--detach", "--force", dir, "HEAD").status !== 0) throw new Error("git worktree add HEAD failed");
    const fault = setupFault(dir, root, setup, timeoutMs);
    for (const sprint of sprints) {
      const r = (out[sprint] = fault ? { skipped: fault } : probeSprint(root, dir, sprint, { runCheck, timeoutMs, units }));
      if (r.skipped) { say(`probe: ${sprint}: skipped: ${r.skipped}`); continue; }
      say(`probe: ${sprint}: ${r.free.length} of ${r.units} files of the work have no check that depends on them (${(r.ms / 1000).toFixed(1)} s)`);
      for (const name of r.free) say(`  ${name}`);
    }
    if (!sprints.length) say("probe: no sprint to probe");
    return out;
  } finally {
    gitIn(root, "worktree", "remove", "--force", dir);
    rmSync(tmp, { recursive: true, force: true });
  }
}

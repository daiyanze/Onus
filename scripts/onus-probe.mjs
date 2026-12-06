// The setup in each clean copy that `onus ci` makes, and the changed test files (plan, revision 11, part C).
//   onus ci --base <ref> --setup "<command>"   the command runs in each copy, before a check or a test runs there
// The command runs with ONUS_ROOT, the path of the repository: a project can link its installed packages
// (for example `ln -s "$ONUS_ROOT/node_modules" node_modules`) and not install them again.
// onus-more.mjs loads this file when it is there; it imports no other file of Onus.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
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

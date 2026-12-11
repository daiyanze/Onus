// The setup in each clean copy that `onus ci` makes, the changed test files, and `onus probe` (plan, revision 11, part C).
//   onus ci --base <ref> --setup "<command>"   the command runs in each copy, before a check or a test runs there
//   onus probe <sprint> | --base <ref> [--setup "<command>"] [--blocks]   the files of the work that no check depends on;
//     with --blocks, also the paragraphs of added lines that no check depends on, and the checks that no paragraph changes
// The command runs with ONUS_ROOT, the path of the repository: a project can link its installed packages
// (for example `ln -s "$ONUS_ROOT/node_modules" node_modules`) and not install them again.
// onus-more.mjs loads this file when it is there; it imports no other file of Onus (the probe gets `runCheck` from it).
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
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
  const files = (text(gitIn(root, "diff", "-z", "--no-renames", "--name-only", "--diff-filter=M", plan, "HEAD")) ?? "").split("\0").filter((f) => f && isTest(f));
  if (!files.length) return out;
  // The real path, as for each copy under the temp folder: a line that names it gives what `pwd` gives there.
  const tmp = realpathSync(mkdtempSync(join(tmpdir(), "onus-tests-")));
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

/** The paragraphs of `lines`: runs of lines with no empty line (a line of only spaces is empty), as [first, last] (0-based). */
export function paragraphs(lines) {
  const out = [];
  lines.forEach((l, i) => {
    if (!l.trim()) return;
    const last = out[out.length - 1];
    if (last && last[1] === i - 1) last[1] = i;
    else out.push([i, i]);
  });
  return out;
}

/** The hunks of a `git diff -U0`: { a, b, c, d } for each `@@ -a,b +c,d @@` (a count that is not there is 1). */
export function hunks(diff) {
  return [...diff.matchAll(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/gm)].map((m) => ({ a: +m[1], b: m[2] === undefined ? 1 : +m[2], c: +m[3], d: m[4] === undefined ? 1 : +m[4] }));
}

/** The lines (1-based) of the new side that the hunks add. */
export const addedLines = (hs) => hs.flatMap((h) => Array.from({ length: h.d }, (_, i) => h.c + i));

/**
 * Line `n` (1-based) of the old side, at its place on the new side of the hunks `hs`; null when a hunk removes or
 * changes it.
 */
export function moveLine(n, hs) {
  let shift = 0;
  for (const h of hs) {
    if (h.b > 0 && n >= h.a && n < h.a + h.b) return null;
    if (h.b > 0 ? h.a + h.b - 1 < n : h.a < n) shift += h.d - h.b;
  }
  return n + shift;
}

/**
 * The units of `--blocks` (plan, revision 11, part C, item 4): one for each paragraph of a file of the work (as it is
 * in the copy `dir` of the head) that holds lines that the sprint added (the diff from the plan commit to the commit
 * of the evidence, moved to their place at the head). `back` removes those lines; `again` puts the file back as it was.
 * A file that is gone at the head, a binary file, or a file of the copy that is not as at the head gives no unit.
 */
export function blockUnits(dir, work) {
  const units = [];
  for (const f of work.files) {
    const file = join(dir, f.path);
    const head = gitIn(dir, "cat-file", "blob", `HEAD:${f.path}`);
    if (head.status !== 0 || !existsSync(file)) continue;
    const before = readFileSync(file);
    if (!before.equals(head.stdout) || before.includes(0)) continue;
    const diff = (from, to) => hunks(text(gitIn(dir, "diff", "-U0", "--no-color", "--no-ext-diff", "--no-renames", from, to, "--", f.path)) ?? "");
    const later = diff(work.done, "HEAD");
    const added = new Set(addedLines(diff(work.plan, work.done)).map((n) => moveLine(n, later)).filter((n) => n !== null));
    const content = before.toString("utf8");
    const lines = content.split("\n");
    for (const [first, last] of paragraphs(lines)) {
      const gone = new Set();
      for (let i = first; i <= last; i++) if (added.has(i + 1)) gone.add(i);
      if (!gone.size) continue;
      units.push({
        name: `${f.path}:${first + 1}-${last + 1}`,
        back: () => writeFileSync(file, lines.filter((_, i) => !gone.has(i)).join("\n")),
        again: () => writeFileSync(file, before),
      });
    }
  }
  return units;
}

/**
 * Why a run of a check (`runCheck`) proves nothing, or null: the reasons of `refusal` in onus-more.mjs (this file
 * imports no other file of Onus). A unit depends on a check only when the check ends by itself with an exit code that
 * is not 0. A check that fails because the unit took away a file that it imports still depends: no script can tell the two apart.
 */
export function refusal(r) {
  if (r.exit === "timeout") return "timeout";
  if (r.exit === "error") return "cannot start";
  if (typeof r.exit === "string" && r.exit.startsWith("SIG")) return "signal";
  return r.exit === "no result" ? "no output" : null;
}

/**
 * The checks of `order` run with one unit taken away, up to the first that fails by itself (`all`: every check).
 * Returns { failed, refused }: the checks that depend on the unit, and { file, why } for each run that proves nothing.
 */
function runUnit(dir, sprint, order, { runCheck, timeoutMs, all = false }) {
  const failed = [], refused = [];
  for (const file of order) {
    const r = runCheck(dir, `acceptance/${sprint}/${file}`, timeoutMs);
    if (r.pass) continue;
    const why = refusal(r);
    if (why) { refused.push({ file, why }); continue; }
    failed.push(file);
    if (!all) break;
  }
  return { failed, refused };
}

/** The line of the report for a unit that is not known: the unit, then each check whose run proves nothing, with its reason. */
const unknownLine = (u) => `  ${u.name}: ${u.refused.map((c) => `${c.file} (${c.why})`).join(", ")}`;

/**
 * Run each unit of `--blocks` with every check (not only up to the first that fails), then put it back. Returns
 * { free, units, kept }: the names of the units that no check depends on, their count, and the checks (of `order`)
 * that pass with every unit.
 */
export function probeBlocks(dir, sprint, order, all, { runCheck, timeoutMs = 120_000 }) {
  const changed = new Set();
  const free = [], unknown = [];
  for (const u of all) {
    u.back(dir);
    try {
      const { failed, refused } = runUnit(dir, sprint, order, { runCheck, timeoutMs, all: true });
      // A check whose run proves nothing does not pass "whatever these files say": it is not in `kept`.
      for (const file of [...failed, ...refused.map((c) => c.file)]) changed.add(file);
      if (!failed.length) (refused.length ? unknown.push({ name: u.name, refused }) : free.push(u.name));
    } finally { u.again(dir); }
  }
  return { free, unknown, units: all.length, kept: order.filter((file) => !changed.has(file)).sort() };
}

/**
 * Probe one sprint in the copy `dir` of the head. The locked checks run there first: when one fails, the sprint does
 * not pass and the probe skips it. Then for each unit (rule 3): `back`, the checks, quick ones first (by their time in
 * the first run), up to the first one that fails by itself, then `again`. Returns { free, unknown, units, ms } (`free`:
 * the names of the units that no check depends on; `unknown`: { name, refused } for each unit with no check that
 * depends on it and a run that `refusal` names), or { skipped } with the reason. No project test runs. With `blocks`, the result
 * also has `blocks` (probeBlocks), after the files and in the same copy.
 */
export function probeSprint(root, dir, sprint, { runCheck, timeoutMs = 120_000, units = fileUnits, blocks = false } = {}) {
  const lockFile = join(dir, "acceptance", sprint, "LOCK.json");
  if (!existsSync(lockFile)) return { skipped: `no acceptance/${sprint}/LOCK.json at the head` };
  const work = sprintWork(root, sprint);
  if (work.skipped) return work;
  const lock = JSON.parse(readFileSync(lockFile, "utf8"));
  const start = Date.now();
  const voided = new Set((lock.voids ?? []).map((v) => v.file)); // `onus lock --void`: a voided check does not run; its replacement does
  const timed = [...lock.checks, ...(lock.added ?? []), ...(lock.voids ?? []).filter((v) => v.replace).map((v) => ({ file: v.replace }))].filter((c) => !voided.has(c.file)).map((c) => {
    const t = Date.now();
    const r = runCheck(dir, `acceptance/${sprint}/${c.file}`, timeoutMs);
    return { file: c.file, pass: r.pass, ms: Date.now() - t };
  });
  const failed = timed.find((c) => !c.pass);
  if (failed) return { skipped: `${failed.file} fails at the head; the probe is for a sprint that passes` };
  const order = timed.sort((a, b) => a.ms - b.ms || a.file.localeCompare(b.file)).map((c) => c.file);
  const all = units(work);
  const free = [], unknown = [];
  for (const u of all) {
    u.back(dir);
    try {
      const { failed, refused } = runUnit(dir, sprint, order, { runCheck, timeoutMs });
      if (!failed.length) (refused.length ? unknown.push({ name: u.name, refused }) : free.push(u.name));
    } finally { u.again(dir); }
  }
  const blocked = blocks ? probeBlocks(dir, sprint, order, blockUnits(dir, work), { runCheck, timeoutMs }) : undefined;
  return { free, unknown, units: all.length, ms: Date.now() - start, ...(blocked && { blocks: blocked }) };
}

/**
 * The report of `--blocks` for one sprint: the count and the names of the paragraphs that no check depends on, then
 * the checks that no paragraph changes, with the words "it passes whatever these files say".
 */
export function blocksReport(sprint, b, say = console.log) {
  say(`probe: ${sprint}: ${b.free.length} of ${b.units} paragraphs with added lines have no check that depends on them`);
  for (const name of b.free) say(`  ${name}`);
  if (b.unknown?.length) say(`probe: ${sprint}: not known for ${b.unknown.length} of ${b.units} paragraphs: no check failed by itself, and a run proves nothing`);
  for (const u of b.unknown ?? []) say(unknownLine(u));
  if (!b.kept.length) { say(`probe: ${sprint}: each check depends on a paragraph with added lines`); return; }
  say(`probe: ${sprint}: no paragraph changes ${b.kept.length === 1 ? "this check" : `these ${b.kept.length} checks`}: it passes whatever these files say`);
  for (const file of b.kept) say(`  ${file}`);
}

/**
 * `onus probe`: one copy of the head (with the setup first), each sprint of `sprints` probed in it, and the report:
 * for each sprint, the count and the paths of the files that no check depends on. It changes no result and no file
 * of the repository (the copy is a worktree in a temporary folder, removed at the end). Returns the results by sprint.
 * With `blocks`, the report of each sprint also has blocksReport.
 */
export function probe(root, sprints, { runCheck, setup = null, timeoutMs = 120_000, units = fileUnits, blocks = false, say = console.log } = {}) {
  const tmp = realpathSync(mkdtempSync(join(tmpdir(), "onus-probe-")));
  const dir = join(tmp, "head");
  const out = {};
  try {
    if (gitIn(root, "worktree", "add", "--detach", "--force", dir, "HEAD").status !== 0) throw new Error("git worktree add HEAD failed");
    const fault = setupFault(dir, root, setup, timeoutMs);
    for (const sprint of sprints) {
      const r = (out[sprint] = fault ? { skipped: fault } : probeSprint(root, dir, sprint, { runCheck, timeoutMs, units, blocks }));
      if (r.skipped) { say(`probe: ${sprint}: skipped: ${r.skipped}`); continue; }
      say(`probe: ${sprint}: ${r.free.length} of ${r.units} files of the work have no check that depends on them (${(r.ms / 1000).toFixed(1)} s)`);
      for (const name of r.free) say(`  ${name}`);
      if (r.unknown.length) say(`probe: ${sprint}: not known for ${r.unknown.length} of ${r.units} files of the work: no check failed by itself, and a run proves nothing`);
      for (const u of r.unknown) say(unknownLine(u));
      if (r.blocks) blocksReport(sprint, r.blocks, say);
    }
    if (!sprints.length) say("probe: no sprint to probe");
    return out;
  } finally {
    gitIn(root, "worktree", "remove", "--force", dir);
    rmSync(tmp, { recursive: true, force: true });
  }
}

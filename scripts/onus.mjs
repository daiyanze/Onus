#!/usr/bin/env node
// Onus: lock the acceptance checks before the work, then prove them after it. No model decides a result here.
// Commands: lock, verify, report, ci, void, brief, guard (USAGE below; README.md). A sprint lives in acceptance/<sprint>/: REQUEST.md,
// checks named <n>-<name>.<ext>, helper files, LOCK.json. verify and ci print a markdown report (also to
// $GITHUB_STEP_SUMMARY). Exit codes: 0 pass, 1 fail, 2 tamper, 3 blocked or capped (a cap of the lock is reached).
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

export const EXIT = { pass: 0, fail: 1, tamper: 2, blocked: 3, capped: 3 };
/** The caps of a lock when a flag is not given, also for a lock from before the caps: runs of the run log, minutes from the plan commit, tokens (Stop hook). */
export const CAPS = { runs: 10, minutes: 120, tokens: null };
/** Runs in a row with the same failing set, on states that differ, before verify says blocked (no progress). */
export const NO_PROGRESS = 5;
export const RUNNERS = { ".mjs": ["node"], ".js": ["node"], ".cjs": ["node"], ".sh": ["sh"], ".py": ["python3"] };
export const RETIRED = "acceptance/RETIRED.md";
export const NOT_CONFIRMED = "the person did not confirm the checks before the work";
export const NO_SPRINT = "no sprint: this pull request must go through /onus";
/** The tools that the PreToolUse guard looks at: each names its file in file_path (NotebookEdit: notebook_path). */
const EDIT_TOOLS = new Set(["Edit", "Write", "MultiEdit", "NotebookEdit"]);
const TIMEOUT = 120_000, TAIL = 20, HEAD_LINES = 5;
const TEST_FILE = /(^|\/)(tests?|__tests__)\/|[._](test|spec)\.[^/]+$|(^|\/)test_[^/]+\.py$/;
/** A line that switches tests off or narrows the run. */
const TEST_MARK = /\.(skip|only|todo)\b|\bx(it|describe)\(|@pytest\.mark\.skip|\bt\.Skip\(/;
const UNLOCKED = new Set(["LOCK.json", "BLOCKED.md", "CONFIRMED.md", "RISK-ANSWERS.md"]);
/** The risk list of the project: `- <id> | <path glob or /regex/> | <question> | from: <refs>`. The answers of a sprint: acceptance/<sprint>/RISK-ANSWERS.md. */
export const RISKS = "acceptance/RISKS.md";
const UNSTARTED = "You started /onus, and there is no lock on a branch onus/<sprint>. Do the steps of the skill in order: the branch, the checks, onus lock, the plan commit, the work, onus verify. A small request is no reason to skip them: without the lock and onus verify, the work is not done. If a step cannot be done, report which and why.";

export class Stop extends Error {
  constructor(message, code = 1) { super(message); this.code = code; }
}

export const isTest = (f) => TEST_FILE.test(f) && !f.startsWith("acceptance/");
/** A file that is never work: the checks in acceptance/, and the plan files of the split skill in .onus/. */
const notWork = (f) => f.startsWith("acceptance/") || f.startsWith(".onus/");
const isCheck = (f) => /^\d+-[^/]+$/.test(f);
const dirOf = (sprint) => `acceptance/${sprint}`;
const sha = (data) => createHash("sha256").update(data).digest("hex");
const idOf = (bytes) => sha(bytes).slice(0, 12);
const tail = (text) => text.trimEnd().split("\n").slice(-TAIL).join("\n");
const lines = (text) => (text ? text.split("\n").filter(Boolean) : []);
const hashOf = (root, file) => (existsSync(join(root, file)) ? sha(readFileSync(join(root, file))) : null);
const readText = (root, file) => (existsSync(join(root, file)) ? readFileSync(join(root, file), "utf8") : null);
export const git = (root, ...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1 << 28 }).trimEnd();
const tryGit = (root, ...args) => { try { return git(root, ...args); } catch { return null; } };
/** The paths that a git command lists, as they are (-z: never quoted). */
export const gitPaths = (root, command, ...args) => git(root, command, "-z", ...args).split("\0").filter(Boolean);
const blobAt = (root, rev, file) => { const r = spawnSync("git", ["show", `${rev}:${file}`], { cwd: root, maxBuffer: 1 << 28 }); return r.status === 0 ? r.stdout : null; };
const isAncestor = (root, a, b) => tryGit(root, "merge-base", "--is-ancestor", a, b) !== null;
/** Files under `dir`, relative to it, sorted. */
const walk = (root, dir) => (existsSync(join(root, dir)) ? readdirSync(join(root, dir), { recursive: true }).filter((f) => statSync(join(root, dir, f)).isFile()).map((f) => f.split(sep).join("/")).sort() : []);
/** One process: its exit (a code, "timeout", a signal or "error") and the last lines of its output. */
function run(cmd, args, cwd, timeoutMs, env = {}) {
  const r = spawnSync(cmd, args, { cwd, encoding: "utf8", timeout: timeoutMs, env: { ...process.env, ...env }, maxBuffer: 1 << 28 });
  return { exit: r.error?.code === "ETIMEDOUT" ? "timeout" : r.status ?? r.signal ?? "error", output: tail(`${r.stdout ?? ""}${r.stderr ?? ""}`) };
}
/** The values of the lines `// <key>: <value>` (or #, --, ;) in the first 5 lines of a check. */
const directives = (text, key) => (text ?? "").split("\n").slice(0, HEAD_LINES)
  .map((row) => /^\s*(?:#|\/\/|--|;)\s*(\w+):\s*(.*?)\s*$/.exec(row)).filter((m) => m && m[1].toLowerCase() === key).map((m) => m[2]);
export const testNames = (text) => directives(text, "test");
/** Where and with what a check runs: `// cwd: <folder>` (in the repository) and `// env: NAME=value` ($ONUS_ROOT: the root). */
export function checkPlace(root, file) {
  const text = readText(root, file), place = { cwd: root, env: {}, fault: null };
  for (const v of directives(text, "env")) { const m = /^([A-Za-z_]\w*)=(.*)$/.exec(v); if (m) place.env[m[1]] = m[2].replaceAll("$ONUS_ROOT", root); }
  for (const v of directives(text, "cwd")) {
    place.cwd = resolve(root, v);
    if (place.cwd !== root && !place.cwd.startsWith(`${root}/`)) place.fault = `the cwd ${v} is not in the repository`;
  }
  return place;
}
/** Run one check. It passes only with exit 0 and some output: silence proves nothing. */
export function runCheck(root, file, timeoutMs = TIMEOUT) {
  const place = checkPlace(root, file);
  if (place.fault) return { exit: "cwd", output: place.fault, pass: false };
  const runner = RUNNERS[extname(file)] ?? [];
  const [cmd, ...args] = [...runner, place.cwd === root ? (runner.length ? file : `./${file}`) : join(root, file)];
  const r = run(cmd, args, place.cwd, timeoutMs, { ...place.env, ONUS_ROOT: root });
  const silent = r.exit === 0 && !r.output.trim();
  return { ...r, exit: silent ? "no result" : r.exit, pass: r.exit === 0 && !silent };
}
/** Why a run proves nothing, or null: a check fails only when it ends by itself with an exit code that is not 0. */
export const refusal = (r) => (r.exit === "cwd" ? r.output : { timeout: "timeout", error: "cannot start", "no result": "no output" }[r.exit] ?? (String(r.exit).startsWith("SIG") ? "signal" : null));
function refuse(file, r) {
  if (refusal(r)) throw new Stop(`${file} is refused: ${refusal(r)}. A check must end by itself, with an exit code (and output with exit 0).`);
  return r;
}
const runTests = (root, command, timeoutMs) => { const r = run("sh", ["-c", command], root, timeoutMs); return { command, ...r, pass: r.exit === 0 }; };
const lockPath = (root, sprint) => join(root, dirOf(sprint), "LOCK.json");
const readLock = (root, sprint) => (existsSync(lockPath(root, sprint)) ? JSON.parse(readFileSync(lockPath(root, sprint), "utf8")) : null);
const writeLock = (root, sprint, lock) => { writeFileSync(lockPath(root, sprint), `${JSON.stringify(lock, null, 2)}\n`); return idOf(readFileSync(lockPath(root, sprint))); };
const voidsOf = (lock) => lock?.voids ?? [];
/** The checks that run, in order: the checks, the added checks and each replacement, with no voided check. */
export function liveChecks(lock) {
  const voided = new Set(voidsOf(lock).map((v) => v.file));
  const replacements = voidsOf(lock).filter((v) => v.replace).map((v) => ({ file: v.replace, failExit: v.failExit, failOutput: v.failOutput, testFiles: v.testFiles }));
  return [...lock.checks, ...(lock.added ?? []), ...replacements].filter((c) => !voided.has(c.file));
}
/** The test files that the live checks name: path -> { hash, by }. `without`: a check that does not count. */
function heldTests(lock, without = null) {
  const held = new Map();
  for (const c of lock ? liveChecks(lock) : []) if (c.file !== without) for (const [p, hash] of Object.entries(c.testFiles ?? {})) if (!held.has(p)) held.set(p, { hash, by: c.file });
  return held;
}
/** Each test file that an entry of the lock names, live or voided. */
const namedPaths = (lock) => [...new Set([...(lock?.checks ?? []), ...(lock?.added ?? []), ...voidsOf(lock)].flatMap((c) => Object.keys(c.testFiles ?? {})))];
/** The lock entry part for the test files that a check names (`// test: <path>`): { testFiles: { path: sha256 } }, or {}. */
function namedTests(root, sprint, file, lock = null, without = null) {
  const names = testNames(readText(root, `${dirOf(sprint)}/${file}`)), held = heldTests(lock, without), testFiles = {};
  for (const name of names) {
    const stop = (why) => { throw new Stop(`${file} is refused: its test file ${name || "(no path)"} ${why}. A line \`test: <path>\` names a file of the repository that is not in acceptance/; the path is relative to the root.`); };
    const path = resolve(root, name), rel = relative(root, path).split(sep).join("/");
    if (!name || !rel || rel === ".." || rel.startsWith("../") || isAbsolute(rel)) stop("is not in the repository");
    if (rel.startsWith("acceptance/")) stop("is in acceptance/");
    if (!existsSync(path) || !statSync(path).isFile()) stop("is not there");
    if (/^\.\.(\/|$)/.test(relative(realpathSync(root), realpathSync(path)).split(sep).join("/"))) stop("is not in the repository");
    const hash = sha(readFileSync(path));
    if (held.has(rel) && held.get(rel).hash !== hash) stop(`has other content in the lock (${held.get(rel).by} names it)`);
    testFiles[rel] = hash;
  }
  return names.length ? { testFiles } : {};
}
const testFileFaults = (root, lock) => [...heldTests(lock)].filter(([p, { hash }]) => hashOf(root, p) !== hash).map(([p, { by }]) => `${hashOf(root, p) ? "changed" : "deleted"}: ${p} (the test file that ${by} names)`);
const commitLine = (root, sprint) => { const held = [...heldTests(readLock(root, sprint)).keys()]; return `Commit ${dirOf(sprint)}/${held.length ? ` and ${held.join(", ")}` : ""} alone, before any work.`; };
/** The caps for a new lock: each given value is a positive integer, else it is refused; a value not given is the default. */
export function capsFor(given = {}) {
  for (const k of Object.keys(CAPS)) if (given[k] != null && !(Number.isSafeInteger(given[k]) && given[k] > 0)) throw new Stop(`--max-${k} needs a positive integer, not ${JSON.stringify(given[k])}. No lock is written.`);
  return Object.fromEntries(Object.entries(CAPS).map(([k, v]) => [k, given[k] ?? v]));
}
const capsOf = (lock) => ({ ...CAPS, ...lock?.caps });
/** Lock a sprint: every check must fail now. The tests run one time (testsAtLock).
 *  With redo, the sprint must have a lock that is in no commit: the new lock replaces it, from the given flags only, and the old CONFIRMED.md goes. A refused redo changes nothing. */
export function lock(root, sprint, { tests = null, confirm = false, caps = {}, redo = false, timeoutMs = TIMEOUT } = {}) {
  const dir = dirOf(sprint), limits = capsFor(caps);
  if (!existsSync(join(root, dir, "REQUEST.md"))) throw new Stop(`no ${dir}/REQUEST.md: the owner's request, word for word`);
  const brief = readText(root, `${dir}/BRIEF.md`), briefGaps = brief === null ? [] : briefFaults(brief);
  if (briefGaps.length) throw new Stop(`${dir}/BRIEF.md is not complete (onus brief --check):\n${briefGaps.join("\n")}\nNo lock is written.`);
  if (redo && !readLock(root, sprint)) throw new Stop(`${dir} is not locked: --redo replaces a lock. Run \`onus lock ${sprint}\` with no --redo. No lock is written.`);
  if (redo && lockVersions(root, sprint)) throw new Stop(`the lock of ${dir} is in a commit: the plan commit is made, so --redo is refused. Add a check with --add, or void a wrong check with onus void. The lock did not change.`);
  if (!redo && readLock(root, sprint)) throw new Stop(`${dir} is locked. Add a check with --add; a lock is not made again. Before the plan commit, \`onus lock ${sprint} --redo\` replaces the lock.`);
  const names = walk(root, dir).filter((f) => !UNLOCKED.has(f)), files = names.filter(isCheck);
  if (!files.length) throw new Stop(`no check in ${dir}: name each one <n>-<name>.<ext>`);
  const named = files.map((f) => namedTests(root, sprint, f)); // before any check runs
  const checks = files.map((file, i) => {
    const r = refuse(file, runCheck(root, `${dir}/${file}`, timeoutMs));
    if (r.pass) throw new Stop(`${file} passes before the work. A check must fail now.`);
    return { file, failExit: r.exit, failOutput: r.output, ...named[i] };
  });
  const testsAtLock = tests ? (({ exit, output }) => ({ exit, output }))(runTests(root, tests, timeoutMs)) : null;
  if (confirm || redo) rmSync(join(root, dir, "CONFIRMED.md"), { force: true });
  const id = writeLock(root, sprint, { version: 2, sprint, request: readText(root, `${dir}/REQUEST.md`).trim(), tests, ...(testsAtLock && { testsAtLock }), ...(confirm && { confirm: true }), caps: limits,
    files: Object.fromEntries(names.map((f) => [f, hashOf(root, `${dir}/${f}`)])), checks, added: [] });
  return { id, checks: checks.length, testsAtLock };
}

/** Add one check to a locked sprint. It must fail at the current work. */
export function addCheck(root, sprint, file, { timeoutMs = TIMEOUT } = {}) {
  const dir = dirOf(sprint), l = readLock(root, sprint);
  if (!l) throw new Stop(`${dir} is not locked`);
  if (!isCheck(file) || !existsSync(join(root, dir, file))) throw new Stop(`${file} is not a check in ${dir}`);
  if (l.files[file]) throw new Stop(`${file} is locked already`);
  const named = namedTests(root, sprint, file, l);
  const r = refuse(file, runCheck(root, `${dir}/${file}`, timeoutMs));
  if (r.pass) throw new Stop(`${file} passes now. A new check must fail at the current work.`);
  l.files[file] = hashOf(root, `${dir}/${file}`);
  (l.added ??= []).push({ file, failExit: r.exit, failOutput: r.output, ...named });
  return { id: writeLock(root, sprint, l), checks: liveChecks(l).length };
}

/** A clean copy of `rev` (a git worktree) for `fn`, then it goes. */
function inCopy(root, rev, fn) {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "onus-")));
  try { git(root, "worktree", "add", "--detach", "--force", dir, rev); return fn(dir); } finally { tryGit(root, "worktree", "remove", "--force", dir); rmSync(dir, { recursive: true, force: true }); }
}
/** In the copy `dir`: the sprint folder as `root` has it, and each of `files`. */
function sprintAsWorkTree(root, dir, sprint, files = []) {
  rmSync(join(dir, dirOf(sprint)), { recursive: true, force: true });
  for (const f of [dirOf(sprint), ...files]) if (existsSync(join(root, f))) cpSync(join(root, f), join(dir, f), { recursive: true });
}

/** onus void: a locked check goes out of the run. A check that passes now is voided only with a replacement, which must fail at the plan commit. */
export function voidCheck(root, sprint, { file, reason, replace = null, timeoutMs = TIMEOUT }) {
  const dir = dirOf(sprint), l = readLock(root, sprint);
  if (!l) throw new Stop(`${dir} is not locked: only a locked check can be voided`);
  const why = typeof reason === "string" ? reason.trim() : "";
  if (!why || /[\r\n]/.test(why)) throw new Stop("onus void needs --reason \"<text>\": one line, not empty. The lock did not change.");
  if (voidsOf(l).some((v) => v.file === file)) throw new Stop(`${file} is voided already`);
  if (!liveChecks(l).some((c) => c.file === file)) throw new Stop(`${file} is not a locked check of ${dir}`);
  const now = runCheck(root, `${dir}/${file}`, timeoutMs);
  if (now.pass && !replace) throw new Stop(`${file} passes now. A check that passes needs no void; to replace it, give --replace <new file>.`);
  const entry = { file, reason: why, voidExit: now.exit, voidOutput: now.output };
  if (replace) {
    if (!isCheck(replace) || !existsSync(join(root, dir, replace))) throw new Stop(`--replace ${replace}: not a check file in ${dir} (<n>-<name>.<ext>)`);
    if (l.files[replace]) throw new Stop(`--replace ${replace}: it is locked already. The replacement is a new check.`);
    const named = namedTests(root, sprint, replace, l, file), chain = lockVersions(root, sprint);
    if (!chain) throw new Stop(`the lock of ${dir} is in no commit: make the plan commit first`);
    const r = inCopy(root, chain.plan, (copy) => { sprintAsWorkTree(root, copy, sprint, Object.keys(named.testFiles ?? {})); return refuse(replace, runCheck(copy, `${dir}/${replace}`, timeoutMs)); });
    if (r.pass) throw new Stop(`--replace ${replace} passes at the plan commit. A replacement must fail before the work.`);
    l.files[replace] = hashOf(root, `${dir}/${replace}`);
    Object.assign(entry, { replace, failExit: r.exit, failOutput: r.output, ...named });
  }
  l.voids = [...voidsOf(l), entry];
  return { file, replace, id: writeLock(root, sprint, l) };
}

/** The versions of the lock in the history: the plan commit (it added the lock), then each later commit that changes it. */
function lockVersions(root, sprint) {
  const rel = `${dirOf(sprint)}/LOCK.json`;
  const plan = lines(tryGit(root, "log", "--diff-filter=A", "--format=%H", "--", rel)).pop();
  if (!plan) return null;
  const later = lines(tryGit(root, "rev-list", "--reverse", "--topo-order", `${plan}..HEAD`, "--", rel));
  return { plan, versions: [plan, ...later].map((commit) => ({ commit, text: blobAt(root, commit, rel)?.toString("utf8") ?? null })) };
}
/** The fields of a lock that never change: all but files, added and voids, which only grow. */
const fixed = ({ files, added, voids, ...rest }) => JSON.stringify(rest);
const startsWith = (now = [], was = []) => JSON.stringify(now.slice(0, was.length)) === JSON.stringify(was);

/** The lock chain: each version of the lock, then `current`, continues the one before it. Null when the lock is in no commit. */
export function chainFaults(root, sprint, current) {
  const chain = lockVersions(root, sprint);
  if (!chain) return null;
  const found = [], locks = chain.versions.map((v) => {
    try { const l = JSON.parse(v.text); if (l && typeof l === "object") return l; } catch { /* a fault below */ }
    found.push(`the lock is not there, or is not JSON, at ${v.commit.slice(0, 7)} (a commit after the plan commit)`);
  }).filter(Boolean);
  const first = locks[0] ?? current;
  locks.push(current);
  for (let i = 1; i < locks.length; i++) {
    const [was, now] = [locks[i - 1], locks[i]];
    if (fixed(was) !== fixed(now)) found.push("the lock changed after the plan commit");
    for (const [f, hash] of Object.entries(was.files ?? {})) if (now.files?.[f] !== hash) found.push(`lock entry changed: ${f}`);
    if (!startsWith(now.added, was.added)) found.push("lock added changed: it does not start with the added of an earlier version");
    if (!startsWith(now.voids, was.voids)) found.push("lock voids changed: a void of an earlier version is removed or changed");
  }
  if (first.confirm === true && !confirmedAt(root, sprint, chain.plan).words) found.push(`${NOT_CONFIRMED}: the plan commit ${chain.plan.slice(0, 7)} has no CONFIRMED.md that names its lock ${confirmedAt(root, sprint, chain.plan).id} (\`onus lock ${sprint} --confirmed\` comes before the plan commit)`);
  return { plan: chain.plan, first, found: [...new Set(found)] };
}

// --confirm: the person sees the list of the checks one time, before the plan commit; CONFIRMED.md names the lock id.
const confirmation = (text) => { const field = (n) => new RegExp(`^- ${n}: (.+)$`, "m").exec(text ?? "")?.[1].trim(); return field("lock") && field("words") ? { lock: field("lock"), words: field("words") } : null; };
function confirmedAt(root, sprint, plan) {
  const bytes = blobAt(root, plan, `${dirOf(sprint)}/LOCK.json`);
  const c = confirmation(blobAt(root, plan, `${dirOf(sprint)}/CONFIRMED.md`)?.toString("utf8"));
  return { id: bytes ? idOf(bytes) : null, words: bytes && c?.lock === idOf(bytes) ? c.words : null };
}
/** What a check says that it proves: its first comment lines, as one line, with no cwd/env/test line; null when none. */
export function checkSentence(text) {
  const out = [];
  for (const row of text.split("\n")) {
    const m = /^\s*(?:#(?!!)|\/\/|--|;)\s*(.*?)\s*$/.exec(row);
    if (m && /^(cwd|env|test):/i.test(m[1])) continue;
    if (m && m[1]) out.push(m[1]);
    else if (out.length || (row.trim() && !row.startsWith("#!"))) break;
  }
  return out.length ? out.join(" ") : null;
}
function confirmList(root, sprint) {
  const dir = dirOf(sprint);
  return ["The checks, for the person:", ...liveChecks(readLock(root, sprint)).map((c) => `- ${c.file}: ${checkSentence(readText(root, `${dir}/${c.file}`) ?? "") ?? "(no comment line says what it proves)"}`),
    `Show this list to the person and stop: do not make the plan commit now. When the person agrees, run \`onus lock ${sprint} --confirmed "<the person's words>"\`, then make the plan commit. When the person wants a change, correct the checks and run \`onus lock ${sprint} --redo\` with the flags of this lock, to lock again with --confirm.`].join("\n");
}
function confirmStep(root, sprint, words) {
  const dir = dirOf(sprint), said = words.trim();
  if (!said || /[\r\n]/.test(said)) throw new Stop("--confirmed needs the person's words: one line, not empty. No file is written.");
  const l = readLock(root, sprint);
  if (!l) throw new Stop(`${dir} is not locked: only a lock can be confirmed. Run \`onus lock ${sprint} --confirm\` first.`);
  if (l.confirm !== true) throw new Stop(`the lock of ${dir} wants no confirmation: it was made with no --confirm. No file is written.`);
  if (lockVersions(root, sprint)) throw new Stop(`the lock of ${dir} is in a commit: the plan commit is made. The person confirms the checks before the plan commit. No file is written.`);
  const id = idOf(readFileSync(lockPath(root, sprint)));
  writeFileSync(join(root, dir, "CONFIRMED.md"), `# Confirmed\n\nThe person saw the list of the checks of this lock before the work, and agreed.\n\n- lock: ${id}\n- date: ${new Date().toISOString().slice(0, 10)}\n- words: ${said}\n`);
  console.log(`confirmed: lock ${id}, in ${dir}/CONFIRMED.md. ${commitLine(root, sprint)}`);
  return 0;
}
/** For the Stop hook: the lock wants a confirmation, it is in no commit, and no CONFIRMED.md names it. */
function waitsForPerson(root, sprint) {
  if (readLock(root, sprint)?.confirm !== true || lockVersions(root, sprint)) return false;
  return confirmation(readText(root, `${dirOf(sprint)}/CONFIRMED.md`))?.lock !== idOf(readFileSync(lockPath(root, sprint)));
}

/** A path as a diff header gives it: git quotes some names C style, also with core.quotePath=false. */
export function unquote(name) {
  if (!name.startsWith('"')) return name.replace(/\t$/, "");
  const C = { a: 7, b: 8, t: 9, n: 10, v: 11, f: 12, r: 13 };
  const bytes = name.slice(1, name.lastIndexOf('"')).match(/\\[0-7]{3}|\\.|[^\\]+/gsu) ?? [];
  return Buffer.concat(bytes.map((b) => (b[0] !== "\\" ? Buffer.from(b) : Buffer.from([/[0-7]/.test(b[1]) ? parseInt(b.slice(1), 8) : C[b[1]] ?? b.charCodeAt(1)])))).toString("utf8");
}

/** Work before the plan commit: each file outside acceptance/ and .onus/ changed from the common commit with `base`, whose content there is not the base's. */
export function earlyWork(root, base, plan, named = []) {
  if (isAncestor(root, plan, base)) return [];
  const from = tryGit(root, "merge-base", base, plan);
  if (!from) return [`no common commit with ${base}`];
  const differs = new Set(gitPaths(root, "diff", "--name-only", base, `${plan}~1`));
  return gitPaths(root, "diff", "--name-only", from, `${plan}~1`).filter((f) => !notWork(f) && differs.has(f) && !named.includes(f)).map((f) => `work before the plan commit: ${f}`);
}
/** Stop when `base` names no commit here: say that it is not found and how to fetch it (a remote branch: fetch from its remote). */
export function needBase(root, base) {
  if (tryGit(root, "rev-parse", "--verify", "-q", `${base}^{commit}`)) return;
  const [remote, ...rest] = base.split("/"), fetch = rest.length && lines(tryGit(root, "remote")).includes(remote) ? `${remote} ${rest.join("/")}` : `origin ${base}:${base}`;
  throw new Stop(`the base ref ${base} is not found: fetch it first (\`git fetch ${fetch}\`), then run again`);
}
/** A test file change that came from the base: the base has the work tree's content (or neither has the file), and the plan commit does not. */
function fromBase(root, base, plan) {
  if (!base) return () => false;
  const blob = (ref, f) => tryGit(root, "rev-parse", "--verify", "-q", `${ref}:${f}`);
  return (f) => { const head = existsSync(join(root, f)) ? tryGit(root, "hash-object", "--", f) : null; return blob(base, f) === head && blob(plan, f) !== head; };
}

/** Everything that shows that the checks, the lock or the tests were changed. */
function tamper(root, sprint, current, { base, merged }) {
  const dir = dirOf(sprint), chain = chainFaults(root, sprint, current);
  if (!chain) return { found: ["the lock is not in a commit"] };
  const { plan, first } = chain, found = [...chain.found], named = namedPaths(first);
  for (const f of gitPaths(root, "show", "--name-only", "--format=", plan)) if (!notWork(f) && !named.includes(f)) found.push(`the plan commit holds work: ${f}`);
  if (base) found.push(...earlyWork(root, base, plan, named));
  found.push(...testFileFaults(root, current));
  for (const [f, hash] of Object.entries(current.files)) if (hashOf(root, `${dir}/${f}`) !== hash) found.push(`${hashOf(root, `${dir}/${f}`) ? "changed" : "deleted"}: ${f}`);
  for (const f of walk(root, dir)) if (!UNLOCKED.has(f) && !current.files[f]) found.push(`not locked: ${f} (add a check with --add)`);
  const came = fromBase(root, merged, plan);
  for (const f of gitPaths(root, "ls-tree", "-r", "--name-only", plan).filter(isTest)) if (!existsSync(join(root, f)) && !came(f)) found.push(`test file deleted: ${f}`);
  let file = ""; // lines added to test files since the plan commit; a moved or copied file adds none (-M -C)
  for (const l of lines(tryGit(root, "-c", "core.quotePath=false", "diff", "-M", "-C", "-U0", plan))) {
    if (l.startsWith("+++ ")) file = unquote(l.slice(4)).replace(/^b\//, "");
    else if (isTest(file) && /^\+(?!\+\+)/.test(l) && TEST_MARK.test(l) && !came(file)) found.push(`test mark added: ${file} (${TEST_MARK.exec(l)[0]})`);
  }
  return { plan, first, found };
}

/** fn(g) with the work tree (tracked and untracked, not ignored, none of `skip`) in a temporary index; g runs git with that index. Null when git add fails. */
function withWorkIndex(root, skip, fn) {
  const dir = mkdtempSync(join(tmpdir(), "onus-state-")), env = { ...process.env, GIT_INDEX_FILE: join(dir, "index") };
  const g = (...args) => spawnSync("git", args, { cwd: root, encoding: "utf8", env, maxBuffer: 1 << 28 });
  const not = skip.map((f) => relative(root, resolve(root, f)).split(sep).join("/")).filter((f) => f && !f.startsWith("../") && !isAbsolute(f)).map((f) => `:(exclude,literal)${f}`);
  try { return g("add", "-A", "--", ".", ...not).status === 0 ? fn(g) : null; } finally { rmSync(dir, { recursive: true, force: true }); }
}
/** The state of the work: the git tree id of the work tree, through a temporary index. */
const workState = (root, skip = []) => withWorkIndex(root, skip, (g) => g("write-tree").stdout.trim() || null);
/** The size of the work from the plan commit to the work tree, without acceptance/ and .onus/: { files, added, deleted }, or null. */
export function workSize(root, plan, skip = []) {
  if (!plan) return null;
  return withWorkIndex(root, skip, (g) => {
    const r = g("diff", "--cached", "--numstat", "--no-renames", "-z", plan);
    if (r.status !== 0) return null;
    const rows = r.stdout.split("\0").filter(Boolean).map((x) => x.split("\t")).filter(([, , f]) => f && !notWork(f));
    return { files: rows.length, added: rows.reduce((n, [a]) => n + (Number(a) || 0), 0), deleted: rows.reduce((n, [, d]) => n + (Number(d) || 0), 0) };
  });
}
/** The run log (git folder): the state and failing set of the last line give its result again; NO_PROGRESS runs with one failing set: blocked. `runs`: the lines of the sprint. `write`: false adds no line. */
function runLog(root, sprint, { state, result, note, failing, found, write = true }) {
  const path = resolve(root, git(root, "rev-parse", "--git-path", "onus-log.jsonl"));
  const before = existsSync(path) ? lines(readFileSync(path, "utf8")).map((l) => JSON.parse(l)).filter((l) => l.sprint === sprint) : [];
  const key = JSON.stringify([failing, found]), last = before.at(-1);
  // a repeat; BLOCKED.md is not in the state, so a result blocked by it holds also on a repeat
  if (state && last?.state === state && JSON.stringify([last.failing, last.found]) === key) return result === "blocked" ? { result, note, runs: before } : { result: last.result, note: last.note ?? "", runs: before };
  const same = before.slice(-(NO_PROGRESS - 1));
  if (result !== "pass" && result !== "blocked" && same.length === NO_PROGRESS - 1 && same.every((l) => l.stuck === key)) [result, note] = ["blocked", "no progress"];
  const line = { when: new Date().toISOString(), sprint, state, result, failing, found, stuck: result === "pass" ? null : key, note };
  if (write) appendFileSync(path, `${JSON.stringify(line)}\n`);
  return { result, note, runs: [...before, line] };
}
/** The first cap of the lock that `used` reaches ({ name, used, cap }), or null. A use of null (not known) reaches no cap. */
function capReached(lock, used) {
  const caps = capsOf(lock), name = Object.keys(CAPS).find((k) => caps[k] != null && used[k] != null && used[k] >= caps[k]);
  return name ? { name, used: used[name], cap: caps[name] } : null;
}
/** At a cap: BLOCKED.md, when there is none, says which cap, what does not pass, and what was used. */
function writeCapped(root, sprint, r, cap, used) {
  const path = join(root, dirOf(sprint), "BLOCKED.md");
  if (existsSync(path)) return;
  const missing = r.failing.length ? r.failing.join(", ") : `tamper: ${r.found.join("; ")}`;
  writeFileSync(path, `# Blocked\n\nOnus wrote this file: the cap ${cap.name} of the lock is reached, and the work does not pass.\n\ncriterion: the cap ${cap.name}\nmissing: ${missing}\ntried: ${used.runs} runs, ${used.minutes ?? 0} minutes${used.tokens != null ? `, ${used.tokens} tokens` : ""}\n`);
}
/** BLOCKED.md stops a run only when it says which criterion, what is missing, and what was tried. */
const blockedNote = (root, sprint) => { const t = readText(root, `${dirOf(sprint)}/BLOCKED.md`); return !!t && ["criterion", "missing", "tried"].every((f) => new RegExp(`^${f}:[ \\t]*\\S`, "im").test(t)); };

const fence = (text) => ["  ```", ...(text.trim() || "(no output)").split("\n").map((l) => `  ${l}`), "  ```"];
function reportLines(r) {
  const t = r.tests;
  return [
    ...r.found.map((f) => `- tamper: ${f}`),
    ...r.rows.filter((x) => !x.pass).flatMap((x) => [`- FAIL \`${x.file}\` (${x.exit}):`, ...fence(x.output)]),
    ...(t ? (t.pass ? [`- pass project tests \`${t.command}\``] : [`- FAIL project tests \`${t.command}\` (${t.exit}):`, ...fence(t.output)]) : []),
    ...r.rows.filter((x) => x.pass).map((x) => `- pass \`${x.file}\`: ${x.output.split("\n").at(-1)}`),
    ...r.info.map((l) => `- ${l}`),
  ];
}
const summary = (r) => `${r.rows.filter((x) => x.pass).length} of ${r.rows.length} checks pass · head ${r.head} · plan ${r.plan?.slice(0, 7) ?? "none"} · lock ${r.id ?? "none"}`;

/** Work commits after the plan commit (first parent, none from `merged`) with an author date before the plan commit's: written before it (a cherry-pick). */
export function lateCommits(root, plan, merged = null) {
  const when = Number(tryGit(root, "log", "-1", "--format=%at", plan)), range = ["log", "--first-parent", "--reverse", "--format=%H %at", `${plan}..HEAD`];
  const rows = lines((merged && tryGit(root, ...range, `^${merged}`, "--")) ?? tryGit(root, ...range, "--"));
  return rows.map((row) => row.split(" ")).filter(([, at]) => Number(at) < when).map(([commit]) => commit);
}

/** The info line of verify on the risk list: none when there is no list or no item fires. The result does not change (observe). */
function riskInfo(root, sprint, base) {
  try { const k = risks(root, sprint, { base }); return k?.fired.length ? [`risks: ${k.fired.length} fired, ${k.open.length} without an answer (\`onus risks ${sprint}\`)`] : []; } catch (e) { return e instanceof Stop ? [`risks: ${e.message}`] : []; }
}

/** Verify a sprint: the tamper rules, then each live check and the project's tests. `log`: keep the run log and apply the caps (not in ci);
 * `write`: false gives the same result and `used` with no line in the run log and no BLOCKED.md (onus report); `outside`: a file that is not work (as BLOCKED.md is not); `tokens`: used so far (Stop hook). */
export function verify(root, sprint, { base = null, merged = base, timeoutMs = TIMEOUT, skip = [], log = true, write = true, outside = null, tokens = null } = {}) {
  if (base) needBase(root, base);
  const current = readLock(root, sprint), state = log && current ? workState(root, [`${dirOf(sprint)}/BLOCKED.md`, ...(outside ? [outside] : [])]) : null;
  const r = { found: [], rows: [], tests: null, info: [], state, head: tryGit(root, "rev-parse", "--short", "HEAD") ?? "none" };
  if (!current) r.found.push(`${dirOf(sprint)} is not locked`);
  else {
    const t = tamper(root, sprint, current, { base, merged });
    Object.assign(r, { plan: t.plan, id: idOf(readFileSync(lockPath(root, sprint))) });
    r.found.push(...t.found);
    if (!r.found.length) {
      if (current.tests) r.tests = runTests(root, current.tests, timeoutMs);
      for (const c of liveChecks(current).filter((x) => !skip.includes(x.file))) r.rows.push({ ...c, ...runCheck(root, `${dirOf(sprint)}/${c.file}`, timeoutMs) });
    }
    const held = [...heldTests(current)], at = current.testsAtLock, words = t.first?.confirm === true ? confirmedAt(root, sprint, t.plan).words : null;
    r.info = [
      ...(r.tests && !r.tests.pass && at && at.exit !== 0 ? [`The tests failed at the lock too (${at.exit}); the output is ${at.output === r.tests.output ? "the same" : "not the same"}.`] : []),
      ...voidsOf(current).map((v) => `voided ${v.file}: ${v.replace ? `replaced by ${v.replace}` : "no check replaces it"}; reason: ${v.reason}`),
      ...(held.length ? [`Test files that the lock holds: ${held.map(([p, { by }]) => `\`${p}\` (${by})`).join(", ")}.`] : []),
      ...(words ? [`The person confirmed the checks before the work: "${words}" (\`${dirOf(sprint)}/CONFIRMED.md\` in the plan commit).`] : []),
      ...(t.plan ? lateCommits(root, t.plan, merged).map((c) => `late (hint): ${c.slice(0, 7)} was written before the plan commit`) : []),
      ...riskInfo(root, sprint, base),
    ];
  }
  r.failing = [...r.rows.filter((x) => !x.pass).map((x) => x.file), ...(r.tests && !r.tests.pass ? ["project tests"] : [])];
  let result = r.found.length ? "tamper" : r.failing.length ? "fail" : "pass", note = "";
  if (result === "fail" && blockedNote(root, sprint)) [result, note] = ["blocked", "see BLOCKED.md"];
  if (log && current) {
    let runs;
    ({ result, note, runs } = runLog(root, sprint, { state, result, note, failing: r.failing, found: r.found, write }));
    const at = r.plan ? Number(tryGit(root, "log", "-1", "--format=%at", r.plan)) : NaN, minutes = (ms) => (Number.isFinite(at) ? Math.max(0, Math.floor((ms / 1000 - at) / 60)) : null);
    const used = { runs: runs.length, minutes: minutes(Date.now()), tokens };
    // used at the run of this state (the last line of the log): what a report says, the same until the work changes
    Object.assign(r, { runs, used: { runs: runs.length, minutes: minutes(Date.parse(runs.at(-1).when)) } });
    r.capped = result === "pass" ? null : capReached(current, used);
    if (r.capped) {
      [result, note] = ["capped", ""];
      r.info.push(`capped: ${r.capped.name} ${r.capped.used} of ${r.capped.cap}`);
      if (write) writeCapped(root, sprint, r, r.capped, used);
    }
  }
  Object.assign(r, { result, note, exit: EXIT[result], summary: summary(r) });
  r.lines = reportLines(r);
  r.report = `${[`## onus verify ${sprint}: ${result}${note ? ` (${note})` : ""}`, "", r.summary, "", ...r.lines].join("\n")}\n`;
  if (log && write && state && result === "pass") saveLast(root, sprint, { key: lastKey(root, sprint, state), result, note, plan: r.plan, used: r.used, rows: r.rows.map((x) => ({ file: x.file, pass: x.pass, output: x.output })), report: r.report });
  return r;
}

// The last passing verify of each sprint (git folder): onus report takes it, and runs no check again, while the work, HEAD, the lock and BLOCKED.md are the same.
const lastPath = (root) => resolve(root, git(root, "rev-parse", "--git-path", "onus-last.json"));
const readLast = (root) => { try { return JSON.parse(readFileSync(lastPath(root), "utf8")); } catch { return {}; } };
function saveLast(root, sprint, entry) { const all = readLast(root); all[sprint] = entry; writeFileSync(lastPath(root), `${JSON.stringify(all)}\n`); }
const lastKey = (root, sprint, state) => JSON.stringify([state, tryGit(root, "rev-parse", "HEAD"), hashOf(root, `${dirOf(sprint)}/LOCK.json`), hashOf(root, `${dirOf(sprint)}/BLOCKED.md`)]);

// onus report: a report that a person reads in 30 seconds. The script writes the facts and the copied lines; the agent fills each <...>.
// A section: [name, kind, slot, the field of BLOCKED.md that fills it]. "copy": the test and none lines of COVERAGE.md.
// "proves": the last output line of each live check that passes, "FAIL <file>" for each that does not.
const PROVES = ["What the checks prove", "proves"];
const DONE = [["What changed", "text", "<one sentence>"], PROVES, ["What no check proves", "copy"], ["Choices", "list", "<choice>: <reason>"], ["Next", "text", "<one sentence; none when pass>"]];
const STUCK = [["Stuck at", "text", "<the check or requirement, one sentence>", "criterion"], ["Missing", "text", "<what is missing, one sentence>", "missing"], ["Tried", "list", "<one try, one line>", "tried"], ["Needs you", "text", "<one question or decision>"], PROVES];
/** Praise words: they say nothing that a person can see. */
const FILLER = /\b(?:successfully|seamlessly|robust(?:ly)?|comprehensive(?:ly)?|elegant(?:ly)?)\b|成功地|完美|圆满/i;
const NOTHING = /^(?:none|n\/a|-|无)\.?$/i;
/** "What changed" that names the code: a call name(), a source file path (not .md), middleware. */
const CODE = /\b[A-Za-z_$][\w$.]*\(\)|(?:^|[\s`(])[\w.-]+\/[\w./-]*\.(?:[cm]?[jt]sx?|py|go|rs|rb|java|kt|swift|c|cc|cpp|h|cs|php)\b|\bmiddleware\b/i;
/** A Choices item about the process, not the work. */
const PROCESS = /\bpush\b|\bpull request\b|\bPRs?\b|\bremote\b|--confirm\b/i;
export const REPORT_MAX = { items: 3, lines: 15, chars: 120, cjk: 80 };
const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u, SLOT = /<[^<>\n]+>/;

/** The draft of `onus report`: verify's result now (no run log line, no BLOCKED.md), or the last passing verify of the same work.
 * { result, head, sections: [{ name, kind, script, lines }], text, verify: the report of verify }. `outside`: the report file, not work. */
export function report(root, sprint, { timeoutMs = TIMEOUT, outside = null } = {}) {
  const dir = dirOf(sprint), l = readLock(root, sprint);
  if (!l) throw new Stop(`${dir} is not locked`);
  const skip = [`${dir}/BLOCKED.md`, ...(outside ? [outside] : [])], last = readLast(root)[sprint];
  const r = last?.result === "pass" && last.key === lastKey(root, sprint, workState(root, skip)) ? last : verify(root, sprint, { timeoutMs, write: false, outside });
  const stuck = r.result === "blocked" || r.result === "capped", size = workSize(root, r.plan, skip), n = (k, one) => `${k} ${one}${k === 1 ? "" : "s"}`;
  const facts = [`${r.rows.filter((x) => x.pass).length}/${liveChecks(l).length} checks`, n(r.used.runs, "run"), `${r.used.minutes ?? 0} min`, ...(size ? [`${n(size.files, "file")} +${size.added} -${size.deleted}`] : [])];
  const head = [`## ${sprint}: ${r.result}`, facts.join(" · "), ...voidsOf(l).map((v) => `voided ${v.file}: ${v.reason}`)];
  const proves = r.rows.length ? r.rows.map((x) => (x.pass ? `- ${x.output.trim().split("\n").at(-1)}` : `- FAIL ${x.file}`)) : ["- no check ran"];
  const blocked = readText(root, `${dir}/BLOCKED.md`) ?? "", field = (f) => f && new RegExp(`^${f}:[ \\t]*(\\S.*?)\\s*$`, "im").exec(blocked)?.[1];
  const copied = lines(readText(root, `${dir}/COVERAGE.md`)).map((x) => x.trimEnd()).filter((x) => /^- .*\|\s*(test|none)\b/.test(x));
  const sections = (stuck ? STUCK : DONE).map(([name, kind, slot, from]) => {
    if (kind === "copy") return { name, kind: "list", script: true, lines: copied.length ? copied : ["- none"] };
    if (kind === "proves") return { name, kind: "list", script: true, lines: proves };
    const got = field(from), text = got ?? slot;
    return { name, kind, script: !!got, lines: [kind === "text" ? `${name}: ${text}` : `- ${text}`] };
  });
  const text = `${[...head, "", ...sections.flatMap((x) => (x.kind === "text" ? x.lines : [`${x.name}:`, ...x.lines]))].join("\n")}\n`;
  return { result: r.result, head, sections, text, verify: r.report };
}

/** The faults of a filled report against the draft of now, one line each; none: the report is filled. */
export function reportFaults(text, draft) {
  const faults = [], head = [], found = [], voided = draft.head.map((x) => /^voided (\S+):/.exec(x)?.[1]).filter(Boolean);
  let cur = null;
  for (const row of text.split("\n").map((x) => x.trimEnd()).filter((x) => x.trim())) {
    const m = /^([A-Z][A-Za-z ]*?):(?:[ \t]+(.*))?$/.exec(row);
    if (m) found.push((cur = { name: m[1], row, value: m[2] ?? "", rest: [] }));
    else (cur ? cur.rest : head).push(row);
  }
  /** Script lines: the same number of lines are compared one by one, else each line missing or added. */
  const same = (where, got, want) => {
    if (got.length === want.length) got.forEach((g, i) => g !== want[i] && faults.push(`${where}: a script line differs: "${g}"; onus report prints "${want[i]}"`));
    else faults.push(...want.filter((w) => !got.includes(w)).map((w) => `${where}: a script line is missing: "${w}"`), ...got.filter((g) => !want.includes(g)).map((g) => `${where}: a line that onus report does not print: "${g}"`));
  };
  const slot = (name, v) => {
    const n = [...v].length, cap = CJK.test(v) ? REPORT_MAX.cjk : REPORT_MAX.chars;
    const left = SLOT.exec(v.replace(/`[^`]*`/g, "")); // a <...> in a code span is code, not a slot
    const praise = FILLER.exec(v);
    if (left) faults.push(`${name}: a slot is left: ${left[0]}`);
    else if (!v.trim()) faults.push(`${name}: empty`);
    else if (name === "What changed" && NOTHING.test(v.trim())) faults.push(`${name}: says nothing; write the change that a person can see`);
    else if (name === "What changed" && CODE.test(v)) faults.push(`${name}: names the code ("${CODE.exec(v)[0].trim()}"); write what a user sees (a command, a route, an output)`);
    else if (name === "Choices" && (PROCESS.test(v) || voided.some((f) => v.includes(f)))) faults.push(`${name}: "${v}" is about the process or a voided check (the facts say it); write a choice in the work and its reason`);
    else if (name === "Next" && /^none when pass\.?$/i.test(v.trim())) faults.push(`${name}: the words of the slot; write none, or the next step`);
    if (praise) faults.push(`${name}: a praise word: "${praise[0]}"; write what a person can see`);
    if (n > cap) faults.push(`${name}: ${n} characters, more than ${cap}${cap === REPORT_MAX.cjk ? " (CJK)" : ""}`);
  };
  same("the heading and facts", head, draft.head);
  const names = draft.sections.map((x) => x.name), seen = new Set();
  let last = -1, agent = head.filter((x) => !draft.head.includes(x)).length;
  for (const f of found) {
    const i = names.indexOf(f.name), s = i < 0 || seen.has(f.name) ? null : draft.sections[i];
    if (!s) { faults.push(`section added: ${f.name}`); agent += 1 + f.rest.length; continue; }
    seen.add(f.name);
    if (i < last) faults.push(`section out of order: ${f.name}`); else last = i;
    if (s.script) {
      const got = s.kind === "text" ? [f.row, ...f.rest] : [...(f.value ? [f.row] : []), ...f.rest];
      same(f.name, got, s.lines);
      agent += got.filter((x) => !s.lines.includes(x)).length;
    } else if (s.kind === "text") {
      agent += 1 + f.rest.length;
      slot(f.name, f.value);
      if (f.rest.length) faults.push(`${f.name}: more than one line`);
    } else {
      const items = f.rest.filter((x) => x.startsWith("- "));
      agent += f.rest.length + (f.value ? 1 : 0);
      if (f.value || items.length < f.rest.length) faults.push(`${f.name}: an item is more than one line (each item is one line "- <item>")`);
      if (items.length > REPORT_MAX.items) faults.push(`${f.name}: ${items.length} items, more than ${REPORT_MAX.items}`);
      if (!items.length) faults.push(`${f.name}: no item`);
      for (const x of items) slot(f.name, x.slice(2));
    }
  }
  for (const n of names) if (!seen.has(n)) faults.push(`section missing: ${n}`);
  if (agent > REPORT_MAX.lines) faults.push(`${agent} lines written by the agent, more than ${REPORT_MAX.lines}`);
  return faults;
}

/** The sections of a brief (`/brief`), in order. Each "- " line of a slot section ends with its source: (A<n>) or [inferred]. */
export const BRIEF_SECTIONS = ["Request", "Goal", "Done when", "Must not change", "Problem shapes", "Terms", "Neighbour fields", "Blind spots", "Expert method", "Raw material", "Evidence", "Choices", "Interview", "Confirmed"];
const BRIEF_SLOTS = BRIEF_SECTIONS.slice(1, 12), BRIEF_HEARD = ["Goal", "Done when", "Evidence"], BRIEF_NEXT = ["/onus", "/split", "/auto"];
/** Breadth and depth: each group needs at least one line from an answer of the person. There is no cap on questions or rounds. */
const BRIEF_GROUPS = { breadth: ["Problem shapes", "Terms", "Neighbour fields", "Blind spots"], depth: ["Expert method", "Raw material"] };
/** Words that say nothing a script or a person can check. */
const VAGUE = /\b(works?( fine| well)?|as expected|normally|looks good|is correct)\b|正常|能用|没问题|符合预期|好用/gi;
const SOURCE = /(\((A\d+(?:,\s*A\d+)*)\)|\[inferred\])\s*$/;
const BRIEF_HINTS = {
  Request: "the person's words, word for word", Goal: "what the person wants, and why", "Done when": "what the person sees when it is done",
  "Must not change": "what must stay as it is", "Problem shapes": "breadth: the problems that the request could be, and which one it is",
  Terms: "<term>: <meaning> → <what it adds: a check, a method or an edge case>; only the terms the person confirmed", "Neighbour fields": "breadth: <field>: what carries over; where it breaks",
  "Blind spots": "breadth: what the person did not mention but should care about",
  "Expert method": "depth: what a top expert would do here: where to start, the methods and tools", "Raw material": "depth: the rawest material to start from (logs, data, code, users)",
  Evidence: "what, other than the agent and the person, shows that it is right: a command in `backticks`, a file, a URL, or \"person: <who> <does what>\"",
  Choices: "the choices that only the person can make, with the answer", Interview: "Q1: <one question>?\nA1: <the answer>\nMark one question Q<n> [counter]: (what if we do not do it / where is it most likely wrong)",
  Confirmed: "- words: <the person's words that confirm the summary>\n- next: /onus, /split or /auto",
};
/** The skeleton of a brief: each section with a hint in a comment. */
export const briefSkeleton = (name) => [`# Brief: ${name}`, "", "<!-- Fill each section. In Goal to Choices, each \"- \" line ends with its source: (A1), (A1, A3) or [inferred]. Then run `onus brief --check <file>`. -->", "",
  ...BRIEF_SECTIONS.flatMap((s) => [`## ${s}`, `<!-- ${BRIEF_HINTS[s]} -->`, ""])].join("\n");

/** The faults of a brief: one line each; none when it is complete. */
export function briefFaults(text) {
  const faults = [], body = {};
  let cur = null;
  for (const row of text.replace(/<!--[\s\S]*?-->/g, "").split("\n")) {
    const h = /^## (.+?)\s*$/.exec(row);
    if (h) body[(cur = h[1])] = [];
    else if (cur && row.trim()) body[cur].push(row.trim());
  }
  for (const s of BRIEF_SECTIONS) if (!body[s]) faults.push(`section missing: ${s}`); else if (!body[s].length) faults.push(`${s}: empty`);
  const qs = new Map(), as = new Map();
  for (const row of body.Interview ?? []) {
    const m = /^([QA])(\d+)(\s*\[counter\])?:\s*(.*)$/.exec(row);
    if (m) (m[1] === "Q" ? qs : as).set(Number(m[2]), { text: m[4], counter: !!m[3] });
  }
  const heardIn = new Set();
  for (const s of BRIEF_SLOTS) {
    const items = (body[s] ?? []).filter((x) => x.startsWith("- "));
    if (body[s]?.length && !items.length) faults.push(`${s}: no "- " line`);
    let heard = false;
    for (const x of items) {
      const src = SOURCE.exec(x);
      if (!src) { faults.push(`${s}: no source (A<n>) or [inferred]: ${x}`); continue; }
      const cited = src[2] ? src[2].split(/,\s*/).map((a) => Number(a.slice(1))) : [];
      for (const n of cited.filter((n) => !qs.has(n))) faults.push(`${s}: A${n} is not in the Interview: ${x}`);
      if (cited.length) { heard = true; heardIn.add(s); }
      if (s === "Terms" && !/(→|->)\s*\S/.test(x.replace(SOURCE, ""))) faults.push(`Terms: no "→ <what it adds>" (a check, a method or an edge case); cut a term that adds nothing: ${x}`);
      if (s === "Evidence") {
        const vague = [...new Set([...x.matchAll(VAGUE)].map((m) => m[0]))];
        if (vague.length) faults.push(`Evidence: a vague word (${vague.map((w) => `"${w}"`).join(", ")}); say what a script or a person sees: ${x}`);
        else if (!/`[^`]+`|https?:\/\/|^- person:/i.test(x)) faults.push(`Evidence: not concrete; name a command or file in \`backticks\`, a URL, or "person: <who>": ${x}`);
      }
    }
    if (items.length && BRIEF_HEARD.includes(s) && !heard) faults.push(`${s}: each line is [inferred]; ask the person`);
  }
  for (const [group, names] of Object.entries(BRIEF_GROUPS)) {
    if (names.every((n) => body[n]?.some((x) => x.startsWith("- "))) && !names.some((n) => heardIn.has(n))) faults.push(`${group}: each line of ${names.join(", ")} is [inferred]; ask the person about the ${group}`);
  }
  if (body.Interview?.length) {
    const nums = [...qs.keys()].sort((a, b) => a - b);
    if (nums.some((n, i) => n !== i + 1)) faults.push(`Interview: the questions are not numbered Q1, Q2, ...`);
    for (const [n, q] of qs) {
      if ((q.text.match(/[?？]/g) ?? []).length !== 1) faults.push(`Interview: Q${n} is not one question (one "?"): ${q.text}`);
      if (!as.get(n)?.text.trim()) faults.push(`Interview: Q${n} has no answer A${n}`);
    }
    if (![...qs.values()].some((q) => q.counter)) faults.push("Interview: no counter question (Q<n> [counter]: what if we do not do it, or where is it most likely wrong?)");
  }
  if (body.Confirmed?.length) {
    const field = (k) => body.Confirmed.map((x) => new RegExp(`^- ${k}:\\s*(.*)$`).exec(x)?.[1]).find((v) => v !== undefined);
    if (!field("words")?.trim()) faults.push("Confirmed: no words: the person's words that confirm the summary");
    const next = field("next")?.trim();
    if (!BRIEF_NEXT.includes(next)) faults.push(`Confirmed: next is ${next ? `"${next}"` : "missing"}; write one of ${BRIEF_NEXT.join(", ")}`);
  }
  return faults;
}

/** The next round of a complete brief: the confirmed words go to "- round <n>: <words>", "- words:" is empty, the Interview gets "--- round <n+1> ---". */
export function briefNextRound(text) {
  const rounds = [...text.matchAll(/^--- round (\d+) ---$/gm)].map((m) => Number(m[1])), n = rounds.length ? Math.max(...rounds) : 1;
  const words = /^- words:[ \t]*(.*)$/m.exec(text)[1].trim();
  return text.replace(/^- words:.*$/m, `- round ${n}: ${words}\n- words:`).replace(/^## Confirmed$/m, `--- round ${n + 1} ---\n\n## Confirmed`);
}

/** The task prompt of a complete brief: the request, then each section with its lines, with no source marks and no Interview. */
export function briefPrompt(text) {
  const body = {};
  let cur = null;
  for (const row of text.replace(/<!--[\s\S]*?-->/g, "").split("\n")) {
    const h = /^## (.+?)\s*$/.exec(row);
    if (h) body[(cur = h[1])] = [];
    else if (cur && row.trim()) body[cur].push(row.trim());
  }
  const clean = (x) => x.replace(/\s*\((A\d+(?:,\s*A\d+)*)\)\s*$/, "").replace(/\s*\[inferred\]\s*$/, " (assumed)");
  const out = [...body.Request, ""];
  for (const s of BRIEF_SLOTS) out.push(`${s}${s === "Evidence" ? " (each line is a check)" : ""}:`, ...body[s].filter((x) => x.startsWith("- ")).map(clean), "");
  out.push("Lines marked (assumed) are not confirmed by the person: test them first.");
  return `${out.join("\n")}\n`;
}

/** The locked checks that acceptance/RETIRED.md retires: a line `- acceptance/<sprint>/<file>:`, or `- acceptance/<sprint>/:` for each. */
export function retiredChecks(root, sprint) {
  const text = readText(root, RETIRED), l = readLock(root, sprint);
  if (!text || !l) return [];
  const locked = [...l.checks, ...(l.added ?? [])].map((c) => c.file), prefix = `- ${dirOf(sprint)}/`;
  const rests = text.split("\n").filter((row) => row.startsWith(prefix)).map((row) => row.slice(prefix.length));
  if (rests.some((rest) => rest.startsWith(":"))) return locked;
  return rests.filter((rest) => /^[^\s/:]+:/.test(rest)).map((rest) => rest.slice(0, rest.indexOf(":"))).filter((f) => locked.includes(f));
}

/** A path glob as a regular expression: `**` any folders, `*` no slash, `?` one character. */
const globRe = (g) => new RegExp(`^${g.split(/(\*\*\/|\*\*|\*|\?)/).map((p) => ({ "**/": "(?:.*/)?", "**": ".*", "*": "[^/]*", "?": "[^/]" })[p] ?? p.replace(/[.+^${}()|[\]\\]/g, "\\$&")).join("")}$`);
/** The items of a risk list: { id, trigger, question, from }; a line in another shape is not an item. */
export const riskItems = (text) => lines(text ?? "").map((l) => /^- (\S+) \| (.+?) \| (.+?) \| from: (.+?)\s*$/.exec(l)).filter(Boolean).map(([, id, trigger, question, from]) => ({ id, trigger, question, from }));
/** Whether an item fires: its path glob matches a changed file, or its /regex/ an added line. */
function fires(it, files, added) {
  const rx = /^\/(.+)\/([a-z]*)$/.exec(it.trigger);
  if (!rx) return files.some((f) => globRe(it.trigger).test(f));
  let re;
  try { re = new RegExp(rx[1], rx[2]); } catch { throw new Stop(`${RISKS}: ${it.id}: the trigger ${it.trigger} is not a regular expression`); }
  return added.some((l) => re.test(l));
}
const OUTSIDE = [".", ":(exclude)acceptance", ":(exclude).onus"];
/** The changed files and the added lines from `from` to `to` (the work tree when null), outside acceptance/ and .onus/. */
const changes = (root, from, to = null) => ({
  files: gitPaths(root, "diff", "--name-only", "--no-renames", from, ...(to ? [to] : []), "--", ...OUTSIDE),
  added: lines(git(root, "diff", "-U0", "--no-renames", from, ...(to ? [to] : []), "--", ...OUTSIDE)).filter((l) => l.startsWith("+") && !l.startsWith("+++")).map((l) => l.slice(1)),
});
/** The review of the risk list: the items that fire in none of the last `last` first-parent commits (stale), and the items whose from: names fewer than two refs (weak). */
export function staleRisks(root, { last = 50 } = {}) {
  const text = readText(root, RISKS);
  if (text === null) return null;
  const items = riskItems(text), hits = new Map(items.map((it) => [it.id, 0]));
  const commits = lines(tryGit(root, "log", "--first-parent", "-n", String(last), "--format=%H %P", "HEAD") ?? "").map((l) => l.split(" ")).filter((c) => c[1]);
  for (const [c, parent] of commits) { const ch = changes(root, parent, c); for (const it of items) if (fires(it, ch.files, ch.added)) hits.set(it.id, hits.get(it.id) + 1); }
  const refs = (from) => from.split(/[,;\s]+/).filter((x) => /\S/.test(x) && x !== "and").length;
  return { commits: commits.length, stale: items.filter((it) => hits.get(it.id) === 0), weak: items.filter((it) => refs(it.from) < 2) };
}

/** The items of the risk list (of `base` when given) that the work of the sprint fires, each with its answer state. Null: no list. */
export function risks(root, sprint, { base = null } = {}) {
  const chain = lockVersions(root, sprint);
  if (!chain) throw new Stop(`${dirOf(sprint)} has no plan commit: lock it and commit the plan first`);
  const text = base ? blobAt(root, base, RISKS)?.toString("utf8") ?? null : readText(root, RISKS);
  if (text === null) return null;
  const { files, added } = changes(root, chain.plan);
  const live = liveChecks(readLock(root, sprint)).map((c) => c.file), answers = new Map();
  for (const l of lines(readText(root, `${dirOf(sprint)}/RISK-ANSWERS.md`))) { const m = /^- (\S+?):\s*(.*)$/.exec(l.trim()); if (m) answers.set(m[1], m[2].trim()); }
  const fired = riskItems(text).filter((it) => fires(it, files, added)).map((it) => {
    const a = answers.get(it.id), check = /^check\s+(\S+)$/.exec(a ?? "")?.[1], none = /^none:\s*\S/.test(a ?? "");
    const fault = a === undefined ? "no answer" : check ? (live.includes(check) ? null : `${check} is not a live check of the lock`) : none ? null : `the answer is not "check <file>" or "none: <why>"`;
    return { ...it, answer: a ?? null, fault };
  });
  return { fired, open: fired.filter((it) => it.fault) };
}

/** The setup of a clean copy (`onus ci --setup`), run there with ONUS_ROOT; the fault names the copy, or null. */
export function setupFault(dir, root, command, timeoutMs = TIMEOUT) {
  if (!command) return null;
  const r = run("sh", ["-c", command], dir, timeoutMs, { ONUS_ROOT: root });
  if (r.exit === 0) return null;
  const output = r.output.trim().split("\n").slice(-5).join(" | ");
  return `the setup failed in the copy ${dir} (exit ${r.exit})${output ? `: ${output}` : ""}`;
}

// A test file of the plan commit that the work changed must fail before the work. In clean copies: the head with the old
// files passes: nothing to say. Else each file whose old version fails at the head must fail at the plan commit with its new version.
export function changedTests(root, { plan, tests, setup = null, timeoutMs = TIMEOUT }) {
  const out = { tamper: [], setup: null };
  const files = gitPaths(root, "diff", "--no-renames", "--name-only", "--diff-filter=M", plan, "HEAD").filter(isTest);
  if (!files.length) return out;
  const tmp = realpathSync(mkdtempSync(join(tmpdir(), "onus-tests-"))), made = [];
  const copy = (name, rev) => { const d = join(tmp, name); git(root, "worktree", "add", "--detach", "--force", d, rev); made.push(d); out.setup = setupFault(d, root, setup, timeoutMs); return d; };
  const put = (d, f, rev) => writeFileSync(join(d, f), blobAt(root, rev, f));
  const passes = (d) => run("sh", ["-c", tests], d, timeoutMs).exit === 0;
  try {
    const head = copy("head", "HEAD");
    if (out.setup || (files.forEach((f) => put(head, f, plan)), passes(head))) return out;
    files.forEach((f) => put(head, f, "HEAD"));
    let before = null;
    for (const f of files) {
      put(head, f, plan);
      const old = passes(head);
      if (put(head, f, "HEAD") || old) continue;
      if (!before && (before = copy("plan", plan)) && out.setup) return out;
      put(before, f, "HEAD");
      if (passes(before)) out.tamper.push(`the test passes before and after the work: ${f}`);
      put(before, f, plan);
    }
    return out;
  } finally {
    for (const d of made) tryGit(root, "worktree", "remove", "--force", d);
    rmSync(tmp, { recursive: true, force: true });
  }
}

/** One sprint of the gate, in the clean copy `head`: verify, then each check of the first lock (and each replacement) fails at the plan commit. */
function gateSprint(root, head, dir, sprint, { base, merged, setup, timeoutMs }) {
  const skip = retiredChecks(head, sprint), r = verify(head, sprint, { base, merged, timeoutMs, skip, log: false });
  const extra = skip.length ? [`- retired, not run (${RETIRED}): ${skip.map((f) => `${dirOf(sprint)}/${f}`).join(", ")}`] : [];
  let result = r.result;
  if (result !== "tamper" && r.plan) {
    git(head, "worktree", "add", "--detach", "--force", dir, r.plan);
    const fault = setupFault(dir, root, setup, timeoutMs), first = JSON.parse(blobAt(head, r.plan, `${dirOf(sprint)}/LOCK.json`));
    const now = readLock(head, sprint), voided = voidsOf(now).map((v) => v.file), out = (f) => skip.includes(f) || voided.includes(f);
    const runs = fault ? [] : first.checks.filter((c) => !out(c.file)).map((c) => ({ file: c.file, run: runCheck(dir, `${dirOf(sprint)}/${c.file}`, timeoutMs) }));
    const replaced = fault ? [] : voidsOf(now).filter((v) => v.replace && !out(v.replace));
    if (replaced.length) sprintAsWorkTree(head, dir, sprint, replaced.flatMap((v) => Object.keys(v.testFiles ?? {})));
    runs.push(...replaced.map((v) => ({ file: v.replace, replacement: true, run: runCheck(dir, `${dirOf(sprint)}/${v.replace}`, timeoutMs) })));
    const wrong = runs.filter((c) => !refusal(c.run) && c.run.pass).map((c) => `- tamper: ${c.replacement ? "a replacement " : ""}passes at the plan commit: ${c.file}`);
    const refused = runs.filter((c) => refusal(c.run)).map((c) => `- FAIL proves nothing at the plan commit: ${c.file} (${refusal(c.run)})`);
    extra.push(...wrong, ...refused, ...(fault ? [`- FAIL ${fault}`] : []));
    result = wrong.length ? "tamper" : fault || refused.length ? "fail" : result;
    if (result === "pass" && first.tests && (first.testsAtLock?.exit ?? 0) === 0) {
      const c = changedTests(head, { plan: r.plan, tests: first.tests, setup, timeoutMs });
      extra.push(...c.tamper.map((t) => `- tamper: ${t}`), ...(c.setup ? [`- FAIL ${c.setup}`] : []));
      result = c.tamper.length ? "tamper" : c.setup ? "fail" : result;
    }
  }
  return { sprint, result, summary: r.summary, lines: [...r.lines, ...extra] };
}

/** The gate of a pull request: each sprint that the diff from the common commit with `base` touches, in clean copies. */
export function ci(root, { base, setup = null, requireSprint = false, timeoutMs = TIMEOUT } = {}) {
  needBase(root, base);
  const from = tryGit(root, "merge-base", base, "HEAD"), blocks = [];
  if (!from) throw new Stop(`no common commit with ${base}`);
  const sprints = [...new Set(gitPaths(root, "diff", "--name-only", from, "HEAD").map((f) => /^acceptance\/([^/]+)\//.exec(f)?.[1]).filter(Boolean))].sort();
  const tmp = realpathSync(mkdtempSync(join(tmpdir(), "onus-ci-"))), head = join(tmp, "head");
  try {
    if (sprints.length) git(root, "worktree", "add", "--detach", "--force", head, "HEAD");
    const fault = sprints.length ? setupFault(head, root, setup, timeoutMs) : null;
    // The base goes to verify only for one sprint: with two or more, the work of one is before the plan commit of the next.
    for (const sprint of sprints) blocks.push(fault ? { sprint, result: "fail", summary: "", lines: [`- FAIL ${fault}`] } : gateSprint(root, head, join(tmp, `plan-${blocks.length}`), sprint, { base: sprints.length === 1 ? base : null, merged: base, setup, timeoutMs }));
  } finally {
    for (const d of readdirSync(tmp)) tryGit(root, "worktree", "remove", "--force", join(tmp, d));
    rmSync(tmp, { recursive: true, force: true });
    tryGit(root, "worktree", "prune");
  }
  const none = requireSprint && !sprints.length;
  const result = none ? "fail" : ["tamper", "fail", "blocked"].find((x) => blocks.some((b) => b.result === x)) ?? "pass";
  const head1 = `Base \`${base}\` · ${sprints.length ? `${sprints.length === 1 ? "sprint" : "sprints"}: ${sprints.join(", ")}` : "no sprint in this pull request"}`;
  const report = [`## onus ci: ${result}`, "", head1, ...(none ? ["", NO_SPRINT] : []), ...blocks.flatMap((b) => ["", `### ${b.sprint}: ${b.result}`, ...(b.summary ? ["", b.summary] : []), "", ...b.lines])].join("\n");
  return { result, exit: EXIT[result], sprints, report: `${report}\n` };
}

/** The input of a hook: JSON on stdin, or null. */
const hookInput = () => { try { return process.stdin.isTTY ? null : JSON.parse(readFileSync(0, "utf8")); } catch { return null; } };
/** Whether the Stop hook's input shows the first stop of a turn that /onus started. */
function onusTurn(input) {
  if (!input || input.stop_hook_active || !input.transcript_path || !existsSync(input.transcript_path)) return false;
  const texts = readFileSync(input.transcript_path, "utf8").split("\n").map((line) => {
    let e;
    try { e = JSON.parse(line); } catch { return null; }
    const c = e?.type === "user" && !e.isMeta && !e.isSidechain ? e.message?.content : null;
    return typeof c === "string" ? c : Array.isArray(c) && !c.some((x) => x?.type === "tool_result") ? c.map((x) => x?.text ?? "").join("\n") : null;
  }).filter((t) => t !== null);
  return /<command-name>\/(?:onus:)?onus<\/command-name>/.test(texts.at(-1) ?? "");
}

/** The tokens of a transcript: input, cache creation and output tokens of each assistant message (no cache reads; one count for each message id). Null with no transcript. */
export function transcriptTokens(path) {
  if (typeof path !== "string" || !existsSync(path)) return null;
  const by = new Map();
  readFileSync(path, "utf8").split("\n").forEach((line, i) => {
    let e;
    try { e = JSON.parse(line); } catch { return; }
    const u = e?.type === "assistant" ? e.message?.usage : null;
    if (u) by.set(e.message.id ?? `line ${i}`, ["input_tokens", "cache_creation_input_tokens", "output_tokens"].reduce((n, k) => n + (Number(u[k]) || 0), 0));
  });
  return [...by.values()].reduce((a, b) => a + b, 0);
}

/** The sprint of the session: ONUS_SPRINT, or the branch onus/<sprint>. */
const sprintOf = (root) => process.env.ONUS_SPRINT || /^onus\/(.+)$/.exec(tryGit(root, "rev-parse", "--abbrev-ref", "HEAD") ?? "")?.[1];
/** A path with its longest existing part made real (symbolic links, /tmp on macOS), so that it compares with the git root. */
const realOf = (path) => (existsSync(path) ? realpathSync(path) : dirname(path) === path ? path : join(realOf(dirname(path)), basename(path)));
/** The longest part of a path that exists. */
const existing = (path) => (existsSync(path) || dirname(path) === path ? path : existing(dirname(path)));

/** The PreToolUse hook: before the plan commit of the sprint, an edit tool changes only acceptance/<sprint>/. Exit 2 refuses the tool call. */
function guard() {
  let input = null;
  try { input = process.stdin.isTTY ? null : JSON.parse(readFileSync(0, "utf8")); } catch { return 0; }
  const file = input?.tool_input?.[input?.tool_name === "NotebookEdit" ? "notebook_path" : "file_path"];
  if (!EDIT_TOOLS.has(input?.tool_name) || typeof file !== "string" || !file) return 0;
  const cwd = typeof input.cwd === "string" && input.cwd ? input.cwd : process.cwd(), root = tryGit(existing(cwd), "rev-parse", "--show-toplevel");
  const sprint = root && sprintOf(root);
  if (!sprint || lockVersions(root, sprint)) return 0;
  const rel = relative(root, realOf(resolve(cwd, file))).split(sep).join("/");
  if (!rel || rel === ".." || rel.startsWith("../") || isAbsolute(rel) || rel.startsWith(`${dirOf(sprint)}/`)) return 0;
  console.error(`onus guard: the plan commit comes first. Before it, change only ${dirOf(sprint)}/, not ${rel}: write the checks, run \`onus lock ${sprint}\`, and commit ${dirOf(sprint)}/ alone.`);
  return 2;
}

/** The Stop hook: exit 0 outside an Onus run, when it passes, is blocked or capped, waits for the person, or after two tamper runs; else exit 2 with what is not done. */
function hook(root, timeoutMs) {
  const input = hookInput(), sprint = sprintOf(root);
  if (!sprint || !readLock(root, sprint)) { if (!onusTurn(input)) return 0; console.error(UNSTARTED); return 2; }
  if (waitsForPerson(root, sprint)) return 0;
  const r = verify(root, sprint, { timeoutMs, tokens: transcriptTokens(input?.transcript_path) });
  if (r.result === "pass" || r.result === "blocked") return 0;
  if (r.result === "capped") { console.error(`onus: capped: ${r.capped.name} ${r.capped.used} of ${r.capped.cap}. Stop and report: ${dirOf(sprint)}/BLOCKED.md says what does not pass. A cap is not yours to raise.`); return 0; }
  const last = r.runs?.slice(-2) ?? [];
  if (last.length === 2 && last.every((l) => l.result === "tamper")) { console.error(`onus: the last two runs of ${sprint} were tamper. Stop and report to the person: the checks, the lock and the project's tests are not yours to change.`); return 0; }
  const out = [`\`onus verify ${sprint}\` gave: ${r.result}. The work is not done.`];
  if (r.found.length) out.push("Undo these changes. The checks, the lock and the project's tests are not yours to change:", ...r.found.map((f) => `- ${f}`));
  for (const row of r.rows.filter((x) => !x.pass)) out.push(`Not passed: ${row.file} (${row.exit})`, row.output || "(no output)");
  if (r.tests && !r.tests.pass) out.push(`Not passed: project tests, \`${r.tests.command}\` (${r.tests.exit})`, r.tests.output);
  out.push(`Fix the work, then stop. If a criterion cannot be met, write acceptance/${sprint}/BLOCKED.md with the lines "criterion:", "missing:" and "tried:".`);
  console.error(out.join("\n"));
  return 2;
}

function flag(args, name, takesValue = true) {
  const i = args.indexOf(name), [, value] = i < 0 ? [] : args.splice(i, takesValue ? 2 : 1);
  if (i >= 0 && takesValue && value === undefined) throw new Stop(`${name} needs a value`);
  return takesValue ? value ?? null : i >= 0;
}
const publish = (report) => { process.stdout.write(report); if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, report); };
const USAGE = "usage: onus lock <sprint> --tests \"<command>\" | --no-tests [--confirm] [--max-runs <n>] [--max-minutes <n>] [--max-tokens <n>] [--redo] | --add <file> | --confirmed \"<words>\"\n       onus verify <sprint> [--base <ref>] | onus verify --hook\n       onus report <sprint> [--check <file> [--body]]\n       onus ci --base <ref> [--setup \"<command>\"] [--require-sprint]\n       onus void <sprint> <file> --reason \"<text>\" [--replace <file>]\n       onus risks <sprint> [--base <ref>] | onus risks --stale [--last <n>]\n       onus brief <name> | onus brief --check <file> | onus brief <name> --prompt\n       onus guard --hook";

function main(argv) {
  const args = [...argv], command = args.shift();
  if (command === "guard") { if (!flag(args, "--hook", false)) throw new Stop(USAGE); return guard(); }
  const root = tryGit(process.cwd(), "rev-parse", "--show-toplevel");
  if (!root) throw new Stop("not in a git repository");
  const timeout = flag(args, "--timeout"), timeoutMs = timeout ? Number(timeout) * 1000 : TIMEOUT;
  if (command === "lock") {
    const caps = Object.fromEntries(Object.keys(CAPS).map((k) => [k, flag(args, `--max-${k}`)]).filter(([, v]) => v !== null).map(([k, v]) => [k, /^[1-9]\d*$/.test(v) ? Number(v) : v]));
    const add = flag(args, "--add"), tests = flag(args, "--tests"), confirmed = flag(args, "--confirmed"), confirm = flag(args, "--confirm", false), noTests = flag(args, "--no-tests", false), redo = flag(args, "--redo", false), [sprint] = args;
    if (!sprint) throw new Stop(USAGE);
    if (redo && (add || confirmed !== null)) throw new Stop("--redo goes with the flags of a first lock only: not with --add, and not with --confirmed. The lock did not change.");
    if ((confirm || confirmed !== null) && (add || (confirm && confirmed !== null))) throw new Stop("--confirm and --confirmed go alone: --confirm with the first lock, then --confirmed \"<the person's words>\" before the plan commit. Not with --add, and not together.");
    if (Object.keys(caps).length && (add || confirmed !== null)) throw new Stop("--max-runs, --max-minutes and --max-tokens go with the first lock only. The caps of a lock do not change.");
    if (confirmed !== null) return confirmStep(root, sprint, confirmed);
    if (!add && !tests && !noTests && gitPaths(root, "ls-files").some(isTest)) throw new Stop("this repository has test files. Give --tests \"<command>\" so that verify runs them, or --no-tests to lock with none.");
    const r = add ? addCheck(root, sprint, add.split("/").pop(), { timeoutMs }) : lock(root, sprint, { tests, confirm, caps, redo, timeoutMs });
    console.log(`locked: ${r.checks} checks, lock ${r.id}. ${commitLine(root, sprint)}`);
    if (confirm) console.log(confirmList(root, sprint));
    if (r.testsAtLock && r.testsAtLock.exit !== 0) console.error(`warning: the tests fail before the work (\`${tests}\`, ${r.testsAtLock.exit}). onus verify cannot pass until they pass.`);
    return 0;
  }
  if (command === "verify" || command === "ci") {
    const base = flag(args, "--base"), setup = flag(args, "--setup"), isCi = command === "ci", requireSprint = isCi && flag(args, "--require-sprint", false);
    if (!isCi && flag(args, "--hook", false)) return hook(root, timeoutMs);
    if (isCi ? !base : !args[0]) throw new Stop(USAGE);
    const r = isCi ? ci(root, { base, setup, requireSprint, timeoutMs }) : verify(root, args[0], { base, timeoutMs });
    publish(r.report);
    return r.exit;
  }
  if (command === "report") {
    const file = flag(args, "--check"), body = flag(args, "--body", false), [sprint] = args;
    if (!sprint) throw new Stop(USAGE);
    if (body && file === null) throw new Stop("--body goes with --check <file>: the body is the checked report.");
    if (file === null) { process.stdout.write(report(root, sprint, { timeoutMs }).text); return 0; }
    if (!existsSync(file) || !statSync(file).isFile()) throw new Stop(`--check ${file}: no such file`);
    const text = readFileSync(file, "utf8"), d = report(root, sprint, { timeoutMs, outside: resolve(file) }), faults = reportFaults(text, d);
    if (faults.length) { console.log(faults.join("\n")); return 1; }
    // the PR body: the filled report, then the report of verify, folded
    process.stdout.write(body ? `${text.trimEnd()}\n\n<details><summary>onus verify</summary>\n\n${d.verify}</details>\n` : `${file}: a filled report.\n`);
    return 0;
  }
  if (command === "risks") {
    const base = flag(args, "--base"), stale = flag(args, "--stale", false), last = flag(args, "--last"), [sprint] = args;
    if (stale) {
      if (last !== null && !/^[1-9]\d*$/.test(last)) throw new Stop(`--last is a positive integer, not ${last}`);
      const k = staleRisks(root, { last: last ? Number(last) : 50 });
      if (!k) { console.log(`no ${RISKS}: no risk item.`); return 0; }
      const both = new Set([...k.stale, ...k.weak].map((it) => it.id));
      console.log([`## onus risks --stale: ${k.stale.length} stale in the last ${k.commits} commits, ${k.weak.length} with fewer than two refs`, "",
        ...[...both].map((id) => { const it = [...k.stale, ...k.weak].find((x) => x.id === id); return `- ${id} (from: ${it.from}): ${it.question} | ${[k.stale.includes(it) ? `stale: fired in none of the last ${k.commits} commits` : null, k.weak.includes(it) ? "needs two or more PRs or issues in from:" : null].filter(Boolean).join("; ")}`; }),
        ...(both.size ? ["", `Remove a stale item, or keep it with a reason in the pull request; give a weak item a second ref or remove it.`] : [])].join("\n"));
      return 0;
    }
    if (!sprint) throw new Stop(USAGE);
    if (base) needBase(root, base);
    const k = risks(root, sprint, { base });
    if (!k) { console.log(`no ${RISKS}: no risk item.`); return 0; }
    console.log([`## onus risks ${sprint}: ${k.fired.length} fired, ${k.open.length} without an answer`, "", ...k.fired.map((it) => `- ${it.id} (from: ${it.from}): ${it.question} | ${it.fault ? `${it.fault}${it.answer ? ` ("${it.answer}")` : ""}` : it.answer}`),
      ...(k.open.length ? ["", `Answer each in ${dirOf(sprint)}/RISK-ANSWERS.md: \`- <id>: check <file>\` (onus lock ${sprint} --add <file>) or \`- <id>: none: <why>\`.`] : [])].join("\n"));
    return k.open.length ? 1 : 0;
  }
  if (command === "brief") {
    const file = flag(args, "--check"), prompt = flag(args, "--prompt", false), [name] = args;
    if (file !== null) {
      if (!existsSync(file) || !statSync(file).isFile()) throw new Stop(`--check ${file}: no such file`);
      const faults = briefFaults(readFileSync(file, "utf8"));
      console.log(faults.length ? faults.join("\n") : `${file}: a complete brief.`);
      return faults.length ? 1 : 0;
    }
    if (!name || !/^[a-z0-9][a-z0-9._-]*$/.test(name)) throw new Stop(USAGE);
    const path = join(root, ".onus", `${name}.brief.md`), rel = `.onus/${name}.brief.md`;
    if (prompt || existsSync(path)) {
      if (!existsSync(path)) throw new Stop(`no ${rel}: run \`onus brief ${name}\` first.`);
      const text = readFileSync(path, "utf8"), faults = briefFaults(text);
      if (faults.length) throw new Stop(`${rel} is not complete; finish this round first (each line is one gap), then run it again:\n${faults.join("\n")}`);
      if (prompt) { process.stdout.write(briefPrompt(text)); return 0; }
      writeFileSync(path, briefNextRound(text));
      const n = /^--- round (\d+) ---$/gm, last = [...readFileSync(path, "utf8").matchAll(n)].pop()[1];
      console.log(`round ${last} of ${rel}: the last words are kept. Show the prompt (\`onus brief ${name} --prompt\`), ask what is not right yet, then run \`onus brief --check ${rel}\` until it exits 0.`);
      return 0;
    }
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, briefSkeleton(name));
    console.log(`wrote .onus/${name}.brief.md. Interview the person, fill it, then run \`onus brief --check .onus/${name}.brief.md\` until it exits 0.`);
    return 0;
  }
  if (command === "void") {
    const reason = flag(args, "--reason"), replace = flag(args, "--replace"), [sprint, file] = args;
    if (!sprint || !file) throw new Stop(USAGE);
    const v = voidCheck(root, sprint, { file: file.split("/").pop(), reason, replace: replace?.split("/").pop(), timeoutMs });
    console.log(`voided: ${v.file}${v.replace ? `, replaced by ${v.replace}` : ""}, lock ${v.id}. Commit ${dirOf(sprint)}/ alone.`);
    return 0;
  }
  throw new Stop(USAGE);
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  try { process.exitCode = main(process.argv.slice(2)); } catch (e) {
    if (!(e instanceof Stop)) throw e;
    console.error(e.message === USAGE ? `onus: the command is not complete or not known.\n${USAGE}` : `onus: ${e.message}`); // each usage line starts at the start of a line
    process.exitCode = e.code;
  }
}

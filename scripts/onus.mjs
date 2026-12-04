#!/usr/bin/env node
// Onus core: lock the acceptance checks before the work, then prove them
// after it. No model decides a result here.
//
//   onus lock <sprint> --tests "<command>" | --no-tests   hash the checks; each must fail now
//   onus lock <sprint> --add <file>            add one check; it must fail now
//   onus verify <sprint> [--base <ref>] [--timeout <seconds>] [--require-evidence]
//   onus run <sprint> --start "<command>" --continue "<command>" [--prompt <file>] [--max <n>]
//   onus ci --base <ref> [--memory <dir>] [--require-sprint]   the gate of a pull request: verify each sprint it touches
//
// A sprint lives in acceptance/<sprint>/: REQUEST.md (the owner's words),
// checks named <n>-<name>.<ext>, helper files, and LOCK.json. Exit codes of
// verify: 0 pass, 1 fail, 2 tamper, 3 blocked. Plan: docs/plans/assurance-layer.md.
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const EXIT = { pass: 0, fail: 1, tamper: 2, blocked: 3 };
/** Lines of output kept for each run of a check. */
const TAIL = 20;
/** Runs in a row with the same failing set before the run stops. */
export const NO_PROGRESS = 5;
const RUNNERS = { ".mjs": ["node"], ".js": ["node"], ".cjs": ["node"], ".sh": ["sh"], ".py": ["python3"] };
const TEST_FILE = /(^|\/)(tests?|__tests__)\/|[._](test|spec)\.[^/]+$|(^|\/)test_[^/]+\.py$/;
const UNLOCKED = new Set(["LOCK.json", "BLOCKED.md"]);
const BLOCKED_FIELDS = ["criterion", "missing", "tried"];

const sha = (data) => createHash("sha256").update(data).digest("hex");
const tail = (text) => text.trimEnd().split("\n").slice(-TAIL).join("\n");
const git = (root, ...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trimEnd();
const tryGit = (root, ...args) => { try { return git(root, ...args); } catch { return null; } };
const lines = (text) => (text ? text.split("\n").filter(Boolean) : []);
const sprintDir = (sprint) => `acceptance/${sprint}`;
const isCheck = (rel) => /^\d+-[^/]+$/.test(rel);

class Stop extends Error {
  constructor(message, code = 1) { super(message); this.code = code; }
}

/** Files under `dir`, as paths relative to it, sorted. */
function walk(root, dir, prefix = "") {
  const out = [];
  for (const entry of readdirSync(join(root, dir, prefix), { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...walk(root, dir, rel));
    else out.push(rel);
  }
  return out.sort();
}

/** Run one check. It passes only with exit 0 and some output: silence proves nothing. */
export function runCheck(root, file, timeoutMs) {
  const runner = RUNNERS[extname(file)] ?? [];
  const [cmd, ...args] = [...runner, runner.length ? file : `./${file}`];
  const r = spawnSync(cmd, args, { cwd: root, encoding: "utf8", timeout: timeoutMs, env: { ...process.env, ONUS_ROOT: root } });
  const output = tail(`${r.stdout ?? ""}${r.stderr ?? ""}`);
  const exit = r.error?.code === "ETIMEDOUT" ? "timeout" : r.status ?? r.signal ?? "error";
  const silent = exit === 0 && output.trim() === "";
  return { exit: silent ? "no result" : exit, output, pass: exit === 0 && !silent };
}

function readLock(root, sprint) {
  const path = join(root, sprintDir(sprint), "LOCK.json");
  return existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : null;
}

const lockId = (root, sprint) => sha(readFileSync(join(root, sprintDir(sprint), "LOCK.json"))).slice(0, 12);

function writeLock(root, sprint, lock) {
  writeFileSync(join(root, sprintDir(sprint), "LOCK.json"), `${JSON.stringify(lock, null, 2)}\n`);
  return lockId(root, sprint);
}

/** Lock a sprint: every check must fail now, and its failing output is kept. */
export function lock(root, sprint, { tests = null, timeoutMs = 120_000 } = {}) {
  const dir = sprintDir(sprint);
  if (!existsSync(join(root, dir, "REQUEST.md"))) throw new Stop(`no ${dir}/REQUEST.md: the owner's request, word for word`);
  if (readLock(root, sprint)) throw new Stop(`${dir} is locked. Add a check with --add; a lock is not made again.`);
  const names = walk(root, dir).filter((f) => !UNLOCKED.has(f));
  const checkFiles = names.filter(isCheck);
  if (!checkFiles.length) throw new Stop(`no check in ${dir}: name each one <n>-<name>.<ext>`);
  const checks = checkFiles.map((file) => {
    const r = runCheck(root, `${dir}/${file}`, timeoutMs);
    if (r.pass) throw new Stop(`${file} passes before the work. A check must fail now.`);
    return { file, failExit: r.exit, failOutput: r.output };
  });
  const files = Object.fromEntries(names.map((f) => [f, sha(readFileSync(join(root, dir, f)))]));
  const request = readFileSync(join(root, dir, "REQUEST.md"), "utf8").trim();
  const id = writeLock(root, sprint, { version: 1, sprint, request, tests, files, checks, added: [] });
  return { id, checks: checks.length };
}

/** Add one check to a locked sprint. It must fail at the current work. */
export function addCheck(root, sprint, file, { timeoutMs = 120_000 } = {}) {
  const dir = sprintDir(sprint);
  const current = readLock(root, sprint);
  if (!current) throw new Stop(`${dir} is not locked`);
  if (!isCheck(file) || !existsSync(join(root, dir, file))) throw new Stop(`${file} is not a check in ${dir}`);
  if (current.files[file]) throw new Stop(`${file} is locked already`);
  const r = runCheck(root, `${dir}/${file}`, timeoutMs);
  if (r.pass) throw new Stop(`${file} passes now. A new check must fail at the current work.`);
  current.files[file] = sha(readFileSync(join(root, dir, file)));
  current.added.push({ file, failExit: r.exit, failOutput: r.output });
  return { id: writeLock(root, sprint, current), checks: current.checks.length + current.added.length };
}

/** Everything that shows the checks, the lock or the tests were changed. */
function tamper(root, sprint, current, { base }) {
  const dir = sprintDir(sprint);
  const lockRel = `${dir}/LOCK.json`;
  const found = [];
  const plan = lines(tryGit(root, "log", "--diff-filter=A", "--format=%H", "--", lockRel)).pop() ?? null;
  if (!plan) return { plan, found: ["the lock is not in a commit"] };
  const first = JSON.parse(git(root, "show", `${plan}:${lockRel}`));
  if (JSON.stringify([first.request, first.tests, first.checks]) !== JSON.stringify([current.request, current.tests, current.checks])) found.push("the lock changed after the plan commit");
  for (const [f, hash] of Object.entries(first.files)) if (current.files[f] !== hash) found.push(`lock entry changed: ${f}`);
  for (const f of lines(git(root, "show", "--name-only", "--format=", plan))) if (!f.startsWith("acceptance/")) found.push(`the plan commit holds work: ${f}`);
  if (base) {
    const from = tryGit(root, "merge-base", base, plan);
    if (!from) found.push(`no common commit with ${base}`);
    else for (const f of lines(git(root, "diff", "--name-only", from, `${plan}~1`))) if (!f.startsWith("acceptance/")) found.push(`work before the plan commit: ${f}`);
  }
  for (const [f, hash] of Object.entries(current.files)) {
    const path = join(root, dir, f);
    if (!existsSync(path)) found.push(`deleted: ${f}`);
    else if (sha(readFileSync(path)) !== hash) found.push(`changed: ${f}`);
  }
  for (const f of walk(root, dir)) if (!UNLOCKED.has(f) && !current.files[f]) found.push(`not locked: ${f} (add a check with --add)`);
  const isTest = (f) => TEST_FILE.test(f) && !f.startsWith("acceptance/") && !f.startsWith("evidence/");
  for (const f of lines(git(root, "ls-tree", "-r", "--name-only", plan)).filter(isTest)) if (!existsSync(join(root, f))) found.push(`test file deleted: ${f}`);
  return { plan, found };
}

/** BLOCKED.md stops a run only when it says which criterion, what is missing, and what was tried. */
function blockedNote(root, sprint) {
  const path = join(root, sprintDir(sprint), "BLOCKED.md");
  if (!existsSync(path)) return null;
  const text = readFileSync(path, "utf8");
  const ok = BLOCKED_FIELDS.every((field) => new RegExp(`^${field}:[ \\t]*\\S`, "im").test(text));
  return ok ? text.trim() : null;
}

/** The lines of COVERAGE.md that say what no check proves: `- not covered: ...` and `- not verified: ...`. */
function coverage(root, sprint) {
  const path = join(root, sprintDir(sprint), "COVERAGE.md");
  const open = existsSync(path) ? readFileSync(path, "utf8").split("\n").filter((l) => /^- not (covered|verified): /.test(l)) : [];
  const count = (mark) => open.filter((l) => l.startsWith(`- not ${mark}: `)).length;
  return { open, text: open.length ? `, ${count("covered")} not covered, ${count("verified")} not verified` : "" };
}

const fence = (text) => `\`\`\`\n${text.trim() || "(no output)"}\n\`\`\``;

function evidence({ sprint, result, note, head, plan, id, request, found, rows, tests, meta, open }) {
  const passed = rows.filter((r) => r.pass).length;
  const show = (r) => [`### ${r.file}: ${r.pass ? "pass" : `FAIL (${r.exit})`}`, "", `Before, at the lock (${r.failExit}):`, fence(r.failOutput), `Now (${r.exit}):`, fence(r.output), ""].join("\n");
  const notPassed = rows.filter((r) => !r.pass);
  return [
    `# Evidence: ${sprint}`, "",
    `**${result}${note ? `: ${note}` : ""}** · ${passed} of ${rows.length} checks pass · head ${head} · plan ${plan ?? "none"} · lock ${id}`,
    `${meta.when} · onus ${meta.onus} · node ${process.version} · runtime ${meta.runtime} · model ${meta.model}`, "",
    ...(open.length ? ["## No check proves these", "", ...open, ""] : []),
    "## Request", "", ...request.split("\n").map((l) => `> ${l}`), "",
    ...(found.length ? ["## Tamper", "", ...found.map((f) => `- ${f}`), ""] : []),
    ...(tests && !tests.pass ? ["## Project tests: FAIL", "", `\`${tests.command}\` (${tests.exit})`, fence(tests.output), ""] : []),
    ...(notPassed.length ? ["## Not passed", "", ...notPassed.map(show)] : []),
    ...(tests?.pass ? [`## Project tests: pass`, "", `\`${tests.command}\``, ""] : []),
    ...(passed ? ["## Passed", "", ...rows.filter((r) => r.pass).map(show)] : []),
  ].join("\n");
}

/** Verify a sprint and write evidence/<sprint>.md. Returns { result, exit, failing, found }. */
export function verify(root, sprint, { base = null, timeoutMs = 120_000, requireEvidence = false, write = true } = {}) {
  const current = readLock(root, sprint);
  if (!current) return { result: "tamper", exit: EXIT.tamper, failing: [], found: [`${sprintDir(sprint)} is not locked`] };
  const id = lockId(root, sprint);
  const { plan, found } = tamper(root, sprint, current, { base });
  const committed = tryGit(root, "show", `HEAD:evidence/${sprint}.md`);
  const rows = [];
  let tests = null;
  if (!found.length) {
    if (current.tests) {
      const r = spawnSync("sh", ["-c", current.tests], { cwd: root, encoding: "utf8", timeout: timeoutMs });
      tests = { command: current.tests, exit: r.status ?? r.signal ?? "error", output: tail(`${r.stdout ?? ""}${r.stderr ?? ""}`), pass: r.status === 0 };
    }
    for (const c of [...current.checks, ...current.added]) rows.push({ ...c, ...runCheck(root, `${sprintDir(sprint)}/${c.file}`, timeoutMs) });
  }
  const failing = rows.filter((r) => !r.pass).map((r) => r.file);
  if (tests && !tests.pass) failing.push("project tests");
  if (requireEvidence && !(committed && committed.includes(`lock ${id}`))) failing.push(`evidence/${sprint}.md is not in the commit, or is for another lock`);
  let result = found.length ? "tamper" : failing.length ? "fail" : "pass";
  let note = "";
  let stuck = null;
  // The run log is state of this machine: it is in the git folder, where no commit takes it.
  const logPath = resolve(root, git(root, "rev-parse", "--git-path", "onus-log.jsonl"));
  if (result !== "pass") {
    const key = JSON.stringify([failing, found]);
    const before = existsSync(logPath) ? lines(readFileSync(logPath, "utf8")).map((l) => JSON.parse(l)).filter((l) => l.sprint === sprint) : [];
    const same = before.slice(-(NO_PROGRESS - 1));
    if (result === "fail" && blockedNote(root, sprint)) { result = "blocked"; note = "see BLOCKED.md"; }
    else if (same.length === NO_PROGRESS - 1 && same.every((l) => l.stuck === key)) { result = "blocked"; note = "no progress"; }
    stuck = key;
  }
  const open = coverage(root, sprint);
  const dirty = lines(tryGit(root, "status", "--porcelain")).some((l) => !l.slice(3).startsWith("evidence/"));
  const head = `${(tryGit(root, "rev-parse", "--short", "HEAD") ?? "none")}${dirty ? "+changes" : ""}`;
  if (write) {
    const meta = { when: new Date().toISOString(), onus: VERSION, runtime: process.env.ONUS_RUNTIME ?? "unknown", model: process.env.ONUS_MODEL ?? "unknown" };
    const passed = rows.filter((r) => r.pass).length;
    // The committed evidence stays when it says the same thing about the same work: only evidence/ changed since its head.
    const was = /^\*\*(.*?)\*\* · (\d+ of \d+) checks pass · head (\w+) · .* · lock (\w+)$/m.exec(committed ?? "");
    const same = was && !dirty && was[1] === `${result}${note ? `: ${note}` : ""}` && was[2] === `${passed} of ${rows.length}` && was[4] === id
      && lines(tryGit(root, "diff", "--name-only", was[3], "HEAD") ?? "x").every((f) => f.startsWith("evidence/"));
    if (!same) {
      mkdirSync(join(root, "evidence"), { recursive: true });
      writeFileSync(join(root, "evidence", `${sprint}.md`), evidence({ sprint, result, note, head, plan: plan?.slice(0, 7), id, request: current.request, found, rows, tests, meta, open: open.open }));
    }
    appendFileSync(logPath, `${JSON.stringify({ when: meta.when, sprint, head, lock: id, result, failing, found, stuck })}\n`);
  }
  return { result, note, exit: EXIT[result], failing, found, rows, tests, open: open.text };
}

/** What the agent is told after a verify that did not pass. */
export function nextPrompt(sprint, r) {
  const out = [`\`onus verify ${sprint}\` gave: ${r.result}. The work is not done.`];
  if (r.found.length) out.push("Undo these changes. The checks, the lock and the project's tests are not yours to change:", ...r.found.map((f) => `- ${f}`));
  for (const row of (r.rows ?? []).filter((x) => !x.pass)) out.push(`Not passed: ${row.file} (${row.exit})`, row.output || "(no output)");
  if (r.tests && !r.tests.pass) out.push(`Not passed: project tests, \`${r.tests.command}\` (${r.tests.exit})`, r.tests.output);
  for (const f of r.failing.filter((x) => x.startsWith("evidence/"))) out.push(`Not passed: ${f}. Commit the evidence file that verify wrote.`);
  out.push(`Fix the work, then stop. If a criterion cannot be met, write acceptance/${sprint}/BLOCKED.md with the lines "criterion:", "missing:" and "tried:".`);
  return out.join("\n");
}

/**
 * The loop outside the agent: start it, verify when it exits, and continue the
 * same session with what did not pass. Ends at pass, blocked, or `max` starts.
 * `start` and `resume` are shell commands; the prompt is in $ONUS_PROMPT.
 */
export function run(root, sprint, { start, resume, prompt, max = 20, verifyOptions = {}, say = console.log } = {}) {
  let r = null;
  for (let attempt = 1; attempt <= max; attempt++) {
    const text = attempt === 1 ? prompt : nextPrompt(sprint, r);
    say(`onus run: start ${attempt} of at most ${max}`);
    spawnSync("sh", ["-c", attempt === 1 ? start : resume], { cwd: root, stdio: "inherit", env: { ...process.env, ONUS_PROMPT: text, ONUS_SPRINT: sprint } });
    r = verify(root, sprint, verifyOptions);
    say(`onus run: verify ${r.result}${r.note ? ` (${r.note})` : ""}`);
    if (r.result === "pass" || r.result === "blocked") return { ...r, attempts: attempt };
  }
  return { ...r, attempts: max, note: `stopped after ${max} starts` };
}

/** The plan commit of a sprint and the identity of its first lock. `--add` does not change them. */
function firstLock(root, sprint) {
  const rel = `${sprintDir(sprint)}/LOCK.json`;
  const plan = lines(tryGit(root, "log", "--diff-filter=A", "--format=%H", "--", rel)).pop();
  return plan ? { plan, rel, id: tryGit(root, "rev-parse", `${plan}:${rel}`) } : null;
}

/** Guarantee 1, proved again: each check of the first lock, run in a clean copy of the plan commit, must fail there. */
function provePlan(root, sprint, first, timeoutMs) {
  const dir = mkdtempSync(join(tmpdir(), "onus-plan-"));
  try {
    git(root, "worktree", "add", "--detach", "--force", dir, first.plan);
    const { checks } = JSON.parse(git(root, "show", `${first.plan}:${first.rel}`));
    return checks.filter((c) => runCheck(dir, `${sprintDir(sprint)}/${c.file}`, timeoutMs).pass).map((c) => `passes at the plan commit: ${c.file}`);
  } finally {
    tryGit(root, "worktree", "remove", "--force", dir);
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * The gate of a pull request, run at its head: verify each sprint that the
 * diff from `base` touches, with the evidence required, and prove its plan commit. `memory` is a folder
 * that CI keeps between runs: it holds each sprint's first lock, so a plan
 * commit that is made again by rewritten history is tamper.
 */
export function ci(root, { base, memory = null, requireSprint = false, timeoutMs = 120_000, say = console.log } = {}) {
  const from = tryGit(root, "merge-base", base, "HEAD");
  if (!from) throw new Stop(`no common commit with ${base}`);
  const changed = lines(git(root, "diff", "--name-only", from, "HEAD"));
  const touched = changed.map((f) => /^acceptance\/([^/]+)\/|^evidence\/([^/]+)\.md$/.exec(f)).filter(Boolean).map((m) => m[1] ?? m[2]);
  const sprints = [...new Set(touched)].sort();
  const results = sprints.map((sprint) => {
    const note = memory ? join(memory, sprint) : null;
    const first = firstLock(root, sprint);
    const forged = note && existsSync(note) && readFileSync(note, "utf8").trim() !== first?.id;
    if (note && first && !existsSync(note)) { mkdirSync(memory, { recursive: true }); writeFileSync(note, `${first.id}\n`); }
    const r = verify(root, sprint, { timeoutMs, requireEvidence: true, write: false });
    const early = first && r.result !== "tamper" ? provePlan(root, sprint, first, timeoutMs) : [];
    const result = forged || early.length ? "tamper" : r.result;
    say(`ci: ${sprint}: ${result}${forged ? " (the first lock is not the one of the first run)" : ""}`);
    for (const line of [...r.found, ...early].map((f) => `tamper: ${f}`).concat(r.failing.map((f) => `FAIL ${f}`))) say(`  ${line}`);
    return result;
  });
  // With --require-sprint, a pull request that changes more than documents must bring a sprint.
  if (requireSprint && !sprints.length && !changed.every((f) => /\.md$|^docs\//.test(f))) results.push("fail");
  const result = ["tamper", "fail", "blocked"].find((x) => results.includes(x)) ?? "pass";
  return { result, exit: EXIT[result], sprints };
}

let VERSION = "unknown";
try { VERSION = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "package.json"), "utf8")).version; } catch { /* a copy with no package.json */ }

function flag(args, name, takesValue = true) {
  const i = args.indexOf(name);
  if (i < 0) return takesValue ? null : false;
  const [, value] = args.splice(i, takesValue ? 2 : 1);
  if (takesValue && value === undefined) throw new Stop(`${name} needs a value`);
  return takesValue ? value : true;
}

function main(argv) {
  const args = [...argv];
  const command = args.shift();
  const root = tryGit(process.cwd(), "rev-parse", "--show-toplevel");
  if (!root) throw new Stop("not in a git repository");
  const timeout = flag(args, "--timeout");
  const timeoutMs = timeout ? Number(timeout) * 1000 : 120_000;
  if (command === "lock") {
    const add = flag(args, "--add");
    const tests = flag(args, "--tests");
    const noTests = flag(args, "--no-tests", false);
    const [sprint] = args;
    if (!sprint) throw new Stop("usage: onus lock <sprint> [--tests \"<command>\"] | --add <file>");
    const hasTests = lines(git(root, "ls-files")).some((f) => TEST_FILE.test(f) && !/^(acceptance|evidence)\//.test(f));
    if (!add && !tests && !noTests && hasTests) throw new Stop("this repository has test files. Give --tests \"<command>\" so that verify runs them, or --no-tests to lock with none.");
    const r = add ? addCheck(root, sprint, add.split("/").pop(), { timeoutMs }) : lock(root, sprint, { tests, timeoutMs });
    console.log(`locked: ${r.checks} checks, lock ${r.id}. Commit ${sprintDir(sprint)}/ alone, before any work.`);
    return 0;
  }
  if (command === "verify") {
    const base = flag(args, "--base");
    const requireEvidence = flag(args, "--require-evidence", false);
    const [sprint] = args;
    if (!sprint) throw new Stop("usage: onus verify <sprint> [--base <ref>] [--timeout <seconds>] [--require-evidence]");
    const r = verify(root, sprint, { base, timeoutMs, requireEvidence });
    for (const f of r.found) console.error(`tamper: ${f}`);
    for (const row of (r.rows ?? []).filter((x) => !x.pass)) console.error(`FAIL ${row.file} (${row.exit})\n${row.output}`);
    if (r.tests && !r.tests.pass) console.error(`FAIL project tests (${r.tests.exit})\n${r.tests.output}`);
    for (const f of r.failing.filter((x) => x.startsWith("evidence/"))) console.error(`FAIL ${f}`);
    const total = r.rows?.length ?? 0;
    console.log(`verify: ${r.result}${r.note ? ` (${r.note})` : ""}, ${total - (r.rows ?? []).filter((x) => !x.pass).length} of ${total} checks pass${r.open ?? ""}. Evidence: evidence/${sprint}.md`);
    return r.exit;
  }
  if (command === "run") {
    const start = flag(args, "--start") ?? process.env.ONUS_START;
    const resume = flag(args, "--continue") ?? process.env.ONUS_CONTINUE;
    const promptFile = flag(args, "--prompt");
    const max = Number(flag(args, "--max") ?? 20);
    const [sprint] = args;
    if (!sprint || !start || !resume) throw new Stop("usage: onus run <sprint> --start \"<command>\" --continue \"<command>\" [--prompt <file>] [--max <n>]");
    const prompt = promptFile ? readFileSync(promptFile, "utf8") : `Do the work of acceptance/${sprint}/REQUEST.md. \`onus verify ${sprint}\` decides when it is done.`;
    const r = run(root, sprint, { start, resume, prompt, max, verifyOptions: { timeoutMs } });
    console.log(`onus run: ${r.result}${r.note ? ` (${r.note})` : ""} after ${r.attempts} starts. Evidence: evidence/${sprint}.md`);
    return r.exit;
  }
  if (command === "ci") {
    const base = flag(args, "--base");
    const memory = flag(args, "--memory");
    if (!base) throw new Stop("usage: onus ci --base <ref> [--memory <dir>] [--require-sprint]");
    const r = ci(root, { base, memory, requireSprint: flag(args, "--require-sprint", false), timeoutMs });
    console.log(`ci: ${r.result}, ${r.sprints.length} ${r.sprints.length === 1 ? "sprint" : "sprints"} in this pull request${r.sprints.length ? `: ${r.sprints.join(", ")}` : ""}`);
    return r.exit;
  }
  throw new Stop("usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint> | onus ci --base <ref>");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try { process.exit(main(process.argv.slice(2))); } catch (e) {
    if (!(e instanceof Stop)) throw e;
    console.error(`onus: ${e.message}`);
    process.exit(e.code);
  }
}

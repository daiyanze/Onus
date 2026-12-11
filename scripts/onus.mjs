#!/usr/bin/env node
// Onus core: lock the acceptance checks before the work, then prove them after it. No model decides a result here.
//   onus lock <sprint> --tests "<command>" | --no-tests [--symptom "<text>"] [--removes <path>] [--approach <name>] [--keep <file>] [--workflow <name>] [--confirm]   each check must fail now; a kept one (refactor) must pass
//   onus lock <sprint> --add <file>            add one check; it must fail now. --void <file> --reason "<text>" [--replace <file>], --confirmed "<words>": onus-more.mjs
//   onus verify <sprint> [--base <ref>] [--timeout <seconds>] [--require-evidence] [--fresh]   a state that passed before runs nothing again; --fresh runs all
//   onus verify --hook                         for a Stop hook: the sprint is $ONUS_SPRINT or the branch onus/<sprint>;
//                                              with no lock, it stops once a turn that /onus started
//   onus run <sprint> --start "<command>" --continue "<command>" [--prompt <file>] [--max <n>]
// The gate of a pull request (`onus ci`) and the additions are in onus-more.mjs.
// A sprint lives in acceptance/<sprint>/: REQUEST.md (the owner's words), checks named <n>-<name>.<ext>, helper files,
// and LOCK.json. Exit codes of verify: 0 pass, 1 fail, 2 tamper, 3 blocked. Plan: docs/plans/assurance-layer.md.
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url"; import { atLockLine, chainFaults, checkPlace, confirmLines, confirmList, confirmStep, waitsForPerson, liveChecks, namedPaths, namedTests, testFileFaults, testFileLines, withTests, voidCheck, voidLines, coverage, diffSize, earlyWork, fromBase, levelLines, statusPaths, unquote, lockRules, sizeLine, passedBefore, planWorkflowFaults, SAME_STATE, stateLine, STATUS, refuse, runLog, runTests, runTimes, session, unstarted, workState } from "./onus-more.mjs";

export const EXIT = { pass: 0, fail: 1, tamper: 2, blocked: 3 };
/** Lines of output kept for each run of a check. */
const TAIL = 20;
/** Runs in a row with the same failing set before the run stops. */
export const NO_PROGRESS = 5;
export const RUNNERS = { ".mjs": ["node"], ".js": ["node"], ".cjs": ["node"], ".sh": ["sh"], ".py": ["python3"] };
const TEST_FILE = /(^|\/)(tests?|__tests__)\/|[._](test|spec)\.[^/]+$|(^|\/)test_[^/]+\.py$/;
/** A line that switches tests off or narrows the run. */
const TEST_MARK = /\.(skip|only|todo)\b|\bx(it|describe)\(|@pytest\.mark\.skip|\bt\.Skip\(/;
export const isTest = (f) => TEST_FILE.test(f) && !f.startsWith("acceptance/") && !f.startsWith("evidence/");
const UNLOCKED = new Set(["LOCK.json", "BLOCKED.md", "CONFIRMED.md"]);
const BLOCKED_FIELDS = ["criterion", "missing", "tried"];

const sha = (data) => createHash("sha256").update(data).digest("hex");
export const tail = (text) => text.trimEnd().split("\n").slice(-TAIL).join("\n");
export const git = (root, ...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trimEnd();
export const tryGit = (root, ...args) => { try { return git(root, ...args); } catch { return null; } };
export const lines = (text) => (text ? text.split("\n").filter(Boolean) : []);
/** The entries of a NUL-separated git listing (-z): real paths, never quoted, whatever core.quotePath says. */
export const entries = (text) => (text ? text.split("\0").filter(Boolean) : []);
/** The file paths that a git command lists, as they are: `-z` goes right after the command (`ls-files`, `diff`, ...). */
export const gitPaths = (root, command, ...args) => entries(git(root, command, "-z", ...args));
/** As gitPaths; null when git fails. */
export const tryPaths = (root, command, ...args) => { const out = tryGit(root, command, "-z", ...args); return out === null ? null : entries(out); };
export const sprintDir = (sprint) => `acceptance/${sprint}`;
const isCheck = (rel) => /^\d+-[^/]+$/.test(rel);

export class Stop extends Error {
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

/** Run one check, from its stated cwd and with its stated env (`checkPlace`). It passes only with exit 0 and some output: silence proves nothing. `ms`: the time it took. */
export function runCheck(root, file, timeoutMs, pictures = "") {
  const runner = RUNNERS[extname(file)] ?? [];
  const place = checkPlace(root, file), [cmd, ...args] = [...runner, place.cwd === root ? (runner.length ? file : `./${file}`) : join(root, file)];
  if (place.fault) return { exit: "cwd", output: place.fault, pass: false, ms: 0 };
  const start = Date.now(), r = spawnSync(cmd, args, { cwd: place.cwd, encoding: "utf8", timeout: timeoutMs, env: { ...process.env, ...place.env, ONUS_ROOT: root, ONUS_PICTURES: pictures } }), ms = Date.now() - start;
  const output = tail(`${r.stdout ?? ""}${r.stderr ?? ""}`);
  const exit = r.error?.code === "ETIMEDOUT" ? "timeout" : r.status ?? r.signal ?? "error";
  const silent = exit === 0 && output.trim() === "";
  return { exit: silent ? "no result" : exit, output, pass: exit === 0 && !silent, ms };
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

/** Lock a sprint: every check must fail now, and its failing output is kept. The tests run one time (`testsAtLock`, held fixed). */
export function lock(root, sprint, { tests = null, symptom = null, removes = [], approach = null, keep = [], workflow = null, confirm = false, timeoutMs = 120_000 } = {}) {
  const dir = sprintDir(sprint);
  if (!existsSync(join(root, dir, "REQUEST.md"))) throw new Stop(`no ${dir}/REQUEST.md: the owner's request, word for word`);
  if (readLock(root, sprint)) throw new Stop(`${dir} is locked. Add a check with --add; a lock is not made again.`);
  if (approach && ![join(root, ".onus", "approaches"), join(dirname(fileURLToPath(import.meta.url)), "..", "skills", "lead", "approaches")].some((d) => existsSync(join(d, `${approach}.md`)))) throw new Stop(`no approach ${approach} in .onus/approaches/ or in the shipped approaches`);
  const names = walk(root, dir).filter((f) => !UNLOCKED.has(f));
  const checkFiles = names.filter(isCheck);
  if (!checkFiles.length) throw new Stop(`no check in ${dir}: name each one <n>-<name>.<ext>`);
  const checks = checkFiles.map((file) => {
    const r = refuse(file, runCheck(root, `${dir}/${file}`, timeoutMs));
    // A kept check (`--keep`, the approach refactor) is the one that must pass now; the rules are in onus-more.mjs.
    if (r.pass !== keep.includes(file)) throw new Stop(r.pass ? `${file} passes before the work. A check must fail now.` : `${file} fails now. A kept check must pass before the work.`);
    return { file, ...(r.pass ? { keep: true } : {}), failExit: r.exit, failOutput: r.output, ...namedTests(root, sprint, file) };
  });
  // A bug's check must fail with the reported symptom, not with a setup error.
  if (symptom && !checks.some((c) => c.failOutput.includes(symptom))) throw new Stop(`no check fails with the symptom "${symptom}". A check must show the bug itself.`);
  const files = Object.fromEntries(names.map((f) => [f, sha(readFileSync(join(root, dir, f)))]));
  const request = readFileSync(join(root, dir, "REQUEST.md"), "utf8").trim();
  const testsAtLock = tests ? (({ exit, output }) => ({ exit, output }))(runTests(root, tests, timeoutMs)) : null;
  const id = writeLock(root, sprint, { version: 1, sprint, request, tests, ...(testsAtLock ? { testsAtLock } : {}), ...(symptom ? { symptom } : {}), ...(removes.length ? { removes } : {}), ...(approach ? { approach } : {}), ...(workflow ? { workflow } : {}), ...(confirm ? { confirm: true } : {}), files, checks, added: [] });
  return { id, checks: checks.length, testsAtLock };
}

/** Add one check to a locked sprint. It must fail at the current work. */
export function addCheck(root, sprint, file, { timeoutMs = 120_000 } = {}) {
  const dir = sprintDir(sprint);
  const current = readLock(root, sprint);
  if (!current) throw new Stop(`${dir} is ${STATUS.open}`);
  if (!isCheck(file) || !existsSync(join(root, dir, file))) throw new Stop(`${file} is not a check in ${dir}`);
  if (current.files[file]) throw new Stop(`${file} is locked already`);
  const r = refuse(file, runCheck(root, `${dir}/${file}`, timeoutMs));
  if (r.pass) {
    // A finding with no failing check is dropped, and counted.
    writeLock(root, sprint, { ...current, dropped: (current.dropped ?? 0) + 1 });
    throw new Stop(`${file} passes now. A new check must fail at the current work. Dropped.`);
  }
  current.files[file] = sha(readFileSync(join(root, dir, file)));
  current.added.push({ file, failExit: r.exit, failOutput: r.output, ...namedTests(root, sprint, file, current) });
  return { id: writeLock(root, sprint, current), checks: current.checks.length + current.added.length };
}

/** Everything that shows the checks, the lock or the tests were changed. */
function tamper(root, sprint, current, { base, merged = base }) {
  const dir = sprintDir(sprint);
  const found = [];
  // The lock chain (onus-more.mjs): each version of the lock since the plan commit, then this one, continues the one before it.
  const chain = chainFaults(root, sprint, current);
  if (!chain) return { plan: null, found: ["the lock is not in a commit"] };
  const { plan, first } = chain;
  found.push(...chain.found);
  for (const f of gitPaths(root, "show", "--name-only", "--format=", plan)) if (!f.startsWith("acceptance/") && f !== `.onus/workflows/${first.workflow}.md` && !namedPaths(first).includes(f)) found.push(`the plan commit holds work: ${f}`);
  found.push(...(base ? earlyWork(root, base, plan, namedPaths(first)) : []), ...testFileFaults(root, current)); // onus-more.mjs: the work before the plan commit; the test files that a check names (`// test: <path>`)
  for (const [f, hash] of Object.entries(current.files)) {
    const path = join(root, dir, f);
    if (!existsSync(path)) found.push(`deleted: ${f}`);
    else if (sha(readFileSync(path)) !== hash) found.push(`changed: ${f}`);
  }
  for (const f of walk(root, dir)) if (!UNLOCKED.has(f) && !current.files[f]) found.push(`${STATUS.open}: ${f} (add a check with --add)`);
  // The plan may say that a part goes away, tests and all: `lock --removes <path>`.
  const planned = (f) => (current.removes ?? []).some((p) => f === p || f.startsWith(p.endsWith("/") ? p : `${p}/`));
  const came = fromBase(root, merged, plan); // a change merged from the base, which the base holds as the head does (onus-more.mjs)
  for (const f of gitPaths(root, "ls-tree", "-r", "--name-only", plan).filter(isTest)) if (!existsSync(join(root, f)) && !planned(f) && !came(f)) found.push(`test file deleted: ${f}`);
  // Lines added to test files since the plan commit. A moved or copied file has no added line (-M -C).
  let file = "";
  for (const l of lines(tryGit(root, "-c", "core.quotePath=false", "diff", "-M", "-C", "-U0", plan))) {
    if (l.startsWith("+++ ")) file = unquote(l.slice(4)).replace(/^b\//, "");
    else if (isTest(file) && /^\+(?!\+\+)/.test(l) && TEST_MARK.test(l) && !came(file)) found.push(`test mark added: ${file} (${TEST_MARK.exec(l)[0]})`);
  }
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

const fence = (text) => `\`\`\`\n${text.trim() || "(no output)"}\n\`\`\``;

function evidence({ sprint, result, note, head, plan, id, request, found, rows, tests, meta, open, symptom, findings, removes, approach, workflow, flowFaults, size, levels = [], state, voided = [] }) {
  const passed = rows.filter((r) => r.pass).length;
  const show = (r) => [`### ${r.file}: ${r.pass ? "pass" : `FAIL (${r.exit})`}`, "", `Before, at the lock (${r.keep ? "kept: it passed, " : ""}${r.failExit}):`, fence(r.failOutput), `Now (${r.exit}):`, fence(r.output), ...(r.pictures ?? []).map((f) => `![${f}](${sprint}/${r.file}/${f})`), ""].join("\n");
  const notPassed = rows.filter((r) => !r.pass);
  return [
    `# Evidence: ${sprint}`, "",
    `**${result}${note ? `: ${note}` : ""}** · ${passed} of ${rows.length} checks pass · head ${head} · plan ${plan ?? "none"} · lock ${id}`,
    `${meta.when} · onus ${meta.onus} · node ${process.version} · runtime ${meta.runtime} · model ${meta.model}`, "", stateLine(state), "", ...(levels.length ? [...levels, ""] : []), ...(size ? [size, ""] : []),
    ...(open.length ? ["## No check proves these", "", ...open, ""] : []), ...voided,
    ...(approach ? [`Approach: \`${approach}\``, ""] : []), ...(workflow ? [`Workflow: \`.onus/workflows/${workflow}.md\`${flowFaults ? `. FAIL: ${flowFaults}` : ""}`, ""] : []),
    ...(removes?.length ? [`The plan removes: ${removes.map((p) => `\`${p}\``).join(", ")}`, ""] : []),
    ...(findings ? [`Findings: ${findings}`, ""] : []),
    ...(symptom ? [`Reported symptom, seen in a check before the work: \`${symptom}\``, ""] : []),
    "## Request", "", ...request.split("\n").map((l) => `> ${l}`), "",
    ...(found.length ? ["## Tamper", "", ...found.map((f) => `- ${f}`), ""] : []),
    ...(tests && !tests.pass ? ["## Project tests: FAIL", "", `\`${tests.command}\` (${tests.exit})`, ...(tests.atLock ? [tests.atLock] : []), fence(tests.output), ""] : []),
    ...(notPassed.length ? ["## Not passed", "", ...notPassed.map(show)] : []),
    ...(tests?.pass ? [`## Project tests: pass`, "", `\`${tests.command}\``, ""] : []),
    ...(passed ? ["## Passed", "", ...rows.filter((r) => r.pass).map(show)] : []),
  ].join("\n");
}

/** Verify a sprint and write evidence/<sprint>.md. Returns { result, exit, failing, found, state }. */
export function verify(root, sprint, { base = null, merged = base, timeoutMs = 120_000, requireEvidence = false, write = true, fresh = false, skip = [] } = {}) {
  const current = readLock(root, sprint);
  const state = workState(root); // before the checks run: a check may write files
  if (!current) return { result: "tamper", exit: EXIT.tamper, failing: [], found: [`${sprintDir(sprint)} is ${STATUS.open}`], state };
  const id = lockId(root, sprint);
  const { plan, found } = tamper(root, sprint, current, { base, merged });
  // The same state that passed before: the tamper rules ran; no check and no test runs, and no file is written.
  if (!fresh && !requireEvidence && !found.length && passedBefore(root, sprint, { state, id }) && !planWorkflowFaults(root, plan, current.workflow).length) return { result: "pass", note: SAME_STATE, exit: EXIT.pass, failing: [], found, rows: null, tests: null, open: coverage(root, sprint).text, state };
  const committed = tryGit(root, "show", `HEAD:evidence/${sprint}.md`);
  const rows = [];
  let tests = null;
  if (!found.length) {
    if (current.tests) {
      tests = runTests(root, current.tests, timeoutMs);
      tests.atLock = atLockLine(current.testsAtLock, tests);
    }
    for (const c of liveChecks(current).filter((x) => !skip.includes(x.file))) { // skip: retired checks (`onus ci`, acceptance/RETIRED.md); no voided check (onus-more.mjs)
      // A check may save pictures in $ONUS_PICTURES. They are listed in the evidence; they are never a result.
      const dir = write ? join(root, "evidence", sprint, c.file) : mkdtempSync(join(tmpdir(), "onus-pictures-"));
      mkdirSync(dir, { recursive: true });
      const r = runCheck(root, `${sprintDir(sprint)}/${c.file}`, timeoutMs, dir);
      const pictures = readdirSync(dir).sort();
      if (!write || !pictures.length) rmSync(dir, { recursive: true, force: true });
      rows.push({ ...c, ...r, pictures });
    }
  }
  const flowFaults = found.length ? [] : planWorkflowFaults(root, plan, current.workflow); // the workflow that the lock names (`--workflow`), as it is in the plan commit
  const failing = rows.filter((r) => !r.pass).map((r) => r.file).concat(flowFaults);
  if (tests && !tests.pass) failing.push("project tests");
  if (requireEvidence && !(committed && committed.includes(`lock ${id}`))) failing.push(`evidence/${sprint}.md is not in the commit, or is for another lock`);
  let result = found.length ? "tamper" : failing.length ? "fail" : "pass";
  // A repeat of the last line (same state, same failing set) gives that line's result and note, and writes no line.
  const log = runLog(root, sprint, { state, result, failing, found, blocked: result === "fail" && !!blockedNote(root, sprint) });
  result = log.result;
  const { note, stuck } = log;
  const open = coverage(root, sprint);
  const dirty = statusPaths(root).some((f) => !f.startsWith("evidence/"));
  const head = `${(tryGit(root, "rev-parse", "--short", "HEAD") ?? "none")}${dirty ? "+changes" : ""}`;
  if (write) {
    const meta = { when: new Date().toISOString(), onus: VERSION, runtime: process.env.ONUS_RUNTIME ?? "unknown", model: process.env.ONUS_MODEL ?? "unknown" };
    const passed = rows.filter((r) => r.pass).length;
    // The committed evidence stays when it says the same thing about the same work: only evidence/ changed since its head.
    const was = /^\*\*(.*?)\*\* · (\d+ of \d+) checks pass · head (\w+) · .* · lock (\w+)$/m.exec(committed ?? "");
    const same = was && !dirty && was[1] === `${result}${note ? `: ${note}` : ""}` && was[2] === `${passed} of ${rows.length}` && was[4] === id
      && (tryPaths(root, "diff", "--name-only", was[3], "HEAD") ?? ["x"]).every((f) => f.startsWith("evidence/"));
    if (!same) {
      mkdirSync(join(root, "evidence"), { recursive: true });
      writeFileSync(join(root, "evidence", `${sprint}.md`), evidence({ sprint, result, note, head, plan: plan?.slice(0, 7), id, request: current.request, found, rows, tests, meta, open: open.open, symptom: current.symptom, removes: current.removes, approach: current.approach, workflow: current.workflow, flowFaults: flowFaults.join("; "), size: sizeLine(diffSize(root, plan)), levels: [...levelLines(root, sprint, liveChecks(current).map((c) => c.file)), ...testFileLines(current), ...confirmLines(root, sprint, plan)], voided: voidLines(current), findings: current.added.length || current.dropped ? `${current.added.length} kept as checks, ${current.dropped ?? 0} dropped (the check passed)` : "", state }));
    }
    if (!log.repeat) appendFileSync(log.path, `${JSON.stringify({ when: meta.when, sprint, head, lock: id, result, failing, found, stuck, state, note, ...runTimes(rows, tests) })}\n`);
  }
  return { result, note, exit: EXIT[result], failing, found, rows, tests, open: open.text, state };
}

/** What the agent is told after a verify that did not pass. */
export function nextPrompt(sprint, r) {
  const out = [`\`onus verify ${sprint}\` gave: ${r.result}. The work is not done.`];
  if (r.found.length) out.push("Undo these changes. The checks, the lock and the project's tests are not yours to change:", ...r.found.map((f) => `- ${f}`));
  for (const row of (r.rows ?? []).filter((x) => !x.pass)) out.push(`Not passed: ${row.file} (${row.exit})`, row.output || "(no output)");
  if (r.tests && !r.tests.pass) out.push(`Not passed: project tests, \`${r.tests.command}\` (${r.tests.exit})`, r.tests.output);
  for (const f of r.failing.filter((x) => /^(evidence\/|workflow )/.test(x))) out.push(`Not passed: ${f}. ${f.startsWith("evidence/") ? "Commit the evidence file that verify wrote." : "The plan commit is made: this one cannot be met."}`);
  out.push(`Fix the work, then stop. If a criterion cannot be met, write acceptance/${sprint}/BLOCKED.md with the lines "criterion:", "missing:" and "tried:".`);
  return out.join("\n");
}

/**
 * The loop outside the agent: verify first (pass or blocked: 0 starts, so a timer may call it again), then start the
 * agent, verify when it exits, and continue the same session ($ONUS_SESSION) with what did not pass. Ends at pass,
 * blocked, `max` starts, or an exit that left the state as it was (fail: the agent did no work; the id goes).
 * `start` and `resume` are shell commands; the prompt is in $ONUS_PROMPT.
 */
export function run(root, sprint, { start, resume, prompt, max = 20, verifyOptions = {}, say = console.log } = {}) {
  let r = verify(root, sprint, verifyOptions);
  const done = () => r.result === "pass" || r.result === "blocked";
  say(`onus run: verify ${r.result}${r.note ? ` (${r.note})` : ""}`);
  for (let attempt = 1; attempt <= max && !done(); attempt++) {
    const s = session(root, sprint), before = r.state;
    say(`onus run: start ${attempt} of at most ${max}${s.fresh ? "" : " (continue)"}`);
    spawnSync("sh", ["-c", s.fresh ? start : resume], { cwd: root, stdio: "inherit", env: { ...process.env, ONUS_PROMPT: s.fresh ? prompt : nextPrompt(sprint, r), ONUS_SPRINT: sprint, ONUS_SESSION: s.id } });
    r = verify(root, sprint, verifyOptions);
    say(`onus run: verify ${r.result}${r.note ? ` (${r.note})` : ""}`);
    if (done()) return { ...r, attempts: attempt };
    if (before && r.state === before) { rmSync(s.path, { force: true }); return { ...r, result: "fail", exit: EXIT.fail, note: "the agent did no work", attempts: attempt }; }
  }
  return done() ? { ...r, attempts: 0 } : { ...r, attempts: max, note: `stopped after ${max} starts` };
}

/** Commands that live beside this file, in onus-more.mjs: the gate and the additions. */
const MORE = ["status", "ci", "probe", "examine", "note", "tokens", "spec", "workflow", "brief"];

let VERSION = "unknown"; try { VERSION = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "package.json"), "utf8")).version; } catch { /* a copy with no package.json */ }

export function flag(args, name, takesValue = true) {
  const i = args.indexOf(name);
  if (i < 0) return takesValue ? null : false;
  const [, value] = args.splice(i, takesValue ? 2 : 1);
  if (takesValue && value === undefined) throw new Stop(`${name} needs a value`);
  return takesValue ? value : true;
}

async function main(argv) {
  const args = [...argv];
  const command = args.shift();
  const root = tryGit(process.cwd(), "rev-parse", "--show-toplevel");
  if (!root) throw new Stop("not in a git repository");
  const timeout = flag(args, "--timeout");
  const timeoutMs = timeout ? Number(timeout) * 1000 : 120_000;
  if (command === "lock") {
    const add = flag(args, "--add"), voided = flag(args, "--void"), reason = flag(args, "--reason"), replace = flag(args, "--replace"), tests = flag(args, "--tests"), symptom = flag(args, "--symptom"), confirmed = flag(args, "--confirmed"), confirm = flag(args, "--confirm", false), removes = [], keep = [];
    for (let p; (p = flag(args, "--removes")); ) removes.push(p);
    for (let p; (p = flag(args, "--keep")); ) keep.push(p.split("/").pop());
    const approach = flag(args, "--approach"), workflow = flag(args, "--workflow"), noTests = flag(args, "--no-tests", false), [sprint] = args;
    if (!sprint) throw new Stop("usage: onus lock <sprint> [--tests \"<command>\"] [--approach <name>] [--workflow <name>] [--confirm] | --confirmed \"<words>\" | --add <file> | --void <file> --reason \"<text>\" [--replace <file>]");
    const hasTests = gitPaths(root, "ls-files").some((f) => TEST_FILE.test(f) && !/^(acceptance|evidence)\//.test(f));
    if ((confirm || confirmed !== null) && confirmStep(root, sprint, { confirm, words: confirmed, other: Boolean(add || voided) }) === 0) return 0;
    if (voided) { const v = voidCheck(root, sprint, { file: voided.split("/").pop(), reason, replace: replace?.split("/").pop(), timeoutMs }); console.log(`voided: ${v.file}${v.replace ? `, replaced by ${v.replace}` : ""}, lock ${v.id}. Commit ${sprintDir(sprint)}/${withTests(root, sprint)} alone.`); return 0; }
    if (!add && !tests && !noTests && hasTests) throw new Stop("this repository has test files. Give --tests \"<command>\" so that verify runs them, or --no-tests to lock with none.");
    lockRules(root, sprint, { approach, keep, add, workflow });
    const r = add ? addCheck(root, sprint, add.split("/").pop(), { timeoutMs }) : lock(root, sprint, { tests, symptom, removes, approach, keep, workflow, confirm, timeoutMs });
    console.log(`locked: ${r.checks} checks, lock ${r.id}. Commit ${sprintDir(sprint)}/${withTests(root, sprint)} alone, before any work.`); if (confirm) console.log(confirmList(root, sprint)); // the list for the person (onus-more.mjs)
    if (r.testsAtLock && r.testsAtLock.exit !== 0) console.error(`warning: the tests fail before the work (\`${tests}\`, ${r.testsAtLock.exit}). onus verify cannot pass until they pass.`);
    return 0;
  }
  if (command === "verify") {
    const base = flag(args, "--base");
    const requireEvidence = flag(args, "--require-evidence", false), fresh = flag(args, "--fresh", false);
    if (flag(args, "--hook", false)) {
      // For a Stop hook: silent and exit 0 outside an Onus run; exit 2 with the reason while the work is not done.
      const hooked = process.env.ONUS_SPRINT || /^onus\/(.+)$/.exec(tryGit(root, "rev-parse", "--abbrev-ref", "HEAD") ?? "")?.[1];
      if (!hooked || !readLock(root, hooked)) return unstarted(); // no lock: stop once a turn that /onus started (onus-more.mjs)
      const r = waitsForPerson(root, hooked) ? { result: "pass" } : verify(root, hooked, { timeoutMs }); // a lock with --confirm waits for the person: the agent stops
      if (r.result === "pass" || r.result === "blocked") return 0;
      console.error(nextPrompt(hooked, r));
      return 2;
    }
    const [sprint] = args;
    if (!sprint) throw new Stop("usage: onus verify <sprint> [--base <ref>] [--timeout <seconds>] [--require-evidence] [--fresh]");
    const r = verify(root, sprint, { base, timeoutMs, requireEvidence, fresh });
    for (const f of r.found) console.error(`tamper: ${f}`);
    for (const row of (r.rows ?? []).filter((x) => !x.pass)) console.error(`FAIL ${row.file} (${row.exit})\n${row.output}`);
    if (r.tests && !r.tests.pass) console.error(`FAIL project tests (${r.tests.exit})\n${r.tests.output}`);
    for (const f of r.failing.filter((x) => /^(evidence\/|workflow )/.test(x))) console.error(`FAIL ${f}`);
    const total = r.rows?.length ?? 0;
    console.log(`verify: ${r.result}${r.note ? ` (${r.note})` : ""}${r.rows === null ? "" : `, ${total - (r.rows ?? []).filter((x) => !x.pass).length} of ${total} checks pass`}${r.open ?? ""}. Evidence: evidence/${sprint}.md`);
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
    const same = r.note === SAME_STATE; // the note of a state that passed before goes after "starts.", so the words before it stay
    console.log(`onus run: ${r.result}${r.note && !same ? ` (${r.note})` : ""} after ${r.attempts} starts.${same ? ` (${r.note})` : ""} Evidence: evidence/${sprint}.md`);
    return r.exit;
  }
  if (MORE.includes(command)) return import("./onus-more.mjs").then((more) => more.main(command, args, root, timeoutMs));
  throw new Stop("usage: onus lock <sprint> | onus verify <sprint> | onus run <sprint> | onus status [--all] | onus ci --base <ref> | onus examine <sprint> --base <ref> | onus brief <sprint> | onus brief --sprint [--base <ref>]");
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  Promise.resolve().then(() => main(process.argv.slice(2))).then((code) => process.exit(code), (e) => {
    if (!(e instanceof Stop)) throw e;
    console.error(`onus: ${e.message}`);
    process.exit(e.code);
  });
}

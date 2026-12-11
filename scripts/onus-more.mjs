// Onus, beside the core: the gate of a pull request and the additions.
// scripts/onus.mjs hands the command line to `main` here. `onus examine`, `onus tokens` and `onus brief` are in
// onus-lead.mjs: `main` loads that file only for these commands.
//
//   onus ci --base <ref> [--memory <dir>] [--require-sprint] [--setup "<command>"]   verify each sprint the pull request touches, with no check on a line of acceptance/RETIRED.md (a check file, or a whole sprint); the memory keeps each lock it saw; the setup runs in each clean copy (onus-probe.mjs)
//   onus probe <sprint> | --base <ref> [--setup "<command>"] [--blocks]  the files (and with --blocks the paragraphs) of the work that no check depends on (onus-probe.mjs); exit 0
//   onus lock <sprint> --confirm | --confirmed "<words>"      the person sees the list of the checks one time and agrees, before the plan commit; verify and ci read the confirmation at the plan commit
//   onus spec                                                  check acceptance/SPEC.md, the spec survey's result
//   onus lock <sprint> --workflow <name>                      the rules of a project's own workflow in a lock (the fallback no-fit); verify reads them at the plan commit
//   onus workflow <file>                                       check a workflow file (five parts) or an approach file (five parts, and its `Uses` line)
//   onus note <file>                                           check a sprint note: its length, its parts, its evidence
import { spawnSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { EXIT, NO_PROGRESS, Stop, flag, git, gitPaths, isTest, lines, runCheck, sprintDir, tail, tryGit, tryPaths, verify } from "./onus.mjs";
/** The paths that `git status` names (changed, staged, not tracked), both paths of a move; none when git fails. */
export function statusPaths(root) {
  const rows = tryPaths(root, "status", "--porcelain") ?? [];
  const found = [];
  for (let i = 0; i < rows.length; i++) {
    found.push(rows[i].slice(3));
    if (/[RC]/.test(rows[i].slice(0, 2))) found.push(rows[++i]);
  }
  return found.filter(Boolean);
}
/**
 * A path as a diff header gives it (`+++ b/<path>`), as it is. With core.quotePath=false git still quotes a name
 * with a double quote, a backslash or a control character, C style ("a\"b", octal bytes such as \342\212\227).
 */
export function unquote(name) {
  if (!name.startsWith('"')) return name.replace(/\t$/, "");
  const bytes = [];
  const C = { a: 7, b: 8, t: 9, n: 10, v: 11, f: 12, r: 13 };
  for (let i = 1; i < name.length && name[i] !== '"'; i++) {
    if (name[i] !== "\\") { bytes.push(...Buffer.from(name[i], "utf8")); continue; }
    const c = name[++i];
    if (/[0-7]/.test(c)) { bytes.push(parseInt(name.slice(i, i + 3), 8)); i += 2; }
    else bytes.push(C[c] ?? c.charCodeAt(0));
  }
  return Buffer.from(bytes).toString("utf8");
}
// The setup in each clean copy (`onus ci --setup`). A copy of onus.mjs and this file alone still runs `onus ci` with no setup.
const probe = await import("./onus-probe.mjs").catch((e) => { if (e.code === "ERR_MODULE_NOT_FOUND") return null; throw e; });
const NO_PROBE = "--setup needs scripts/onus-probe.mjs beside scripts/onus.mjs";

/**
 * The state of the work: the git tree id of the work tree as it is (each file that git does not ignore, tracked or
 * not), with no evidence/. It is made with a temporary index: the real index, HEAD and the work tree do not change.
 * Null when git cannot make it.
 */
export function workState(root) {
  const dir = mkdtempSync(join(tmpdir(), "onus-state-"));
  const env = { ...process.env, GIT_INDEX_FILE: join(dir, "index") };
  const run = (...args) => spawnSync("git", args, { cwd: root, encoding: "utf8", env });
  try {
    if (run("add", "-A", "--", ".", ":(exclude)evidence").status !== 0) return null;
    const r = run("write-tree");
    return r.status === 0 ? r.stdout.trim() : null;
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

/**
 * The run log of a sprint is in the git folder, where no commit takes it. A run on the state and the failing set of
 * the last line gives the result and the note of that line, and writes no line (`repeat`). An old line with no state
 * is a different state. Else a fail with a good BLOCKED.md is blocked, and a run that did not pass is blocked (no
 * progress) when the NO_PROGRESS - 1 lines before it have the same failing set.
 */
export function runLog(root, sprint, { state, result, failing, found, blocked }) {
  const path = resolve(root, git(root, "rev-parse", "--git-path", "onus-log.jsonl"));
  const before = existsSync(path) ? lines(readFileSync(path, "utf8")).map((l) => JSON.parse(l)).filter((l) => l.sprint === sprint) : [];
  const key = JSON.stringify([failing, found]);
  const last = before.at(-1);
  if (state && last?.state === state && JSON.stringify([last.failing, last.found]) === key) return { path, repeat: true, result: last.result, note: last.note ?? "", stuck: last.stuck ?? null };
  if (result === "pass") return { path, repeat: false, result, note: "", stuck: null };
  const same = before.slice(-(NO_PROGRESS - 1));
  if (result === "fail" && blocked) return { path, repeat: false, result: "blocked", note: "see BLOCKED.md", stuck: key };
  if (same.length === NO_PROGRESS - 1 && same.every((l) => l.stuck === key)) return { path, repeat: false, result: "blocked", note: "no progress", stuck: key };
  return { path, repeat: false, result, note: "", stuck: key };
}

/** The words of the verify line when a state that passed before runs nothing again. */
export const SAME_STATE = "this state passed before: no check or test ran again";

/**
 * The same state (`onus verify`, not `--fresh`, not `onus ci`): the last line of the sprint in the run log has this
 * state, this lock id and the result pass, and evidence/<sprint>.md is there with this state on its state line. Then
 * no check and no test runs again. The caller runs the tamper rules first, each time.
 */
export function passedBefore(root, sprint, { state, id }) {
  if (!state) return false;
  const path = resolve(root, git(root, "rev-parse", "--git-path", "onus-log.jsonl"));
  const last = existsSync(path) ? lines(readFileSync(path, "utf8")).map((l) => JSON.parse(l)).filter((l) => l.sprint === sprint).at(-1) : null;
  const ev = join(root, "evidence", `${sprint}.md`);
  return last?.state === state && last.lock === id && last.result === "pass" && existsSync(ev) && readFileSync(ev, "utf8").split("\n").includes(stateLine(state));
}

/** The line of the evidence with the state of the work (the git tree id, as in the run log). */
export const stateLine = (state) => `Work state (git tree): \`${state ?? "none"}\``;

/**
 * The session id of a sprint for `onus run` ($ONUS_SESSION): a UUID in `onus-session-<sprint>` of the git folder, where
 * no commit takes it. With no id there, one is made now (`fresh`: the start command); with one, the continue command.
 */
export function session(root, sprint) {
  const path = resolve(root, git(root, "rev-parse", "--git-path", `onus-session-${sprint}`));
  const id = existsSync(path) ? readFileSync(path, "utf8").trim() : "";
  if (id) return { path, id, fresh: false };
  const made = randomUUID();
  writeFileSync(path, `${made}\n`);
  return { path, id: made, fresh: true };
}

/**
 * Why `onus lock` refuses the run of a check (`runCheck`), or null. A check fails only when it ends by itself with an
 * exit code that is not 0: a timeout, a check that cannot start, a signal, and exit 0 with no output prove nothing.
 */
export function refusal(r) {
  if (r.exit === "timeout") return "timeout";
  if (r.exit === "error") return "cannot start";
  if (r.exit === "cwd") return r.output;
  if (typeof r.exit === "string" && r.exit.startsWith("SIG")) return "signal";
  return r.exit === "no result" ? "no output" : null;
}

/** For `onus lock` and `--add`: the run of the check `file`, or a Stop that names the file and the reason. No lock is made or changed. */
export function refuse(file, r) {
  const why = refusal(r);
  if (why) throw new Stop(`${file} is refused: ${why}. A check must end by itself, with an exit code (and output with exit 0).`);
  return r;
}

/** Run the project's test command, with the timeout of the checks: its exit and its last lines. */
export function runTests(root, command, timeoutMs) {
  const start = Date.now(), r = spawnSync("sh", ["-c", command], { cwd: root, encoding: "utf8", timeout: timeoutMs }), ms = Date.now() - start;
  const exit = r.error?.code === "ETIMEDOUT" ? "timeout" : r.status ?? r.signal ?? "error";
  return { command, exit, output: tail(`${r.stdout ?? ""}${r.stderr ?? ""}`), pass: r.status === 0 && !r.error, ms };
}

/**
 * The times of one verify for its run log line: `ms.checks` (check file -> milliseconds) and `ms.tests` (the test
 * command; a tamper runs neither, so its checks are {}. An old line has no `ms`; each reader takes it as it is.
 */
export function runTimes(rows, tests) {
  return { ms: { checks: Object.fromEntries(rows.map((r) => [r.file, r.ms])), ...(tests ? { tests: tests.ms } : {}) } };
}

const secs = (ms) => `${(ms / 1000).toFixed(1)} s`;

/**
 * The time lines of `onus tokens`, from the run log lines of a sprint: the count of runs and their seconds (each
 * run: its checks and its test command), then the three slowest checks by their mean time in a run. A line with no
 * times (an old line) counts as a run with no seconds.
 */
export function runTimeLines(runs) {
  const timed = runs.filter((r) => r.ms && typeof r.ms === "object");
  const each = timed.map((r) => Object.values(r.ms.checks ?? {}).reduce((t, ms) => t + ms, 0) + (r.ms.tests ?? 0));
  const all = each.reduce((t, ms) => t + ms, 0);
  const count = `Verify runs in the run log: ${runs.length}${timed.length === runs.length ? "" : `, ${timed.length} with times`}`;
  const by = new Map();
  for (const r of timed) for (const [file, ms] of Object.entries(r.ms.checks ?? {})) by.set(file, [...(by.get(file) ?? []), ms]);
  const slow = [...by].map(([file, t]) => [file, t.reduce((a, b) => a + b, 0) / t.length]).sort((a, b) => b[1] - a[1]).slice(0, 3);
  return [timed.length ? `${count}; ${secs(all)} in all (${each.map(secs).join(", ")})` : count,
    `Slowest checks (mean time in one verify): ${slow.length ? slow.map(([f, ms]) => `${f} ${secs(ms)}`).join(", ") : "none with times"}`];
}

/**
 * The evidence line under failing project tests that also failed at the lock (`testsAtLock`), or null. A lock with
 * no `testsAtLock` counts as one whose tests passed.
 */
export function atLockLine(atLock, tests) {
  if (!atLock || atLock.exit === 0 || tests.pass) return null;
  return `The tests failed at the lock too (${atLock.exit}); the output is ${atLock.output === tests.output ? "the same" : "not the same"}.`;
}

/**
 * The versions of a sprint's lock in the history: the plan commit (the commit that first added the lock), then each
 * later commit that changes the lock, oldest first. Each has the git blob id and the text of the lock there, or null
 * where the lock is not there.
 */
export function lockVersions(root, sprint) {
  const rel = `${sprintDir(sprint)}/LOCK.json`;
  const plan = lines(tryGit(root, "log", "--diff-filter=A", "--format=%H", "--", rel)).pop();
  if (!plan) return null;
  const later = lines(tryGit(root, "rev-list", "--reverse", "--topo-order", `${plan}..HEAD`, "--", rel));
  const versions = [plan, ...later].map((commit) => {
    const id = tryGit(root, "rev-parse", "--verify", "-q", `${commit}:${rel}`);
    return { commit, id, text: id ? tryGit(root, "cat-file", "blob", id) : null };
  });
  return { plan, rel, versions };
}

/** The plan commit of a sprint and the identity of its first lock. `--add` does not change them. */
function firstLock(root, sprint) {
  const chain = lockVersions(root, sprint);
  return chain ? { plan: chain.plan, rel: chain.rel, id: chain.versions[0].id } : null;
}

const fixedFields = (l) => JSON.stringify([l.request, l.tests, l.testsAtLock, l.checks, l.removes, l.approach, l.workflow, l.confirm]);

/**
 * The lock chain: each version of the lock (`lockVersions`), then `current` (the file in the work tree), must
 * continue the one before it. The fixed fields are the same, each entry of `files` stays with its hash, `added`
 * starts with the earlier `added`, `voids` starts with the earlier `voids` (`onus lock --void`), and `dropped` is not less. Returns null when the lock is in no commit, else the
 * plan commit, the first lock and the faults.
 */
export function chainFaults(root, sprint, current) {
  const chain = lockVersions(root, sprint);
  if (!chain) return null;
  const found = [];
  const locks = [];
  for (const v of chain.versions) {
    let l = null;
    try { l = JSON.parse(v.text); } catch { /* not JSON: a fault below */ }
    if (l && typeof l === "object") locks.push(l);
    else found.push(`the lock is not there, or is not JSON, at ${v.commit.slice(0, 7)} (a commit after the plan commit)`);
  }
  const first = locks[0] ?? current;
  locks.push(current);
  for (let i = 1; i < locks.length; i++) {
    const [was, now] = [locks[i - 1], locks[i]];
    if (fixedFields(was) !== fixedFields(now)) found.push("the lock changed after the plan commit");
    for (const [f, hash] of Object.entries(was.files ?? {})) if (now.files?.[f] !== hash) found.push(`lock entry changed: ${f}`);
    const before = was.added ?? [];
    if (JSON.stringify((now.added ?? []).slice(0, before.length)) !== JSON.stringify(before)) found.push("lock added changed: it does not start with the added of an earlier version");
    if ((now.dropped ?? 0) < (was.dropped ?? 0)) found.push("lock dropped is less than in an earlier version");
    if (JSON.stringify(voidsOf(now).slice(0, voidsOf(was).length)) !== JSON.stringify(voidsOf(was))) found.push("lock voids changed: a void of an earlier version is removed or changed");
  }
  found.push(...confirmFaults(root, sprint, chain.plan, first)); // a lock made with `--confirm`: the plan commit holds the confirmation
  return { plan: chain.plan, first, found: [...new Set(found)] };
}

/** The memory line of a sprint whose memory holds the id of a lock that is no version of its lock. */
export const FOREIGN_LOCK = "the memory holds a lock that is not in the history";

/**
 * The gate memory of a sprint: each file `<sprint>.<id>` in `memory` must name the blob id of a version of the lock.
 * Returns true when one does not.
 */
function foreignLock(memory, sprint, chain) {
  if (!existsSync(memory)) return false;
  const known = new Set((chain?.versions ?? []).map((v) => v.id).filter(Boolean));
  return readdirSync(memory).some((f) => f.startsWith(`${sprint}.`) && /^[0-9a-f]{40,64}$/.test(f.slice(sprint.length + 1)) && !known.has(f.slice(sprint.length + 1)));
}

/**
 * Guarantee 1, proved again: each check of the first lock, run in a clean copy of the plan commit, must fail there,
 * and so must each replacement of a void (`onus lock --void --replace`); a voided check does not run.
 * The setup (`onus ci --setup`, onus-probe.mjs) runs in the copy first; when it fails, no check runs and `setup` names the copy.
 */
function provePlan(root, sprint, first, timeoutMs, setup = null, skip = []) {
  // The real path: a line that names the copy gives the path that `pwd` gives there (macOS: /var is a link).
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "onus-plan-")));
  try {
    git(root, "worktree", "add", "--detach", "--force", dir, first.plan);
    const fault = setup ? (probe ? probe.setupFault(dir, root, setup, timeoutMs) : NO_PROBE) : null;
    if (fault) return { faults: [], refused: [], setup: fault };
    const { checks, approach } = JSON.parse(git(root, "show", `${first.plan}:${first.rel}`));
    // A kept check (`lock --keep`) is the one that must pass there; each other check must fail there. A run that
    // `refusal` names proves nothing, kept or not: it is not tamper and not a proof, and the sprint is fail.
    // A voided check (`lock --void`) runs here neither. Each replacement must fail here too, with the sprint folder as the work tree has it.
    const head = JSON.parse(readFileSync(join(root, first.rel), "utf8")), voided = voidsOf(head).map((v) => v.file);
    const runs = checks.filter((c) => !skip.includes(c.file) && !voided.includes(c.file)).map((c) => ({ ...c, run: runCheck(dir, `${sprintDir(sprint)}/${c.file}`, timeoutMs) }));
    const replacements = voidsOf(head).map((v) => v.replace).filter((f) => f && !skip.includes(f) && !voided.includes(f));
    if (replacements.length) sprintAsWorkTree(root, dir, sprint, voidsOf(head).filter((v) => replacements.includes(v.replace)).flatMap((v) => Object.keys(v.testFiles ?? {})));
    runs.push(...replacements.map((file) => ({ file, replacement: true, run: runCheck(dir, `${sprintDir(sprint)}/${file}`, timeoutMs) })));
    const refused = runs.filter((c) => refusal(c.run)).map((c) => `${REFUSED_AT_PLAN}: ${c.file} (${refusal(c.run)})`);
    const wrong = runs.filter((c) => !refusal(c.run) && c.run.pass !== Boolean(c.keep));
    return { faults: [...keepFaults(approach, checks.map((c) => c.file), checks.filter((c) => c.keep).map((c) => c.file)), ...wrong.map((c) => (c.keep ? `a kept check fails at the plan commit: ${c.file}` : `${c.replacement ? "a replacement " : ""}passes at the plan commit: ${c.file}`))], refused, setup: null };
  } finally {
    tryGit(root, "worktree", "remove", "--force", dir);
    rmSync(dir, { recursive: true, force: true });
  }
}

/** The words of the line of `onus ci` for a check whose run in the copy of the plan commit proves nothing. */
export const REFUSED_AT_PLAN = "proves nothing at the plan commit";

/** The approach whose behaviour checks pass before the work. No other approach takes `--keep`. */
export const KEEP_APPROACH = "refactor";

/**
 * The faults of the kept checks of a lock (`onus lock --keep <file>`). `checks` and `kept` are file names. A kept
 * check passes at the plan commit, so it proves nothing by a fail: only a refactor has them, each is a check of
 * the sprint, and one check must still fail before the work (guarantee 1).
 */
export function keepFaults(approach, checks, kept) {
  if (!kept.length) return [];
  const faults = approach === KEEP_APPROACH ? [] : [`--keep is for the approach ${KEEP_APPROACH} only (this lock: ${approach ?? "no approach"}). A check must fail before the work.`];
  for (const f of kept) if (!checks.includes(f)) faults.push(`--keep ${f}: not a check of the sprint`);
  if (checks.every((f) => kept.includes(f))) faults.push("each check is kept. One check must fail before the work.");
  return faults;
}

/** `onus lock <sprint> --keep <file>`: stop before the lock when a rule of the kept checks does not hold. */
export function keepRules(root, sprint, { approach = null, keep = [], add = null } = {}) {
  if (add) throw new Stop("--keep is for the first lock. A check that --add brings must fail now.");
  const dir = join(root, sprintDir(sprint));
  const checks = existsSync(dir) ? readdirSync(dir).filter((f) => /^\d+-/.test(f)) : [];
  const faults = keepFaults(approach, checks, keep);
  if (faults.length) throw new Stop(faults.join("\n"));
}

/** The file of a project's own workflow. `onus lock --workflow <name>` names it when no workflow fits (the fallback no-fit). */
export const workflowPath = (name) => `.onus/workflows/${name}.md`;

/** The faults of a project's own workflow that a lock names: those of `onus workflow`, and a copy of TEMPLATE.md with nothing filled in. */
export function ownWorkflowFaults(text) {
  return [...workflowFaults(text), ...(/^# Workflow: <name>\s*$/m.test(text) ? ["it is still the template: give it a name and fill its five parts"] : [])];
}

/** `onus lock <sprint> --workflow <name>`: stop before the lock when the file is not there, or when `onus workflow` refuses it. */
export function workflowRules(root, name, add = null) {
  if (add) throw new Stop("--workflow is for the first lock. The lock names its workflow one time.");
  if (!/^[\w-]+$/.test(name)) throw new Stop(`--workflow ${name}: give the name of the file, with no folder and no .md`);
  const file = join(root, workflowPath(name));
  if (!existsSync(file)) throw new Stop(`no ${workflowPath(name)}. Copy workflows/TEMPLATE.md there and fill its five parts; --workflow is for a project's own workflow.`);
  const faults = ownWorkflowFaults(readFileSync(file, "utf8"));
  if (faults.length) throw new Stop(`onus workflow refuses ${workflowPath(name)}:\n${faults.join("\n")}`);
}

/** The rules of `onus lock` that live beside the core: the kept checks, the named workflow and the levels. */
export function lockRules(root, sprint, { approach = null, keep = [], add = null, workflow = null } = {}) {
  if (keep.length) keepRules(root, sprint, { approach, keep, add });
  if (workflow) workflowRules(root, workflow, add);
  levelRules(root, sprint, add);
  testFileRules(root, sprint, add);
}

/** The three levels of a check: the three proofs of the author's brief. The level is a claim of the author, locked with the check. */
export const LEVELS = ["surface", "test", "structure"];
/** The lines of a check in which it states its level. */
export const LEVEL_LINES = 5;

/** The word that a check states as its level in its first lines (`// level: <level>`, or `# level: <level>`), or null. */
export function statedLevel(text) {
  for (const row of text.split("\n").slice(0, LEVEL_LINES)) {
    const m = /^\s*(?:#|\/\/|--|;)\s*level:\s*([\w-]*)/i.exec(row);
    if (m) return m[1].toLowerCase();
  }
  return null;
}

/**
 * Where and with what a check runs, from its first lines: `// cwd: <folder>` (a folder of the repository, relative to
 * its root) and `// env: NAME=value` (one line for each variable; `$ONUS_ROOT` in a value is the root). `fault`: the
 * cwd is not in the repository.
 */
export function checkPlace(root, file) {
  const place = { cwd: root, env: {}, fault: null };
  const rows = existsSync(join(root, file)) ? readFileSync(join(root, file), "utf8").split("\n").slice(0, LEVEL_LINES) : [];
  for (const row of rows) {
    const m = /^\s*(?:#|\/\/|--|;)\s*(cwd|env):\s*(.*?)\s*$/i.exec(row);
    if (!m) continue;
    const env = /^([A-Za-z_]\w*)=(.*)$/.exec(m[2]);
    if (m[1].toLowerCase() === "env") { if (env) place.env[env[1]] = env[2].replaceAll("$ONUS_ROOT", root); continue; }
    place.cwd = resolve(root, m[2]);
    if (place.cwd !== root && !place.cwd.startsWith(`${root}/`)) place.fault = `the cwd ${m[2]} is not in the repository`;
  }
  return place;
}

/** The word that a check file states as its level, or null. */
const levelWord = (path) => (existsSync(path) ? statedLevel(readFileSync(path, "utf8")) : null);
/** The level of a check file, or null when it states none or a word that is not a level. */
export const levelOf = (path) => { const w = levelWord(path); return LEVELS.includes(w) ? w : null; };

/**
 * `onus lock`: a lock states levels when any of its checks states a level (a level line, with a level or another
 * word). Then each new check must state one of the three levels: stop before the lock, with a line for each
 * check that does not. With `add`, the lock's checks and the new one decide; else the checks of the sprint. A
 * lock in which no check states a level is a lock of before this rule: it is taken as before, and stays valid.
 */
export function levelRules(root, sprint, add = null) {
  const dir = join(root, sprintDir(sprint));
  if (!existsSync(dir)) return;
  const lockFile = join(dir, "LOCK.json");
  if (!add && existsSync(lockFile)) return;
  const all = readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile() && /^\d+-/.test(e.name)).map((e) => e.name);
  const name = add?.split("/").pop();
  const locked = add && existsSync(lockFile) ? (({ checks = [], added = [] }) => [...checks, ...added].map((c) => c.file))(JSON.parse(readFileSync(lockFile, "utf8"))) : [];
  const fresh = add ? [name].filter((f) => all.includes(f)) : all;
  if (![...locked, ...fresh].some((f) => levelWord(join(dir, f)) !== null)) return;
  const faults = fresh.filter((f) => !levelOf(join(dir, f))).map((f) => {
    const w = levelWord(join(dir, f));
    return `${f} is refused: ${w === null ? "it states no level" : `"${w}" is not a level`}, and this lock states levels. In its first ${LEVEL_LINES} lines, a check states one level: "// level: surface", "test" or "structure" ("#" in a shell or Python check).`;
  });
  if (faults.length) throw new Stop(faults.join("\n"));
}

/**
 * The lines of the evidence next to the result line: the count of each level, as the author stated it, and a line
 * when each check is a `structure` check. When no check states a level (a lock of before the rule), a line says so.
 */
export function levelLines(root, sprint, files) {
  const levels = files.map((f) => levelOf(join(root, sprintDir(sprint), f)));
  if (!levels.some(Boolean)) return ["Levels: no level is stated by the checks (a lock of before the level rule)."];
  const none = levels.filter((l) => !l).length;
  const counts = LEVELS.map((l) => `${levels.filter((x) => x === l).length} ${l}`).join(", ");
  return [`Levels, stated by the author (no script sees if a check drives the real thing): ${counts}${none ? `; ${none} locked before the rule have none` : ""}.`,
    ...(levels.every((l) => l === "structure") ? ["Each check is a structure check: no check drives the real surface or runs a behaviour test."] : [])];
}

/**
 * For `onus verify`: the faults of the workflow that the lock names, read from the plan commit. The file must be
 * in that commit, and `onus workflow` must accept it as it is there: a file that the work brings or mends is late.
 */
export function planWorkflowFaults(root, plan, name) {
  if (!name) return [];
  const text = plan ? tryGit(root, "show", `${plan}:${workflowPath(name)}`) : null;
  if (text === null) return [`workflow ${name}: ${workflowPath(name)} is not in the plan commit`];
  return ownWorkflowFaults(text).map((f) => `workflow ${name}: the file of the plan commit: ${f}`);
}

/**
 * The work before the plan commit (`onus verify --base`): each file outside acceptance/ that differs from the common
 * commit with `base` to the commit before the plan commit. A file counts only when its content there is not its
 * content at `base` (an earlier sprint merged into the base as one commit). Nothing when the plan commit is in the base.
 * `named`: the test files that the first lock names (`namedPaths`); the lock holds their content, so they are not work.
 */
export function earlyWork(root, base, plan, named = []) {
  if (isAncestor(root, plan, base)) return [];
  const from = tryGit(root, "merge-base", base, plan);
  if (!from) return [`no common commit with ${base}`];
  const differs = new Set(gitPaths(root, "diff", "--name-only", base, `${plan}~1`));
  return gitPaths(root, "diff", "--name-only", from, `${plan}~1`).filter((f) => !f.startsWith("acceptance/") && differs.has(f) && !named.includes(f)).map((f) => `work before the plan commit: ${f}`);
}

/**
 * A test file deleted, or given a test mark, since the plan commit, when the change came from the base
 * (`onus verify --base`, `onus ci --base`): the base has the work tree's content for the file (a deleted file: the
 * base does not have it either), and the plan commit does not. Without a base, nothing came from it.
 */
export function fromBase(root, base, plan) {
  if (!base) return () => false;
  const blob = (ref, f) => tryGit(root, "rev-parse", "--verify", "-q", `${ref}:${f}`);
  return (f) => {
    const path = join(root, f);
    const head = existsSync(path) ? tryGit(root, "hash-object", "--", f) : null;
    return blob(base, f) === head && blob(plan, f) !== head;
  };
}

/**
 * The file of the retired checks. A check is retired only when its path is on a line `- acceptance/<sprint>/<file>:`,
 * or its sprint is on a line `- acceptance/<sprint>/:` (each locked check of the sprint).
 */
export const RETIRED = "acceptance/RETIRED.md";

/** The locked checks of a sprint that RETIRED.md in the work tree names: none when the file or the lock is not there. */
export function retiredChecks(root, sprint) {
  const file = join(root, RETIRED);
  const lockFile = join(root, sprintDir(sprint), "LOCK.json");
  if (!existsSync(file) || !existsSync(lockFile)) return [];
  const { checks = [], added = [] } = JSON.parse(readFileSync(lockFile, "utf8"));
  const locked = [...checks, ...added].map((c) => c.file);
  const prefix = `- ${sprintDir(sprint)}/`;
  const rests = readFileSync(file, "utf8").split("\n").filter((l) => l.startsWith(prefix)).map((l) => l.slice(prefix.length));
  if (rests.some((rest) => rest.startsWith(":"))) return locked; // the sprint line: `- acceptance/<sprint>/: <reason>`
  return rests.filter((rest) => /^[^\s/:]+:/.test(rest)).map((rest) => rest.slice(0, rest.indexOf(":"))).filter((f) => locked.includes(f));
}

/** The files that the diff from the common commit with `base` changes, and the sprints they touch (`onus ci`, `onus probe --base`). */
export function touched(root, base) {
  const from = tryGit(root, "merge-base", base, "HEAD");
  if (!from) throw new Stop(`no common commit with ${base}`);
  const changed = gitPaths(root, "diff", "--name-only", from, "HEAD");
  const names = changed.map((f) => /^acceptance\/([^/]+)\/|^evidence\/([^/]+)\.md$/.exec(f)).filter(Boolean).map((m) => m[1] ?? m[2]);
  return { changed, sprints: [...new Set(names)].sort() };
}

/**
 * The gate of a pull request, run at its head: verify each sprint that the
 * diff from `base` touches, with the evidence required, and prove its plan commit. `memory` is a folder
 * that CI keeps between runs: it holds each sprint's first lock, so a plan
 * commit that is made again by rewritten history is tamper, and the id of each lock that a run that was not tamper
 * saw (`<sprint>.<id>`), which must be a version of the lock in the history.
 */
export function ci(root, { base, memory = null, requireSprint = false, setup = null, timeoutMs = 120_000, say = console.log } = {}) {
  const { changed, sprints } = touched(root, base);
  const results = sprints.map((sprint) => {
    const note = memory ? join(memory, sprint) : null;
    const first = firstLock(root, sprint);
    const forged = note && existsSync(note) && readFileSync(note, "utf8").trim() !== first?.id;
    if (note && first && !existsSync(note)) { mkdirSync(memory, { recursive: true }); writeFileSync(note, `${first.id}\n`); }
    // Each lock id that the memory holds for the sprint must be a version of the lock in this history.
    const chain = memory ? lockVersions(root, sprint) : null;
    const foreign = memory ? foreignLock(memory, sprint, chain) : false;
    // The base goes to verify only for a pull request that touches one sprint: with two or more, the work of one is before the plan commit of the next.
    // A retired check (acceptance/RETIRED.md) runs at no step: not at the head, not in the plan proof. It is not a failure.
    const skip = retiredChecks(root, sprint);
    // A test file deleted or marked since the plan commit, as the base has it, came from the base: that rule uses the base for each sprint (`merged`).
    const r = verify(root, sprint, { base: sprints.length === 1 ? base : null, merged: base, timeoutMs, requireEvidence: true, write: false, fresh: true, skip }); // onus ci runs all, always: a log in the git folder decides nothing here
    const proof = first && r.result !== "tamper" ? provePlan(root, sprint, first, timeoutMs, setup, skip) : { faults: [], refused: [], setup: null };
    const early = proof.faults;
    // A setup that fails, or a check whose run `refusal` names, proves nothing about the plan commit: fail, not tamper.
    let result = forged || foreign || early.length ? "tamper" : proof.setup || proof.refused.length ? "fail" : r.result;
    // The changed test files (onus-probe.mjs): for a sprint that passes, whose lock has a test command whose tests
    // passed at the lock (no testsAtLock: passed), a test file of the plan commit that the work changed must fail before the work.
    const planLock = first && result === "pass" && probe ? JSON.parse(git(root, "show", `${first.plan}:${first.rel}`)) : null;
    const tested = planLock?.tests && (planLock.testsAtLock?.exit ?? 0) === 0 ? probe.changedTests(root, { plan: first.plan, tests: planLock.tests, isTest, setup, timeoutMs }) : { tamper: [], notes: [], setup: null };
    if (tested.tamper.length) result = "tamper";
    else if (tested.setup) result = "fail";
    // A run that is not tamper keeps the id of the lock at the head: `<memory>/<sprint>.<id>`, an empty file.
    const head = chain && result !== "tamper" ? tryGit(root, "rev-parse", "--verify", "-q", `HEAD:${chain.rel}`) : null;
    if (head) { mkdirSync(memory, { recursive: true }); writeFileSync(join(memory, `${sprint}.${head}`), ""); }
    say(`ci: ${sprint}: ${result}${forged ? " (the first lock is not the one of the first run)" : ""}`);
    if (skip.length) say(`  retired, not run (${RETIRED}): ${skip.map((f) => `${sprintDir(sprint)}/${f}`).join(", ")}`);
    for (const line of [...r.found, ...early, ...(foreign ? [FOREIGN_LOCK] : []), ...tested.tamper].map((f) => `tamper: ${f}`).concat(r.failing.map((f) => `FAIL ${f}`), [proof.setup, ...proof.refused, tested.setup].filter(Boolean).map((f) => `FAIL ${f}`), tested.notes)) say(`  ${line}`);
    return result;
  });
  // A sprint note that the pull request changes must be a good note.
  for (const f of changed.filter((c) => /^notes\/[^/]+\.md$/.test(c) && existsSync(join(root, c)))) {
    const text = readFileSync(join(root, f), "utf8");
    if (!NOTE_PARTS.some((l) => text.includes(`**${l}`))) continue; // a file in notes/ that is not a sprint note
    const faults = noteFaults(root, text);
    say(`ci: ${f}: ${faults.length ? "fail" : "pass"}`);
    for (const line of faults) say(`  FAIL ${line}`);
    if (faults.length) results.push("fail");
  }
  // With --require-sprint, a pull request that changes more than documents must bring a sprint.
  if (requireSprint && !sprints.length && !changed.every((f) => /\.md$|^docs\//.test(f))) results.push("fail");
  const result = ["tamper", "fail", "blocked"].find((x) => results.includes(x)) ?? "pass";
  return { result, exit: EXIT[result], sprints };
}

const count = (text) => text.trimEnd().split("\n").length;
/** Faults in the order of parts: `at` gives the line index of each label, or -1. */
function partFaults(labels, at, optional = []) {
  const faults = labels.filter((l, i) => at[i] < 0 && !optional.includes(l)).map((l) => `no part ${l}`);
  const there = labels.filter((_, i) => at[i] >= 0);
  const wrong = there.find((l, i) => i > 0 && at[labels.indexOf(l)] < at[labels.indexOf(there[i - 1])]);
  if (wrong) faults.push(`the parts are not in order: ${wrong} is before ${there[there.indexOf(wrong) - 1]}`);
  return faults;
}

export const NOTE_PARTS = ["Adds", "Why this shape", "Ideas", "Choices", "Try it", "Evidence", "Not done", "Protected files"];

/** The faults of a sprint note (`notes/<name>.md`, the body of the sprint's one PR). Empty when it is good. */
export function noteFaults(root, text) {
  const rows = text.split("\n");
  const at = NOTE_PARTS.map((l) => rows.findIndex((r) => r.startsWith(`**${l}`)));
  const faults = partFaults(NOTE_PARTS, at, ["Protected files"]);
  if (count(text) > 40) faults.unshift(`${count(text)} lines: a note is 40 lines at most`);
  const start = at[NOTE_PARTS.indexOf("Ideas")];
  if (start >= 0) {
    const end = Math.min(...at.filter((i) => i > start), rows.length);
    const ideas = rows.slice(start + 1, end).filter((r) => r.startsWith("- ")).length;
    if (ideas > 3) faults.push(`${ideas} ideas: 3 at most`);
  }
  for (const f of new Set(text.match(/evidence\/[\w.-]+\.md/g) ?? [])) if (!existsSync(join(root, f))) faults.push(`${f} is not in the repository`);
  return faults;
}

const SPEC_PARTS = ["Direction", "Core problems", "Non-goals", "Done looks like", "Areas"];
const STATES = ["decided", "left to the model", "later"];

/** The faults of `acceptance/SPEC.md`: its length, its five parts, a state for each area, a check file for each scene. */
export function specFaults(root, text) {
  const rows = text.split("\n");
  const at = SPEC_PARTS.map((l) => rows.findIndex((r) => r.trim().toLowerCase() === `## ${l.toLowerCase()}`));
  const faults = partFaults(SPEC_PARTS, at);
  if (count(text) > 50) faults.unshift(`${count(text)} lines: a spec is 50 lines at most`);
  const table = at[4] < 0 ? [] : rows.slice(at[4] + 1).filter((r) => r.startsWith("|")).map((r) => r.split("|").slice(1, -1).map((c) => c.trim())).filter((c) => !/^-+$/.test(c[0]) && !/^area$/i.test(c[0]));
  for (const [area, state = "", third = ""] of table) {
    if (!state) faults.push(`area ${area}: no state (decided, left to the model, or later)`);
    else if (!STATES.includes(state.toLowerCase())) faults.push(`area ${area}: the state \`${state}\` is not decided, left to the model or later`);
    else if (state.toLowerCase() === "later" && !third) faults.push(`area ${area}: later names no sprint`);
  }
  if (at[4] >= 0 && table.length < 10) faults.push(`${table.length} areas in the table: each of the 10 areas needs a row`);
  for (const f of new Set(text.match(/acceptance\/[\w.-]+\/\d+-[\w.-]+/g) ?? [])) if (!existsSync(join(root, f))) faults.push(`${f} is not there: each scene names a check that exists`);
  return faults;
}

const WORKFLOW_PARTS = ["When", "Proof", "Steps", "Note", "Reply"];

/** The faults of a workflow file (`skills/lead/workflows/<name>.md`, or a project's `.onus/workflows/<name>.md`). */
export function workflowFaults(text) {
  const rows = text.split("\n");
  const at = WORKFLOW_PARTS.map((l) => rows.findIndex((r) => r.trim() === `## ${l}`));
  const faults = partFaults(WORKFLOW_PARTS, at);
  if (count(text) > 40) faults.unshift(`${count(text)} lines: a workflow is 40 lines at most`);
  const part = (i) => (at[i] < 0 ? "" : rows.slice(at[i] + 1, Math.min(...at.filter((x) => x > at[i]), rows.length)).join("\n"));
  if (at[1] >= 0 && !/\bfails?\b/i.test(part(1))) faults.push("Proof does not say when a check must fail");
  if (at[2] >= 0 && !/^\s*\d+[.)]\s/m.test(part(2))) faults.push("Steps has no numbered step");
  // Reply: the lines of the final report in the chat. Each line of text counts, a wrapped one too.
  const reply = part(4).split("\n").filter((r) => r.trim());
  if (at[4] >= 0 && reply.length > 6) faults.push(`Reply has ${reply.length} lines: 6 at most`);
  if (at[4] >= 0 && !/\bresult\b/i.test(reply[0] ?? "")) faults.push("Reply does not start with the result: its first line names the result line of `onus verify`");
  return faults;
}

const APPROACH_PARTS = ["When", "Steps", "Proof", "Do not", "Source"];
/** A file is an approach when it is in an `approaches/` folder or its title says so. INDEX.md is not one. */
export const isApproach = (file, text) => (/(^|\/)approaches\/[^/]+\.md$/.test(file) && !/(^|\/)INDEX\.md$/.test(file)) || /^# Approach\b/m.test(text);

/** The faults of an approach file (`skills/lead/approaches/<name>.md`, or a project's `.onus/approaches/<name>.md`). */
export function approachFaults(text) {
  const rows = text.split("\n");
  const at = APPROACH_PARTS.map((l) => rows.findIndex((r) => r.trim() === `## ${l}`));
  const faults = partFaults(APPROACH_PARTS, at);
  if (count(text) > 60) faults.unshift(`${count(text)} lines: an approach is 60 lines at most`);
  const proof = at[2] < 0 ? "" : rows.slice(at[2] + 1, Math.min(...at.filter((x) => x > at[2]), rows.length)).join("\n");
  if (at[2] >= 0 && !/\bfail(s|ed)?\b/i.test(proof)) faults.push("Proof names no check that can fail");
  return faults;
}

const SHIPPED_APPROACHES = join(dirname(fileURLToPath(import.meta.url)), "..", "skills", "lead", "approaches");
/** The names on each `Uses:` line of an approach file; one array for each such line. */
const usesLines = (text) => text.split("\n").filter((r) => /^Uses:/.test(r)).map((r) => r.slice(5).split(",").map((n) => n.trim().replace(/^`|`$/g, "")).filter(Boolean));

/**
 * The faults of the `Uses` line of an approach file in the project `root`: one line at most, 2 names at most, each
 * name in an index (the project's `.onus/approaches/INDEX.md`, then the shipped one), and one level: a named
 * approach has no `Uses` line of its own. `shipped` is the folder of the shipped approaches.
 */
export function usesFaults(root, text, shipped = SHIPPED_APPROACHES) {
  const found = usesLines(text);
  if (!found.length) return [];
  const faults = found.length > 1 ? [`${found.length} Uses lines: one at most`] : [];
  const names = found[0];
  if (names.length > 2) faults.push(`Uses has ${names.length} names: 2 at most`);
  const dirs = [join(root, ".onus", "approaches"), shipped];
  const indexed = new Set(dirs.map((d) => join(d, "INDEX.md")).filter((f) => existsSync(f)).flatMap((f) => [...readFileSync(f, "utf8").matchAll(/^- `([^`]+)`:/gm)].map((m) => m[1])));
  for (const name of names) {
    if (!indexed.has(name)) { faults.push(`Uses names \`${name}\`, which is not in the approaches index`); continue; }
    const file = dirs.map((d) => join(d, `${name}.md`)).find((f) => existsSync(f));
    if (file && usesLines(readFileSync(file, "utf8")).length) faults.push(`Uses is one level at most: \`${name}\` has a Uses line of its own`);
  }
  return faults;
}

/** The lines of COVERAGE.md that say what no check proves: `- not covered: ...` and `- not verified: ...`. */
export function coverage(root, sprint) {
  const path = join(root, sprintDir(sprint), "COVERAGE.md");
  const open = existsSync(path) ? readFileSync(path, "utf8").split("\n").filter((l) => /^- not (covered|verified): /.test(l)) : [];
  const count = (mark) => open.filter((l) => l.startsWith(`- not ${mark}: `)).length;
  return { open, text: open.length ? `, ${count("covered")} not covered, ${count("verified")} not verified` : "" };
}

/**
 * The size of the work: lines added, lines removed and files changed from the plan commit to HEAD, with
 * acceptance/ and evidence/ not counted. A moved file is one file (-M); a binary file counts no lines. Null with
 * no plan commit. The size is a fact in the evidence: it changes no result.
 */
export function diffSize(root, plan) {
  const out = plan && tryGit(root, "diff", "--numstat", "-z", "-M", plan, "HEAD", "--", ".", ":(exclude)acceptance", ":(exclude)evidence");
  if (out === null || out === undefined) return null;
  const size = { added: 0, removed: 0, files: 0 };
  for (const { a, r } of numstat(out)) {
    size.added += Number(a) || 0;
    size.removed += Number(r) || 0;
    size.files++;
  }
  return size;
}
/**
 * The rows { a, r, path } of `git diff --numstat -z`: `<a>\t<r>\t<path>\0`, or for a move `<a>\t<r>\t\0<from>\0<to>\0`
 * (path: the new path). The paths are real, never quoted.
 */
export function numstat(out) {
  const rows = [];
  const parts = (out ?? "").split("\0");
  for (let i = 0; i < parts.length; i++) {
    const m = /^(-|\d+)\t(-|\d+)\t([\s\S]*)$/.exec(parts[i]);
    if (!m) continue;
    const path = m[3] || ((i += 2), parts[i]);
    rows.push({ a: m[1], r: m[2], path });
  }
  return rows;
}
/** The size line of the evidence, or null. */
export const sizeLine = (s) => s && `Size: ${s.added} lines added, ${s.removed} removed, ${s.files} files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)`;

/** The states of a request, as `onus status` gives them. */
export const STATUS = { open: "not locked", locked: "locked", verified: "verified", merged: "merged" };
const isAncestor = (root, a, b) => tryGit(root, "merge-base", "--is-ancestor", a, b) !== null;
const show = (root, rev, file) => tryGit(root, "show", `${rev}:${file}`);
/** The trunk of the repository: origin/HEAD, else main, else master, else null. */
function trunk(root) {
  const head = tryGit(root, "symbolic-ref", "-q", "--short", "refs/remotes/origin/HEAD");
  return [head, "main", "master"].find((b) => b && tryGit(root, "rev-parse", "-q", "--verify", `${b}^{commit}`)) ?? null;
}
/** The sprints with a LOCK.json in the tree of `rev`. */
const lockedIn = (root, rev) => (tryPaths(root, "ls-tree", "-r", "--name-only", rev, "--", "acceptance") ?? []).map((f) => /^acceptance\/([^/]+)\/LOCK\.json$/.exec(f)?.[1]).filter(Boolean);
/** The result line of an evidence file, with no `**`, up to the head part. Null when there is none. */
export function resultLine(text) {
  const m = /^\*\*(.*?)\*\* · (\d+ of \d+ checks pass) · (head \w+)/m.exec(text ?? "");
  return m ? `${m[1]} · ${m[2]} · ${m[3]}` : null;
}
/** The reason of a BLOCKED.md: its `missing:` text, else its `criterion:` text. */
export function blockedReason(text) {
  const field = (f) => new RegExp(`^${f}:[ \\t]*(\\S.*)$`, "im").exec(text ?? "")?.[1].trim();
  return field("missing") ?? field("criterion") ?? null;
}
/**
 * The state of the request `sprint` at the branch `ref`: `merged` when its head is in one of `into`; `verified` when
 * its evidence says pass and no commit after the evidence changed a file outside evidence/; `locked` with a LOCK.json;
 * else `not locked`.
 */
function requestState(root, sprint, ref, into) {
  if (into.some((b) => b && isAncestor(root, ref, b))) return STATUS.merged;
  if (show(root, ref, `${sprintDir(sprint)}/LOCK.json`) === null) return STATUS.open;
  const evidence = `evidence/${sprint}.md`;
  const at = tryGit(root, "log", "-1", "--format=%H", ref, "--", evidence);
  const later = at ? (tryPaths(root, "diff", "--name-only", at, ref) ?? []).filter((f) => !f.startsWith("evidence/")) : null;
  const pass = /^pass\b/.test(resultLine(show(root, ref, evidence)) ?? "");
  return pass && later && !later.length ? STATUS.verified : STATUS.locked;
}
/** The time of the first commit on `ref` that changed acceptance/<sprint>/: the order of the requests. */
const started = (root, sprint, ref) => Number(lines(tryGit(root, "log", "--reverse", "--format=%ct", ref, "--", sprintDir(sprint)) ?? "")[0] ?? 0);
const branches = (root) => lines(tryGit(root, "for-each-ref", "--format=%(refname:short)", "refs/heads/onus/") ?? "").map((b) => ({ ref: b, sprint: b.slice(5) }));

/**
 * `onus status`: one line for each request of the current branch, then the next action. A request is a branch
 * onus/<sprint> that shares a commit with the current branch that the trunk does not have, or a lock in the tree of the
 * current branch that the trunk does not have. It reads git only: it writes no file.
 */
export function status(root) {
  const here = tryGit(root, "symbolic-ref", "-q", "--short", "HEAD") ?? "HEAD";
  const main = trunk(root);
  const own = (rev) => { const mb = tryGit(root, "merge-base", rev, "HEAD"); return !!mb && !(main && isAncestor(root, mb, main)); };
  const rows = new Map();
  for (const { ref, sprint } of branches(root)) if (ref !== here && own(ref)) rows.set(sprint, { sprint, ref, state: requestState(root, sprint, ref, ["HEAD"]) });
  const inMain = new Set(main ? lockedIn(root, main) : []);
  for (const sprint of lockedIn(root, "HEAD")) if (!rows.has(sprint) && !inMain.has(sprint)) rows.set(sprint, { sprint, ref: "HEAD", state: STATUS.merged });
  const list = [...rows.values()].map((r) => ({ ...r, at: started(root, r.sprint, r.ref) })).sort((a, b) => a.at - b.at || a.sprint.localeCompare(b.sprint));
  const out = list.map((r) => {
    const result = r.state === STATUS.merged || r.state === STATUS.open ? null : resultLine(show(root, r.ref, `evidence/${r.sprint}.md`));
    return `${r.sprint}: ${r.state}${result ? ` (${result})` : ""}`;
  });
  return [...out, `next: ${nextAction(root, here, list)}`];
}

/** The next action on the branch `here`: the first verified request, else the first locked one, else the first not locked. */
export function nextAction(root, here, list) {
  const first = (state) => list.find((r) => r.state === state);
  const v = first(STATUS.verified), l = first(STATUS.locked), o = first(STATUS.open);
  if (v) return `merge ${v.ref} into ${here} when each status of its PR is green`;
  if (l) {
    const reason = blockedReason(show(root, l.ref, `${sprintDir(l.sprint)}/BLOCKED.md`));
    return reason ? `${l.sprint} waits for: ${reason} (${sprintDir(l.sprint)}/BLOCKED.md)` : `continue the writer of ${l.sprint} on ${l.ref}, until onus verify ${l.sprint} passes`;
  }
  if (o) return `lock ${o.sprint} on ${o.ref}: onus lock ${o.sprint}, then the plan commit`;
  return list.length ? `each request of ${here} is in; open the sprint PR, or start the next request with /onus` : `no request on ${here}; start one with /onus, or see onus status --all`;
}

/**
 * `onus status --all`: one line for each sprint with a lock in the work tree or at the head of a branch onus/<sprint>:
 * its state, the result line of its evidence, and the reason of its BLOCKED.md. The branch is read before the work tree.
 */
export function statusAll(root) {
  const main = trunk(root);
  const into = ["HEAD", main];
  const rows = new Map();
  for (const { ref, sprint } of branches(root)) if (show(root, ref, `${sprintDir(sprint)}/LOCK.json`) !== null) rows.set(sprint, { sprint, ref, state: requestState(root, sprint, ref, into) });
  const dir = join(root, "acceptance");
  const disk = existsSync(dir) ? readdirSync(dir).filter((s) => existsSync(join(dir, s, "LOCK.json"))) : [];
  const committed = new Set(lockedIn(root, "HEAD"));
  for (const sprint of disk) if (!rows.has(sprint)) rows.set(sprint, { sprint, ref: null, state: committed.has(sprint) ? STATUS.merged : STATUS.locked });
  const read = (r, file) => (r.ref ? show(root, r.ref, file) : existsSync(join(root, file)) ? readFileSync(join(root, file), "utf8") : null);
  return [...rows.values()].sort((a, b) => a.sprint.localeCompare(b.sprint)).map((r) => {
    const result = resultLine(read(r, `evidence/${r.sprint}.md`));
    const reason = blockedReason(read(r, `${sprintDir(r.sprint)}/BLOCKED.md`));
    return `${r.sprint}: ${r.state}${r.ref ? ` on ${r.ref}` : " in the work tree"} · ${result ?? "no evidence"}${reason ? ` · waits for: ${reason}` : ""}`;
  });
}

/** Commands of the method and the long tail: in onus-lead.mjs, beside this file. The gate works with no such file. */
export const LEAD = ["examine", "tokens", "brief"];

export function main(command, args, root, timeoutMs) {
  if (LEAD.includes(command)) {
    return import("./onus-lead.mjs").then((lead) => lead.main(command, args, root, timeoutMs), (e) => {
      if (e.code === "ERR_MODULE_NOT_FOUND") throw new Stop(`onus ${command} needs scripts/onus-lead.mjs beside scripts/onus.mjs`);
      throw e;
    });
  }
  if (command === "status") {
    const all = flag(args, "--all", false);
    if (args.length) throw new Stop("usage: onus status [--all]");
    const out = all ? statusAll(root) : status(root);
    console.log(out.length ? out.join("\n") : "no sprint has a lock");
    return 0;
  }
  if (command === "ci") {
    const base = flag(args, "--base");
    const memory = flag(args, "--memory");
    const setup = flag(args, "--setup");
    if (!base) throw new Stop("usage: onus ci --base <ref> [--memory <dir>] [--require-sprint] [--setup \"<command>\"]");
    const r = ci(root, { base, memory, requireSprint: flag(args, "--require-sprint", false), setup, timeoutMs });
    console.log(`ci: ${r.result}, ${r.sprints.length} ${r.sprints.length === 1 ? "sprint" : "sprints"} in this pull request${r.sprints.length ? `: ${r.sprints.join(", ")}` : ""}`);
    return r.exit;
  }
  if (command === "probe") {
    if (!probe) throw new Stop("onus probe needs scripts/onus-probe.mjs beside scripts/onus.mjs");
    const base = flag(args, "--base"), setup = flag(args, "--setup"), blocks = flag(args, "--blocks", false), [sprint] = args;
    if (!base === !sprint) throw new Stop("usage: onus probe <sprint> | onus probe --base <ref> [--setup \"<command>\"] [--timeout <seconds>] [--blocks]");
    probe.probe(root, base ? touched(root, base).sprints : [sprint], { runCheck, setup, timeoutMs, blocks });
    return 0;
  }
  if (command === "spec") {
    const file = join(root, "acceptance", "SPEC.md");
    if (!existsSync(file)) throw new Stop("no acceptance/SPEC.md");
    const faults = specFaults(root, readFileSync(file, "utf8"));
    for (const f of faults) console.error(`spec: ${f}`);
    if (!faults.length) console.log("spec: ok, acceptance/SPEC.md");
    return faults.length ? 1 : 0;
  }
  if (command === "workflow") {
    const [file] = args;
    if (!file || !existsSync(file)) throw new Stop("usage: onus workflow <file>");
    const text = readFileSync(file, "utf8");
    const kind = isApproach(file, text) ? "approach" : "workflow";
    const faults = kind === "approach" ? [...approachFaults(text), ...usesFaults(root, text)] : workflowFaults(text);
    for (const f of faults) console.error(`${kind}: ${f}`);
    if (!faults.length) console.log(`${kind}: ok, ${file}`);
    return faults.length ? 1 : 0;
  }
  if (command === "note") {
    const [file] = args;
    if (!file || !existsSync(file)) throw new Stop("usage: onus note <file>");
    const faults = noteFaults(root, readFileSync(file, "utf8"));
    for (const f of faults) console.error(`note: ${f}`);
    if (!faults.length) console.log(`note: ok, ${file}`);
    return faults.length ? 1 : 0;
  }
  throw new Stop(`no command ${command}`);
}

// The Stop hook (`onus verify --hook`) with no lock.
/** The Stop hook's message when a turn that /onus or /lead started stops with no lock. */
export const UNSTARTED = "You started /onus or /lead, and there is no lock on a branch onus/<sprint>. Do the steps of the skill in order: the branch, the checks, onus lock, the plan commit, the work, onus verify. A small request is no reason to skip them: without the lock and onus verify, the work is not done. If a step cannot be done, report which and why.";

/**
 * Whether the Stop hook's input (JSON on stdin) shows a turn that /onus
 * started (its last prompt is the command onus, or onus:onus), for the first
 * stop of that turn. `stop_hook_active` is true when the turn goes on
 * because of this hook: then the agent may stop, so that it can report a
 * step it cannot do.
 */
export function onusTurnUnlocked(input = readHookInput()) {
  if (!input || input.stop_hook_active || !input.transcript_path || !existsSync(input.transcript_path)) return false;
  let last = null;
  for (const line of readFileSync(input.transcript_path, "utf8").split("\n")) {
    let e;
    try { e = JSON.parse(line); } catch { continue; }
    if (e?.type !== "user" || e.isMeta || e.isSidechain) continue;
    const c = e.message?.content;
    const text = typeof c === "string" ? c : Array.isArray(c) && !c.some((x) => x?.type === "tool_result") ? c.map((x) => x?.text ?? "").join("\n") : null;
    if (text !== null) last = text;
  }
  return last !== null && /<command-name>\/(?:onus:)?(?:onus|lead)<\/command-name>/.test(last);
}

function readHookInput() {
  if (process.stdin.isTTY) return null;
  try { return JSON.parse(readFileSync(0, "utf8")); } catch { return null; }
}

/** For the Stop hook with no lock: exit 2 once, with UNSTARTED, for a turn that /onus started; else 0. */
export function unstarted() {
  if (!onusTurnUnlocked()) return 0;
  console.error(UNSTARTED);
  return 2;
}

// `onus lock <sprint> --void <file> --reason "<text>" [--replace <file>]`: a locked check with a wrong assertion goes
// out of the run. In the skill `lead`, the lead runs it, after a new author subagent with no writer context decides; in the core, the session runs it.
/** The voids of a lock, `{ file, reason, replace? }`, in order; [] for a lock of before the rule. */
export const voidsOf = (lock) => lock?.voids ?? [];

/** The checks that run, in order: the checks, the added checks and each replacement, with no voided check. */
export function liveChecks(lock) {
  const voided = new Set(voidsOf(lock).map((v) => v.file));
  const replacements = voidsOf(lock).filter((v) => v.replace).map((v) => ({ file: v.replace, failExit: v.failExit, failOutput: v.failOutput, ...(v.testFiles ? { testFiles: v.testFiles } : {}) }));
  return [...lock.checks, ...(lock.added ?? []), ...replacements].filter((c) => !voided.has(c.file));
}

/** The part "Voided checks" of the evidence: one line for each void, or no line. `onus brief` shows its lines in "Look at these". */
export function voidLines(lock) {
  const all = voidsOf(lock);
  return all.length ? ["## Voided checks", "", ...all.map((v) => `- voided ${v.file}: ${v.replace ? `replaced by ${v.replace}` : "no check replaces it"}; reason: ${v.reason}`), ""] : [];
}

/** Why a replacement of level `now` cannot replace a voided check of level `was`, or null. LEVELS starts with the strongest. */
export function levelFault(was, now) {
  if (!LEVELS.includes(was)) return null;
  if (!LEVELS.includes(now)) return `it states no level, and the voided check states ${was}`;
  return LEVELS.indexOf(now) > LEVELS.indexOf(was) ? `its level ${now} is weaker than ${was}, the level of the voided check` : null;
}

/** In the clean copy `dir` of the plan commit: the sprint folder as the work tree of `root` has it, and each of `files` (the test files that a replacement names). */
function sprintAsWorkTree(root, dir, sprint, files = []) {
  rmSync(join(dir, sprintDir(sprint)), { recursive: true, force: true });
  for (const f of [sprintDir(sprint), ...files]) if (existsSync(join(root, f))) cpSync(join(root, f), join(dir, f), { recursive: true });
}

/**
 * `onus lock <sprint> --void <file> --reason "<text>" [--replace <file>]`. Refused, with no change to the lock: a
 * reason that is empty or not one line; a file that is not a locked check, or is voided already; a check that passes
 * now, with no replacement (with one, a check that passes is replaced: for a check that depends on time or on the
 * machine); a replacement that is not a new check file of the sprint, that states a weaker level than the voided check,
 * or that passes in a clean copy of the plan commit with the sprint folder as the work tree has it.
 */
export function voidCheck(root, sprint, { file, reason, replace = null, timeoutMs = 120_000 }) {
  const dir = sprintDir(sprint), path = join(root, dir, "LOCK.json");
  if (!existsSync(path)) throw new Stop(`${dir} is ${STATUS.open}: only a locked check can be voided`);
  const lock = JSON.parse(readFileSync(path, "utf8"));
  const why = typeof reason === "string" ? reason.trim() : "";
  if (!why || /[\r\n]/.test(why)) throw new Stop("--void needs --reason \"<text>\": one line, not empty. The lock did not change.");
  if (voidsOf(lock).some((v) => v.file === file)) throw new Stop(`${file} is voided already`);
  if (!liveChecks(lock).some((c) => c.file === file)) throw new Stop(`${file} is not a locked check of ${dir}`);
  const now = runCheck(root, `${dir}/${file}`, timeoutMs);
  if (now.pass && !replace) throw new Stop(`${file} passes now. A check that passes needs no void; to replace it, give --replace <new file>.`);
  const entry = { file, reason: why, voidExit: now.exit, voidOutput: now.output };
  if (replace) {
    if (!/^\d+-[^/]+$/.test(replace) || !existsSync(join(root, dir, replace))) throw new Stop(`--replace ${replace}: not a check file in ${dir} (<n>-<name>.<ext>)`);
    if (lock.files[replace]) throw new Stop(`--replace ${replace}: it is locked already. The replacement is a new check.`);
    const weak = levelFault(levelOf(join(root, dir, file)), levelOf(join(root, dir, replace)));
    if (weak) throw new Stop(`--replace ${replace} is refused: ${weak}`);
    const named = namedTests(root, sprint, replace, lock, file); // the voided check releases its files; another live check does not
    const chain = lockVersions(root, sprint);
    if (!chain) throw new Stop(`the lock of ${dir} is in no commit: make the plan commit first`);
    const copy = realpathSync(mkdtempSync(join(tmpdir(), "onus-void-")));
    let run;
    try {
      git(root, "worktree", "add", "--detach", "--force", copy, chain.plan);
      sprintAsWorkTree(root, copy, sprint, Object.keys(named.testFiles ?? {}));
      run = refuse(replace, runCheck(copy, `${dir}/${replace}`, timeoutMs));
    } finally {
      tryGit(root, "worktree", "remove", "--force", copy);
      rmSync(copy, { recursive: true, force: true });
    }
    if (run.pass) throw new Stop(`--replace ${replace} passes at the plan commit. A replacement must fail before the work.`);
    lock.files[replace] = createHash("sha256").update(readFileSync(join(root, dir, replace))).digest("hex");
    Object.assign(entry, { replace, failExit: run.exit, failOutput: run.output, ...named });
  }
  lock.voids = [...voidsOf(lock), entry];
  writeFileSync(path, `${JSON.stringify(lock, null, 2)}\n`);
  return { file, replace, id: createHash("sha256").update(readFileSync(path)).digest("hex").slice(0, 12) };
}

// A check names the test files that it runs: `// test: <path>` in its first lines. The lock holds the content of each.
const sha256 = (data) => createHash("sha256").update(data).digest("hex");

/** The paths on the lines `// test: <path>` (or `# test: <path>`) in the first lines of a check, in order. */
export function testNames(text) {
  return text.split("\n").slice(0, LEVEL_LINES).map((row) => /^\s*(?:#|\/\/|--|;)\s*test:\s*(.*?)\s*$/i.exec(row)?.[1]).filter((name) => name !== undefined);
}

/** The test files that the live checks of a lock name: path -> { hash, by: the first check that names it }. `without`: a check that does not count (the one that a void takes out). */
export function heldTests(lock, without = null) {
  const held = new Map();
  for (const c of lock ? liveChecks(lock) : []) if (c.file !== without) for (const [path, hash] of Object.entries(c.testFiles ?? {})) if (!held.has(path)) held.set(path, { hash, by: c.file });
  return held;
}

/** Each test file that an entry of the lock names, live or voided. */
export const namedPaths = (lock) => [...new Set([...(lock?.checks ?? []), ...(lock?.added ?? []), ...voidsOf(lock)].flatMap((c) => Object.keys(c.testFiles ?? {})))];

/**
 * The part of a check's lock entry for the test files it names: `{ testFiles: { "<path>": "<sha256 of the content>" } }`,
 * with each path relative to the root; {} for a check with no `test:` line. A Stop names the check and the path when
 * the file is not in the repository, is in acceptance/, is not there, or is held by a live check of `lock` (not
 * `without`) with other content.
 */
export function namedTests(root, sprint, file, lock = null, without = null) {
  const check = join(root, sprintDir(sprint), file);
  const names = existsSync(check) ? testNames(readFileSync(check, "utf8")) : [];
  const held = heldTests(lock, without), testFiles = {};
  for (const name of names) {
    const stop = (why) => { throw new Stop(`${file} is refused: its test file ${name || "(no path)"} ${why}. A line \`test: <path>\` names a file of the repository that is not in acceptance/; the path is relative to the root.`); };
    const path = resolve(root, name), rel = relative(root, path).split(sep).join("/");
    if (!name || !rel || rel === ".." || rel.startsWith("../") || isAbsolute(rel)) stop("is not in the repository");
    if (rel.startsWith("acceptance/")) stop("is in acceptance/");
    if (!existsSync(path) || !statSync(path).isFile()) stop("is not there");
    if (/^\.\.(\/|$)/.test(relative(realpathSync(root), realpathSync(path)).split(sep).join("/"))) stop("is not in the repository"); // a link that leaves it
    const hash = sha256(readFileSync(path));
    if (held.has(rel) && held.get(rel).hash !== hash) stop(`has other content in the lock (${held.get(rel).by} names it)`);
    testFiles[rel] = hash;
  }
  return names.length ? { testFiles } : {};
}

/** `onus lock` and `--add`: stop before a check or a test runs when a new check names a test file that `namedTests` refuses. */
export function testFileRules(root, sprint, add = null) {
  const dir = join(root, sprintDir(sprint)), lockFile = join(dir, "LOCK.json");
  if (!existsSync(dir) || (!add && existsSync(lockFile))) return;
  const lock = add && existsSync(lockFile) ? JSON.parse(readFileSync(lockFile, "utf8")) : null;
  const fresh = add ? [add.split("/").pop()] : readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile() && /^\d+-/.test(e.name)).map((e) => e.name);
  for (const f of fresh) namedTests(root, sprint, f, lock);
}

/** The tamper lines of `onus verify`: each test file that a live check names must be there, with the content of the lock. */
export function testFileFaults(root, lock) {
  return [...heldTests(lock)].flatMap(([path, { hash, by }]) => {
    const now = existsSync(join(root, path)) ? sha256(readFileSync(join(root, path))) : null;
    return now === hash ? [] : [`${now ? "changed" : "deleted"}: ${path} (the test file that ${by} names)`];
  });
}

/** The line of the evidence with the test files that the lock holds, or no line. */
export function testFileLines(lock) {
  const held = [...heldTests(lock)];
  return held.length ? [`Test files that the lock holds: ${held.map(([path, { by }]) => `\`${path}\` (${by})`).join(", ")}.`] : [];
}

/** For the line that `onus lock` prints: the named test files to commit with the sprint folder, or "". */
export function withTests(root, sprint) {
  const file = join(root, sprintDir(sprint), "LOCK.json");
  const held = existsSync(file) ? [...heldTests(JSON.parse(readFileSync(file, "utf8"))).keys()] : [];
  return held.length ? ` and ${held.join(", ")}` : "";
}

// `onus lock <sprint> --confirm`, then `onus lock <sprint> --confirmed "<the person's words>"`: the person looks at the
// list of the checks one time, before the plan commit. The lock states `confirm: true`; CONFIRMED.md names the id of
// the lock. No script sees who wrote the words: the file, the evidence and the PR show them.
export const CONFIRMED = "CONFIRMED.md";
/** The words of the tamper line for a lock that wants a confirmation that the plan commit does not hold. */
export const NOT_CONFIRMED = "the person did not confirm the checks before the work";
const NO_SENTENCE = "(no comment line says what it proves)";
/** The id of a lock: the first 12 characters of the sha256 of the bytes of LOCK.json. */
const idOf = (bytes) => sha256(bytes).slice(0, 12);
/** The bytes of a file at a commit, or null. */
const blobAt = (root, rev, file) => { const r = spawnSync("git", ["show", `${rev}:${file}`], { cwd: root }); return r.status === 0 ? r.stdout : null; };

/** What a check says that it proves: its first comment lines, as one line, with no head line (`level:`, `cwd:`, `env:`, `test:`) and no `#!` line; null when it has none. */
export function checkSentence(text) {
  const out = [];
  for (const row of text.split("\n")) {
    const m = /^\s*(?:#(?!!)|\/\/|--|;)\s*(.*?)\s*$/.exec(row);
    if (m && /^(level|cwd|env|test):/i.test(m[1])) continue;
    if (m && m[1]) out.push(m[1]);
    else if (out.length || (row.trim() && !row.startsWith("#!"))) break;
  }
  return out.length ? out.join(" ") : null;
}

/** The fields of a CONFIRMED.md, `{ lock, date, words }`, or null. */
export function confirmation(text) {
  const field = (name) => new RegExp(`^- ${name}: (.+)$`, "m").exec(text ?? "")?.[1].trim();
  const [lock, date, words] = ["lock", "date", "words"].map(field);
  return lock && words ? { lock, date, words } : null;
}

/** The confirmation that the plan commit holds for its own lock, `{ id, wants, words }`: `words` is null when its CONFIRMED.md is not there or names another lock. */
function confirmedAtPlan(root, sprint, plan) {
  const bytes = plan ? blobAt(root, plan, `${sprintDir(sprint)}/LOCK.json`) : null;
  if (!bytes) return { id: null, wants: false, words: null };
  let wants = false;
  try { wants = JSON.parse(bytes.toString("utf8")).confirm === true; } catch { /* not JSON: a fault of the chain */ }
  const c = confirmation(blobAt(root, plan, `${sprintDir(sprint)}/${CONFIRMED}`)?.toString("utf8"));
  return { id: idOf(bytes), wants, words: c && c.lock === idOf(bytes) ? c.words : null };
}

/** The tamper line of `onus verify` and `onus ci`: the first lock wants a confirmation, and the plan commit has no CONFIRMED.md that names its id. A CONFIRMED.md of a later commit does not count. */
export function confirmFaults(root, sprint, plan, first) {
  if (first?.confirm !== true) return [];
  const at = confirmedAtPlan(root, sprint, plan);
  return at.words ? [] : [`${NOT_CONFIRMED}: the plan commit ${plan.slice(0, 7)} has no ${CONFIRMED} that names its lock ${at.id} (\`onus lock ${sprint} --confirmed\` comes before the plan commit)`];
}

/** The line of the evidence with the person's words, or no line. */
export function confirmLines(root, sprint, plan) {
  const at = confirmedAtPlan(root, sprint, plan);
  return at.wants && at.words ? [`The person confirmed the checks before the work: "${at.words}" (\`${sprintDir(sprint)}/${CONFIRMED}\` in the plan commit; no script sees who wrote the words).`] : [];
}

/** What `onus lock <sprint> --confirm` prints after the `locked:` line: the list for the person, and the instruction for the agent. A CONFIRMED.md that is there is for another lock: it goes. */
export function confirmList(root, sprint) {
  const dir = sprintDir(sprint), lock = JSON.parse(readFileSync(join(root, dir, "LOCK.json"), "utf8"));
  rmSync(join(root, dir, CONFIRMED), { force: true });
  const open = coverage(root, sprint).open;
  return [
    "The checks, for the person:",
    ...liveChecks(lock).map((c) => `- ${c.file} (${levelOf(join(root, dir, c.file)) ?? "no level"}): ${checkSentence(readFileSync(join(root, dir, c.file), "utf8")) ?? NO_SENTENCE}`),
    ...(open.length ? ["No check proves these (COVERAGE.md):", ...open] : ["COVERAGE.md has no line for a sentence that no check proves."]),
    `Show this list to the person and stop: do not make the plan commit now. When the person agrees, run \`onus lock ${sprint} --confirmed "<the person's words>"\`, then make the plan commit. When the person wants a change, delete ${dir}/LOCK.json, correct the checks and lock again with --confirm.`,
  ].join("\n");
}

/**
 * The flags `--confirm` and `--confirmed` of `onus lock`. Returns null when the lock goes on (`--confirm` with a first
 * lock). With `--confirmed "<words>"`: writes CONFIRMED.md for the lock of the work tree, and returns 0. Refused, with
 * no file written: the two flags together, or one of them with `--add` or `--void`; words that are empty or not one
 * line; no lock; a lock made with no `--confirm`; a lock that is in a commit (the plan commit is made).
 */
export function confirmStep(root, sprint, { confirm = false, words = null, other = false } = {}) {
  const dir = sprintDir(sprint), path = join(root, dir, "LOCK.json");
  if (other || (confirm && words !== null)) throw new Stop("--confirm and --confirmed go alone: --confirm with the first lock, then --confirmed \"<the person's words>\" before the plan commit. Not with --add or --void, and not together.");
  if (words === null) return null;
  const said = words.trim();
  if (!said || /[\r\n]/.test(said)) throw new Stop("--confirmed needs the person's words: one line, not empty. No file is written.");
  if (!existsSync(path)) throw new Stop(`${dir} is ${STATUS.open}: only a lock can be confirmed. Run \`onus lock ${sprint} --confirm\` first.`);
  const bytes = readFileSync(path);
  if (JSON.parse(bytes.toString("utf8")).confirm !== true) throw new Stop(`the lock of ${dir} wants no confirmation: it was made with no --confirm. No file is written.`);
  if (lockVersions(root, sprint)) throw new Stop(`the lock of ${dir} is in a commit: the plan commit is made. The person confirms the checks before the plan commit. No file is written.`);
  writeFileSync(join(root, dir, CONFIRMED), `# Confirmed\n\nThe person saw the list of the checks of this lock before the work, and agreed. The agent gave the words to \`onus lock ${sprint} --confirmed\`.\n\n- lock: ${idOf(bytes)}\n- date: ${new Date().toISOString().slice(0, 10)}\n- words: ${said}\n`);
  console.log(`confirmed: lock ${idOf(bytes)}, in ${dir}/${CONFIRMED}. Commit ${dir}/${withTests(root, sprint)} alone, before any work.`);
  return 0;
}

/** For the Stop hook: the lock wants a confirmation, it is in no commit, and no CONFIRMED.md names it. The agent stops there, to show the list to the person. */
export function waitsForPerson(root, sprint) {
  const dir = sprintDir(sprint), path = join(root, dir, "LOCK.json");
  if (!existsSync(path) || lockVersions(root, sprint)) return false;
  const bytes = readFileSync(path), file = join(root, dir, CONFIRMED);
  let wants = false;
  try { wants = JSON.parse(bytes.toString("utf8")).confirm === true; } catch { /* not JSON */ }
  return wants && confirmation(existsSync(file) ? readFileSync(file, "utf8") : null)?.lock !== idOf(bytes);
}

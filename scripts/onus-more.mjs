// Onus, beside the core: the gate of a pull request and the additions.
// scripts/onus.mjs hands the command line to `main` here.
//
//   onus ci --base <ref> [--memory <dir>] [--require-sprint] [--setup "<command>"]   verify each sprint the pull request touches, with no check on a line of acceptance/RETIRED.md; the memory keeps each lock it saw; the setup runs in each clean copy (onus-probe.mjs)
//   onus probe <sprint> | --base <ref> [--setup "<command>"] [--blocks]  the files (and with --blocks the paragraphs) of the work that no check depends on (onus-probe.mjs); exit 0
//   onus examine <sprint> --base <ref> [--setup "<command>"]  the examiner on the diff from <ref>: $ONUS_EXAMINER (a shell command, the prompt in $ONUS_PROMPT), else a subagent
//   onus examine <sprint> --drop "<finding>" --why <word>      a finding that is not kept: one line in evidence/<sprint>/examine.md (words: not-true, no-check, out-of-request)
//   onus tokens <sprint> <transcript.jsonl>...                 what each part of a sprint cost and bought; how often each skill file was opened
//   onus spec                                                  check acceptance/SPEC.md, the spec survey's result
//   onus lock <sprint> --workflow <name>                      the rules of a project's own workflow in a lock (the fallback no-fit); verify reads them at the plan commit
//   onus workflow <file>                                       check a workflow file (five parts) or an approach file (five parts, and its `Uses` line)
//   onus note <file>                                           check a sprint note: its length, its parts, its evidence
//   onus brief <sprint>                                        the page of one request, from facts only (plan, revision 13, item 1)
//   onus brief --sprint [--base <ref>]                         the page of a sprint branch: each request it adds against <ref> (main), the worst first (item 2)
import { spawnSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { EXIT, NO_PROGRESS, RUNNERS, Stop, flag, git, gitPaths, isTest, lines, runCheck, sprintDir, tail, tryGit, tryPaths, verify } from "./onus.mjs";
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

const fixedFields = (l) => JSON.stringify([l.request, l.tests, l.testsAtLock, l.checks, l.removes, l.approach, l.workflow]);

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
    if (replacements.length) sprintAsWorkTree(root, dir, sprint);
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
 */
export function earlyWork(root, base, plan) {
  if (isAncestor(root, plan, base)) return [];
  const from = tryGit(root, "merge-base", base, plan);
  if (!from) return [`no common commit with ${base}`];
  const differs = new Set(gitPaths(root, "diff", "--name-only", base, `${plan}~1`));
  return gitPaths(root, "diff", "--name-only", from, `${plan}~1`).filter((f) => !f.startsWith("acceptance/") && differs.has(f)).map((f) => `work before the plan commit: ${f}`);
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

/** The file of the retired checks. A check is retired only when its path is on a line `- acceptance/<sprint>/<file>:`. */
export const RETIRED = "acceptance/RETIRED.md";

/** The locked checks of a sprint that RETIRED.md in the work tree names: none when the file or the lock is not there. */
export function retiredChecks(root, sprint) {
  const file = join(root, RETIRED);
  const lockFile = join(root, sprintDir(sprint), "LOCK.json");
  if (!existsSync(file) || !existsSync(lockFile)) return [];
  const { checks = [], added = [] } = JSON.parse(readFileSync(lockFile, "utf8"));
  const locked = [...checks, ...added].map((c) => c.file);
  const prefix = `- ${sprintDir(sprint)}/`;
  return readFileSync(file, "utf8").split("\n").filter((l) => l.startsWith(prefix)).map((l) => l.slice(prefix.length))
    .filter((rest) => /^[^\s/:]+:/.test(rest)).map((rest) => rest.slice(0, rest.indexOf(":"))).filter((f) => locked.includes(f));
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

/**
 * The calls of the main session (the lead, or the writer when there is no lead), one per message id in time order,
 * that follow a call with a `sleep` or a wait for CI (the category `ciWait` of bench/lib/token-audit.mjs).
 */
export function mainCallsAfterWait(files, category) {
  const byId = new Map();
  for (const file of files) for (const row of lines(readFileSync(file, "utf8"))) {
    let e; try { e = JSON.parse(row); } catch { continue; }
    if (e.type !== "assistant" || e.isSidechain || !e.message?.usage) continue;
    const id = e.message.id ?? `main:${byId.size}`;
    const c = byId.get(id) ?? { at: Date.parse(e.timestamp), waits: false };
    for (const b of Array.isArray(e.message.content) ? e.message.content : []) if (b.type === "tool_use" && category(b.name, b.input, "lead") === "ciWait") c.waits = true;
    byId.set(id, c);
  }
  const calls = [...byId.values()].sort((a, b) => a.at - b.at);
  return calls.filter((c, i) => i > 0 && calls[i - 1].waits).length;
}

/**
 * The token report of one sprint, from Claude Code transcripts: a row for each part, with its weighted tokens,
 * raw tokens, model calls, share, and what it bought. A part with tokens and nothing bought is marked `waste?`.
 * Each subagent with no row of its own is in "Other subagents"; the total is the sum of the rows. Below the
 * table: the rework, with no share, the waits, and the times of the verify runs (`runTimeLines`).
 */
export async function tokens(root, sprint, files) {
  const { auditFiles, category, WAIT_MS } = await import("../bench/lib/token-audit.mjs");
  const a = auditFiles(files);
  const lockPath = join(root, sprintDir(sprint), "LOCK.json");
  const lock = existsSync(lockPath) ? JSON.parse(readFileSync(lockPath, "utf8")) : { checks: [], added: [] };
  const logPath = resolve(root, git(root, "rev-parse", "--git-path", "onus-log.jsonl"));
  const runs = existsSync(logPath) ? lines(readFileSync(logPath, "utf8")).map((l) => JSON.parse(l)).filter((l) => l.sprint === sprint) : [];
  const OWN = ["lead", "writer", "checks", "reviewer"];
  const others = Object.keys(a.byRole).filter((r) => !OWN.includes(r));
  // [weighted, raw, model calls] of some roles. Raw = input + output + cache read + cache write.
  const of = (...roles) => roles.map((k) => a.byRole[k]).filter(Boolean).reduce(([w, raw, n], r) => [w + r.weighted, raw + r.input + r.output.tokens + r.cacheRead + r.cacheWrite, n + r.calls], [0, 0, 0]).map(Math.round);
  const checks = lock.checks.length + lock.added.length;
  const stops = runs.filter((r) => r.result === "fail" || r.result === "blocked").length;
  const tamper = runs.filter((r) => r.result === "tamper").length;
  const rows = [
    // A Lead row only when the lead has tokens: with no writer subagent, the main session is the writer.
    ...(of("lead")[0] > 0 ? [["Lead", of("lead"), "the branch, the lock, the writer's start and verify", true]] : []),
    ["Writer", of("writer"), "the delivery", true],
    ["Author", of("checks"), `${checks} checks, each failing before the work`, checks > 0],
    ["Cross-examination", of("reviewer"), `${lock.added.length} findings kept as checks, ${lock.dropped ?? 0} dropped`, lock.added.length > 0],
    ["Gate", [0, 0, 0], `${stops} stops where verify did not pass, ${tamper} tamper refusals`, true],
    ...(others.length ? [["Other subagents", of(...others), `${others.length} subagents whose role is not known`, true]] : []),
  ];
  const sum = rows.reduce((t, [, n]) => t.map((x, i) => x + n[i]), [0, 0, 0]);
  const share = (w) => `${Math.round((w / (sum[0] || 1)) * 100)}%`;
  const long = a.cacheAfterWait;
  const main = a.byRole.lead ? "Lead" : "Main-session";
  return ["| Part | Tokens | Raw tokens | Calls | Share | What it bought |", "| --- | ---: | ---: | ---: | ---: | --- |",
    ...rows.map(([part, [w, raw, n], bought, worth]) => `| ${part} | ${w} | ${raw} | ${n} | ${share(w)} | ${bought}${w > 0 && !worth ? " \`waste?\`" : ""} |`),
    `| Total | ${sum[0]} | ${sum[1]} | ${sum[2]} | 100% | |`,
    "",
    `Rework (in the writer's tokens): ${Math.round(a.tokensAfterFirstFailedFix)} weighted tokens after the first failed fix`,
    `${main} calls after a sleep or a wait for CI: ${mainCallsAfterWait(files, category)}`,
    `Calls after a wait longer than the cache keeps (over ${WAIT_MS / 60_000} minutes): ${long.length} calls, ${long.reduce((t, c) => t + c.cacheWrite, 0)} cache-write tokens`, ...runTimeLines(runs)].join("\n");
}

/** The `.md` files under `dir`, as paths relative to `base`. */
const mdFiles = (base, dir) => !existsSync(join(base, dir)) ? [] : readdirSync(join(base, dir), { recursive: true }).map(String).filter((f) => f.endsWith(".md")).map((f) => relative(base, join(base, dir, f)).split("\\").join("/"));

/**
 * How often agents opened each skill file and each approach: the project's `skills/` (else the plugin's, two folders
 * above this file) and its `.onus/approaches/`. One open is a `Read` of the file, a `Skill` call that loads the
 * SKILL.md, or a Bash command that names its path. Each tool call counts once, across all the transcripts.
 */
export function opened(root, files) {
  const plugin = existsSync(join(root, "skills")) ? root : join(dirname(fileURLToPath(import.meta.url)), "..");
  const known = [...mdFiles(plugin, "skills"), ...mdFiles(root, ".onus/approaches")].sort();
  const counts = new Map(known.map((f) => [f, 0]));
  const seen = new Set();
  for (const file of files) for (const row of lines(readFileSync(file, "utf8"))) {
    let e; try { e = JSON.parse(row); } catch { continue; }
    for (const b of Array.isArray(e.message?.content) ? e.message.content : []) {
      if (b.type !== "tool_use" || seen.has(b.id)) continue;
      seen.add(b.id);
      const path = `/${String(b.input?.file_path ?? "").split("\\").join("/")}`;
      const hit = (f) => (b.name === "Read" && path.endsWith(`/${f}`)) || (b.name === "Skill" && f === `skills/${String(b.input?.skill ?? "").split(":").pop()}/SKILL.md`)
        || (b.name === "Bash" && String(b.input?.command ?? "").includes(f));
      for (const f of known) if (hit(f)) counts.set(f, counts.get(f) + 1);
    }
  }
  // A list, not a table: a reader of the token table finds its rows by their first cell.
  return ["Opened, each skill file and approach:", ...known.map((f) => `- ${f}${/(^|\/)approaches\/(?!INDEX\.md)/.test(f) ? " (approach)" : ""}: ${counts.get(f)}`)].join("\n");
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

/** The faults of a workflow file (`skills/onus/workflows/<name>.md`, or a project's `.onus/workflows/<name>.md`). */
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

/** The faults of an approach file (`skills/onus/approaches/<name>.md`, or a project's `.onus/approaches/<name>.md`). */
export function approachFaults(text) {
  const rows = text.split("\n");
  const at = APPROACH_PARTS.map((l) => rows.findIndex((r) => r.trim() === `## ${l}`));
  const faults = partFaults(APPROACH_PARTS, at);
  if (count(text) > 60) faults.unshift(`${count(text)} lines: an approach is 60 lines at most`);
  const proof = at[2] < 0 ? "" : rows.slice(at[2] + 1, Math.min(...at.filter((x) => x > at[2]), rows.length)).join("\n");
  if (at[2] >= 0 && !/\bfail(s|ed)?\b/i.test(proof)) faults.push("Proof names no check that can fail");
  return faults;
}

const SHIPPED_APPROACHES = join(dirname(fileURLToPath(import.meta.url)), "..", "skills", "onus", "approaches");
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

/**
 * The prompt of the examiner (`onus examine`): the request, the evidence, the diff that the caller names (from the
 * common commit with `base` to HEAD: one request, or a whole sprint branch), the report of `onus probe` first when
 * there is one, and the rules of a finding. Returns { prompt, from, head, files, next }.
 */
export function examinePrompt(root, sprint, { base, report = [] }) {
  const dir = sprintDir(sprint);
  if (!existsSync(join(root, dir, "LOCK.json"))) throw new Stop(`${dir} is ${STATUS.open}: a finding is added to a locked request`);
  const from = tryGit(root, "merge-base", base, "HEAD");
  if (!from) throw new Stop(`no common commit with ${base}`);
  const head = git(root, "rev-parse", "HEAD");
  const files = gitPaths(root, "diff", "--name-only", from, head);
  const next = 1 + Math.max(0, ...readdirSync(join(root, dir)).map((f) => Number(/^(\d+)-/.exec(f)?.[1] ?? 0)));
  const skill = join(dirname(fileURLToPath(import.meta.url)), "..", "skills", "onus", "SKILL.md");
  const brief = existsSync(skill) ? /^## The author's brief\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(readFileSync(skill, "utf8"))?.[1].replace(/^\s*Give this text[^\n]*\n/, "").trim() : null;
  const ev = existsSync(join(root, "evidence", `${sprint}.md`)) ? resultLine(readFileSync(join(root, "evidence", `${sprint}.md`), "utf8")) : null;
  const prompt = [
    `You are the examiner of the request ${sprint}. You have no writer context. Judge the work; fix nothing.`, "",
    "## The report of onus probe (read it first)", "",
    ...(report.length ? report : ["(no report: onus probe did not run)"]),
    "A file or a paragraph that no check depends on is the first place to look.", "",
    `## The diff: \`git diff ${from.slice(0, 12)} ${head.slice(0, 12)}\` (from ${base} to HEAD)`, "",
    ...(files.length ? files.map((f) => `- ${f}`) : ["(no file changes)"]), "",
    "## The request and the evidence", "",
    `- The request: ${dir}/REQUEST.md. The locked checks: ${dir}/.`,
    `- The evidence: evidence/${sprint}.md${ev ? ` (${ev})` : " (not there)"}.`, "",
    "## A finding", "",
    "- Look first for behaviour that no check covers, then at the code.",
    `- Each finding is one check in ${dir}/, named <n>-<name>.<ext> with <n> from ${next} (.mjs, .sh or .py), as "The author's brief" of the skill says: it states its level, and it must fail at HEAD now, because of the finding.`,
    "- Write no other file, and do not run onus lock. Then stop, and report each finding in one line with its check file.",
    ...(brief ? ["", "## The author's brief (its rules of a check; REQUEST.md and COVERAGE.md are there already)", "", brief] : []),
  ].join("\n");
  return { prompt, from, head, files, next };
}

/**
 * `onus examine <sprint> --base <ref>`: the report of `onus probe` on the sprints of the diff, then the prompt. With
 * `command` ($ONUS_EXAMINER), a shell command starts the examiner with the prompt in $ONUS_PROMPT; else the prompt is
 * printed for a subagent. Each run adds to evidence/<sprint>/examine.md how the examiner was started. The new check
 * files are listed, for `onus lock <sprint> --add <file>`. Onus names no model.
 */
export function examine(root, sprint, { base, command = null, setup = null, timeoutMs = 120_000, say = console.log } = {}) {
  const report = [];
  if (probe) probe.probe(root, touched(root, base).sprints, { runCheck, setup, timeoutMs, say: (l) => report.push(l) });
  const p = examinePrompt(root, sprint, { base, report });
  const dir = join(root, sprintDir(sprint));
  const before = new Set(readdirSync(dir));
  let exit = null;
  if (command) exit = spawnSync("sh", ["-c", command], { cwd: root, stdio: "inherit", env: { ...process.env, ONUS_PROMPT: p.prompt, ONUS_SPRINT: sprint } }).status;
  else say(p.prompt);
  const written = readdirSync(dir).filter((f) => !before.has(f) && /^\d+-/.test(f)).sort();
  const how = command ? `the command \`${command}\` (ONUS_EXAMINER), exit ${exit}` : "a subagent (ONUS_EXAMINER is not set; onus examine printed the prompt)";
  const file = join(root, "evidence", sprint, "examine.md");
  mkdirSync(dirname(file), { recursive: true });
  const was = existsSync(file) ? readFileSync(file, "utf8") : `# Examine: ${sprint}\n`;
  writeFileSync(file, `${was}\n## ${new Date().toISOString()}\n\n- The examiner: ${how}\n- The diff: from ${base} (${p.from.slice(0, 7)}) to ${p.head.slice(0, 7)}, ${p.files.length} files\n- The report of onus probe: ${report.length ? "in the prompt" : "none"}\n- Check files written: ${written.join(", ") || "none"}\n`);
  say(`examine: the examiner was ${how}. Evidence: evidence/${sprint}/examine.md`);
  for (const f of written) say(`  new check: ${sprintDir(sprint)}/${f}: onus lock ${sprint} --add ${f}`);
  return { ...p, report, command, exit, written, ok: !command || exit === 0 };
}

/** The words of a finding that is not kept: not true; true, and no check can fail for it; out of the request. */
export const DROP_WORDS = ["not-true", "no-check", "out-of-request"];

/**
 * `onus examine <sprint> --drop "<finding>" --why <word>`: one line in evidence/<sprint>/examine.md for a finding that
 * is not kept. A word that is not one of DROP_WORDS, or a finding that is empty or not one line, is refused, and the
 * file does not change.
 */
export function dropFinding(root, sprint, finding, why) {
  if (!DROP_WORDS.includes(why)) throw new Stop(`--why ${why ?? "(none)"}: the word is one of ${DROP_WORDS.join(", ")}`);
  const text = (finding ?? "").trim();
  if (!text || /[\r\n]/.test(text)) throw new Stop("--drop needs the finding in one line");
  const file = join(root, "evidence", sprint, "examine.md");
  mkdirSync(dirname(file), { recursive: true });
  const was = existsSync(file) ? readFileSync(file, "utf8") : `# Examine: ${sprint}\n\n`;
  const line = `- Dropped (${why}): ${text}`;
  writeFileSync(file, `${was}${was && !was.endsWith("\n") ? "\n" : ""}${line}\n`);
  return { file, line };
}

export function main(command, args, root, timeoutMs) {
  if (command === "examine" && args.includes("--drop")) {
    const finding = flag(args, "--drop"), why = flag(args, "--why"), [sprint] = args;
    if (!sprint || args.length !== 1) throw new Stop("usage: onus examine <sprint> --drop \"<finding>\" --why not-true|no-check|out-of-request");
    dropFinding(root, sprint, finding, why);
    console.log(`examine: dropped (${why}). Evidence: evidence/${sprint}/examine.md`);
    return 0;
  }
  if (command === "examine") {
    const base = flag(args, "--base"), setup = flag(args, "--setup"), [sprint] = args;
    if (!base || !sprint) throw new Stop("usage: onus examine <sprint> --base <ref> [--setup \"<command>\"]   the examiner is $ONUS_EXAMINER, else a subagent");
    return examine(root, sprint, { base, command: process.env.ONUS_EXAMINER || null, setup, timeoutMs }).ok ? 0 : 1;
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
  if (command === "tokens") {
    const [sprint, ...files] = args;
    if (!sprint || !files.length || !files.every((f) => existsSync(f))) throw new Stop("usage: onus tokens <sprint> <transcript.jsonl>...  Give the transcript files of the sprint's session and of its subagents.");
    return tokens(root, sprint, files).then((table) => { console.log(`${table}\n\n${opened(root, files)}`); return 0; });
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
  if (command === "brief") {
    const all = flag(args, "--sprint", false), base = flag(args, "--base"), [sprint] = args;
    if (all ? args.length : !sprint || args.length !== 1 || base) throw new Stop("usage: onus brief <sprint> | onus brief --sprint [--base <ref>]");
    console.log((all ? sprintBrief(root, { base: base ?? "main" }) : brief(root, sprint)).join("\n"));
    return 0;
  }
  throw new Stop(`no command ${command}`);
}

// The Stop hook (`onus verify --hook`) with no lock.
/** The Stop hook's message when a turn that /onus started stops with no lock. */
export const UNSTARTED = "You started /onus, and there is no lock on a branch onus/<sprint>. Do the steps of the skill onus in order: the branch, the author subagent, onus lock, the plan commit, the writer, onus verify. A small request is no reason to skip them: without the lock and onus verify, the work is not done. If a step cannot be done, report which and why.";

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
  return last !== null && /<command-name>\/(?:onus:)?onus<\/command-name>/.test(last);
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

// `onus brief <sprint>`: the page of one request (plan, revision 13, item 1). It is made from facts only: the evidence
// file, the lock, the run log, git and evidence/<sprint>/decided.md. It writes no file and starts no model.
/** The four forms of the result, word for word. */
export const BRIEF_FORMS = { safe: "passed, safe to merge", look: (n) => `passed, look at ${n} things first`, blocked: "blocked, the owner decides", tamper: "tamper, do not merge" };
/** The most lines a part shows; the most characters in a line of the page. */
export const BRIEF_LINES = 5, BRIEF_WIDTH = 100;
/** A line of more than BRIEF_WIDTH characters: cut to BRIEF_WIDTH - 1, and the mark "…" as the last one. */
export const cutLine = (l) => ([...l].length > BRIEF_WIDTH ? `${[...l].slice(0, BRIEF_WIDTH - 1).join("")}…` : l);
/** The lines of a part: BRIEF_LINES at most, then `and N more: <where>`. */
export const limitPart = (items, where) => (items.length > BRIEF_LINES ? [...items.slice(0, BRIEF_LINES), `and ${items.length - BRIEF_LINES} more: ${where}`] : items);

/** The lines of the part `## <name>` of a markdown text, up to the next empty line or heading. */
function mdPart(text, name) {
  const rows = text.split("\n"), i = rows.indexOf(`## ${name}`);
  if (i < 0) return [];
  const out = [];
  for (const r of rows.slice(i + 1)) { if (r.startsWith("#")) break; if (r.trim()) out.push(r); else if (out.length) break; }
  return out;
}

/** The choices of decided.md: `- <path>:<line> | <choice> | <reason>` as a line of the page; a `- ` line not in that form as a fault. */
export function decidedLines(text) {
  const choices = [], faults = [];
  (text ?? "").split("\n").forEach((row, k) => {
    if (!row.startsWith("- ")) return;
    const f = row.slice(2).split(" | ").map((x) => x.trim());
    if (f.length !== 3 || f.some((x) => !x)) faults.push(`decided.md line ${k + 1} is not in the form`);
    else choices.push(f[0] === "-" ? `${f[1]} (${f[2]})` : `${f[0]}: ${f[1]} (${f[2]})`);
  });
  return { choices, faults };
}

/** The checks that did not pass, from the evidence (`### <file>: FAIL`, the project tests). */
const failedIn = (text) => [...text.matchAll(/^### (.+?): FAIL\b/gm)].map((m) => m[1]).concat(/^## Project tests: FAIL/m.test(text) ? ["project tests"] : []);

/** The `failing` of the last line of the sprint in the run log, or []. */
function lastFailing(root, sprint) {
  const path = resolve(root, git(root, "rev-parse", "--git-path", "onus-log.jsonl"));
  return (existsSync(path) ? lines(readFileSync(path, "utf8")).map((l) => JSON.parse(l)).filter((l) => l.sprint === sprint).at(-1)?.failing : null) ?? [];
}

/** The command of `.onus/surface.md` that starts the project: its `Launch` line, or the first line under `## Launch`. */
export function launchLine(text) {
  const rows = (text ?? "").split("\n"), i = rows.findIndex((r) => /^[#\s*-]*Launch\b/i.test(r));
  if (i < 0) return null;
  const strip = (s) => s.trim().replace(/^`+|`+$/g, "").trim();
  const rest = strip(rows[i].replace(/^[#\s*-]*Launch\b[*_:]*/i, ""));
  return rest || rows.slice(i + 1).map(strip).find((r) => r && !r.startsWith("#")) || null;
}

/** "What changed": `<path> +<added> -<removed>` for each work file from `plan` to `head` (the work tree when null), the largest first. */
function changedLines(root, plan, head) {
  const out = tryGit(root, "diff", "--numstat", "-z", "-M", plan, ...(head ? [head] : []), "--", ".", ":(exclude)acceptance", ":(exclude)evidence");
  const rows = numstat(out).map((x) => ({ ...x, size: (Number(x.a) || 0) + (Number(x.r) || 0) }));
  return rows.sort((x, y) => y.size - x.size).map((x) => (x.a === "-" ? `${x.path} (binary)` : `${x.path} +${x.a} -${x.r}`));
}

/** "Try it": the Launch line, then a command for each check of the lock: surface checks, then test, then structure. */
function tryLines(root, sprint) {
  const lock = JSON.parse(readFileSync(join(root, sprintDir(sprint), "LOCK.json"), "utf8"));
  const rank = (f) => { const l = levelOf(join(root, sprintDir(sprint), f)); return l ? LEVELS.indexOf(l) : LEVELS.length; };
  const files = liveChecks(lock).map((c) => c.file).sort((a, b) => rank(a) - rank(b));
  const run = (f) => [...(RUNNERS[f.slice(f.lastIndexOf("."))] ?? []), `${RUNNERS[f.slice(f.lastIndexOf("."))] ? "" : "./"}${sprintDir(sprint)}/${f}`].join(" ");
  const launch = existsSync(join(root, ".onus", "surface.md")) ? launchLine(readFileSync(join(root, ".onus", "surface.md"), "utf8")) : null;
  return [...(launch ? [launch] : []), ...files.map(run)].map((c) => `\`${c}\``);
}

/**
 * The facts of the page of one request: its form, its "Look at these" (the source lines, not cut), its Next. With no
 * page (a fail, no evidence, evidence of another state), a Stop: one line, exit 1. `anyState` skips the work-state
 * test: on a sprint branch each request was verified at its own, earlier, work state (revision 13, item 2).
 */
export function briefFacts(root, sprint, { anyState = false } = {}) {
  const file = `evidence/${sprint}.md`, path = join(root, file);
  if (!existsSync(path)) throw new Stop(`brief: no ${file}. Run onus verify ${sprint}.`);
  const text = readFileSync(path, "utf8");
  const m = /^\*\*(\w+)(?:: (.*?))?\*\* · \d+ of \d+ checks pass · head (\w+)(\+changes)? · plan (\w+) · lock \w+$/m.exec(text);
  if (!m) throw new Stop(`brief: ${file} has no result line. Run onus verify ${sprint}.`);
  const [, result, note, head, dirty, plan] = m;
  if (!anyState && !text.split("\n").includes(stateLine(workState(root)))) throw new Stop(`brief: ${file} is of another work state. Run onus verify ${sprint}.`);
  if (result === "fail") throw new Stop(`brief: fail, these did not pass: ${failedIn(text).join(", ") || lastFailing(root, sprint).join(", ") || "see the evidence"}. Evidence: ${file}`);
  const decidedFile = `evidence/${sprint}/decided.md`;
  const decided = decidedLines(existsSync(join(root, decidedFile)) ? readFileSync(join(root, decidedFile), "utf8") : "");
  const look = [...mdPart(text, "No check proves these"), ...mdPart(text, "Voided checks"), ...decided.faults.map((f) => `- ${f}`)];
  const form = result === "pass" ? (look.length ? BRIEF_FORMS.look(look.length) : BRIEF_FORMS.safe) : BRIEF_FORMS[result] ?? result;
  const blocked = () => {
    const why = blockedReason(existsSync(join(root, sprintDir(sprint), "BLOCKED.md")) ? readFileSync(join(root, sprintDir(sprint), "BLOCKED.md"), "utf8") : "");
    if (why) return why;
    const still = lastFailing(root, sprint).length ? lastFailing(root, sprint) : failedIn(text);
    return `${note || "no progress"}; these still fail: ${still.join(", ") || "see the evidence"}`;
  };
  const next = result === "tamper" ? `Do not merge: ${(mdPart(text, "Tamper")[0] ?? "").replace(/^- /, "")}`
    : result === "blocked" ? `The owner decides: ${blocked()}`
    : look.length ? `Read the ${look.length} lines of "Look at these", then merge or ask for a change.` : "Merge the PR.";
  return { file, head, dirty, plan, decided, decidedFile, look, form, next };
}

/** The parts of a page as lines: a part with no line is not shown; each line is cut last. */
const pageLines = (parts) => parts.filter(([, rows]) => rows.length).flatMap(([name, rows], i) => [...(i ? [""] : []), `## ${name}`, "", ...rows]).map(cutLine);

/** The page of one request, as lines. With no page (a fail, no evidence, evidence of another state), a Stop: one line, exit 1. */
export function brief(root, sprint) {
  const { file, head, dirty, plan, decided, decidedFile, look, form, next } = briefFacts(root, sprint);
  const diffAt = dirty ? null : head;
  return pageLines([
    ["The result and the action", [`**${form}**`]],
    ["What changed", limitPart(changedLines(root, plan, diffAt), `git diff --stat ${plan}${diffAt ? ` ${diffAt}` : ""}`).map((l) => `- ${l}`)],
    ["Look at these", limitPart(look, file).map((l) => (l.startsWith("- ") ? l : `- ${l}`))],
    ["Decided for you", limitPart(decided.choices, decidedFile).map((l) => `- ${l}`)],
    ["Next", [next]],
    ["Try it", limitPart(tryLines(root, sprint), file).map((l) => `- ${l}`)],
  ]);
}

// `onus brief --sprint [--base <ref>]`: the page of a sprint branch (plan, revision 13, item 2). Each line is a line of
// the page of one request, with `<sprint>: ` before it; the page makes no line of its own.
/** The order of the forms, from the worst: tamper, blocked, look first, safe to merge. */
export const formRank = (form) => (form === BRIEF_FORMS.tamper ? 0 : form === BRIEF_FORMS.blocked ? 1 : form === BRIEF_FORMS.safe ? 3 : 2);

/** The requests of the branch: each sprint whose acceptance/<sprint>/LOCK.json the branch adds against `base`. */
export function sprintRequests(root, base) {
  const out = tryPaths(root, "diff", "--diff-filter=A", "--name-only", `${base}...HEAD`);
  if (out === null) throw new Stop(`brief: git cannot compare HEAD with the base ${base}`);
  return out.map((f) => /^acceptance\/([^/]+)\/LOCK\.json$/.exec(f)?.[1]).filter(Boolean);
}

/** Rows { sprint, line } as lines `- <sprint>: <line>`: BRIEF_LINES at most, then `and N more: <the evidence files of the rest>`. */
const sprintPart = (rows) => limitPart(rows.map((r) => `${r.sprint}: ${r.line}`), [...new Set(rows.slice(BRIEF_LINES).map((r) => `evidence/${r.sprint}.md`))].join(", ")).map((l) => `- ${l}`);

/**
 * The page of the sprint branch, as lines. The requests are in the order of their forms, the worst first. A request
 * with no page is worst of all: a Stop with its one line (exit 1), and no page.
 */
export function sprintBrief(root, { base = "main" } = {}) {
  const names = sprintRequests(root, base);
  if (!names.length) throw new Stop(`brief: this branch adds no acceptance/<sprint>/LOCK.json against ${base}`);
  const count = `(${names.length} ${names.length === 1 ? "request" : "requests"})`;
  const pages = names.map((sprint) => {
    try { return { sprint, ...briefFacts(root, sprint, { anyState: true }) }; } catch (e) {
      if (!(e instanceof Stop)) throw e;
      return { sprint, none: e.message.replace(/^brief: /, "") };
    }
  });
  const none = pages.find((p) => p.none);
  if (none) throw new Stop(`brief: ${none.sprint}: ${none.none} ${count}`);
  pages.sort((a, b) => formRank(a.form) - formRank(b.form));
  const [worst] = pages, sum = pages.reduce((n, p) => n + p.look.length, 0);
  const form = formRank(worst.form) === 2 ? BRIEF_FORMS.look(sum) : worst.form;
  return pageLines([
    ["The result and the action", [`**${form} ${count}**`, ...sprintPart(pages.map((p) => ({ sprint: p.sprint, line: p.form })))]],
    ["Look at these", sprintPart(pages.flatMap((p) => p.look.map((l) => ({ sprint: p.sprint, line: l.replace(/^- /, "") }))))],
    ["Next", [`${worst.sprint}: ${worst.next}`]],
  ]);
}

// `onus lock <sprint> --void <file> --reason "<text>" [--replace <file>]`: a locked check with a wrong assertion goes
// out of the run. The lead runs it, after a new author subagent with no writer context decides (skills/onus/SKILL.md).
/** The voids of a lock, `{ file, reason, replace? }`, in order; [] for a lock of before the rule. */
export const voidsOf = (lock) => lock?.voids ?? [];

/** The checks that run, in order: the checks, the added checks and each replacement, with no voided check. */
export function liveChecks(lock) {
  const voided = new Set(voidsOf(lock).map((v) => v.file));
  const replacements = voidsOf(lock).filter((v) => v.replace).map((v) => ({ file: v.replace, failExit: v.failExit, failOutput: v.failOutput }));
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

/** In the clean copy `dir` of the plan commit: the sprint folder as the work tree of `root` has it. */
function sprintAsWorkTree(root, dir, sprint) {
  rmSync(join(dir, sprintDir(sprint)), { recursive: true, force: true });
  cpSync(join(root, sprintDir(sprint)), join(dir, sprintDir(sprint)), { recursive: true });
}

/**
 * `onus lock <sprint> --void <file> --reason "<text>" [--replace <file>]`. Refused, with no change to the lock: a
 * reason that is empty or not one line; a file that is not a locked check, or is voided already; a check that passes
 * now; a replacement that is not a new check file of the sprint, that states a weaker level than the voided check,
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
  if (now.pass) throw new Stop(`${file} passes now. A check that passes needs no void.`);
  const entry = { file, reason: why, voidExit: now.exit, voidOutput: now.output };
  if (replace) {
    if (!/^\d+-[^/]+$/.test(replace) || !existsSync(join(root, dir, replace))) throw new Stop(`--replace ${replace}: not a check file in ${dir} (<n>-<name>.<ext>)`);
    if (lock.files[replace]) throw new Stop(`--replace ${replace}: it is locked already. The replacement is a new check.`);
    const weak = levelFault(levelOf(join(root, dir, file)), levelOf(join(root, dir, replace)));
    if (weak) throw new Stop(`--replace ${replace} is refused: ${weak}`);
    const chain = lockVersions(root, sprint);
    if (!chain) throw new Stop(`the lock of ${dir} is in no commit: make the plan commit first`);
    const copy = realpathSync(mkdtempSync(join(tmpdir(), "onus-void-")));
    let run;
    try {
      git(root, "worktree", "add", "--detach", "--force", copy, chain.plan);
      sprintAsWorkTree(root, copy, sprint);
      run = refuse(replace, runCheck(copy, `${dir}/${replace}`, timeoutMs));
    } finally {
      tryGit(root, "worktree", "remove", "--force", copy);
      rmSync(copy, { recursive: true, force: true });
    }
    if (run.pass) throw new Stop(`--replace ${replace} passes at the plan commit. A replacement must fail before the work.`);
    lock.files[replace] = createHash("sha256").update(readFileSync(join(root, dir, replace))).digest("hex");
    Object.assign(entry, { replace, failExit: run.exit, failOutput: run.output });
  }
  lock.voids = [...voidsOf(lock), entry];
  writeFileSync(path, `${JSON.stringify(lock, null, 2)}\n`);
  return { file, replace, id: createHash("sha256").update(readFileSync(path)).digest("hex").slice(0, 12) };
}

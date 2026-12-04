// Onus, beside the core: the gate of a pull request and the additions.
// scripts/onus.mjs hands the command line to `main` here.
//
//   onus ci --base <ref> [--memory <dir>] [--require-sprint]   verify each sprint the pull request touches
//   onus note <file>                                           check a sprint note: its length, its parts, its evidence
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { EXIT, Stop, flag, git, lines, runCheck, sprintDir, tryGit, verify } from "./onus.mjs";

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
  // A sprint note that the pull request changes must be a good note.
  for (const f of changed.filter((c) => /^notes\/[^/]+\.md$/.test(c) && existsSync(join(root, c)))) {
    const faults = noteFaults(root, readFileSync(join(root, f), "utf8"));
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

export function main(command, args, root, timeoutMs) {
  if (command === "ci") {
    const base = flag(args, "--base");
    const memory = flag(args, "--memory");
    if (!base) throw new Stop("usage: onus ci --base <ref> [--memory <dir>] [--require-sprint]");
    const r = ci(root, { base, memory, requireSprint: flag(args, "--require-sprint", false), timeoutMs });
    console.log(`ci: ${r.result}, ${r.sprints.length} ${r.sprints.length === 1 ? "sprint" : "sprints"} in this pull request${r.sprints.length ? `: ${r.sprints.join(", ")}` : ""}`);
    return r.exit;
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

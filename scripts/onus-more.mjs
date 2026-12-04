// Onus, beside the core: the gate of a pull request and the additions.
// scripts/onus.mjs hands the command line to `main` here.
//
//   onus ci --base <ref> [--memory <dir>] [--require-sprint]   verify each sprint the pull request touches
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
  // With --require-sprint, a pull request that changes more than documents must bring a sprint.
  if (requireSprint && !sprints.length && !changed.every((f) => /\.md$|^docs\//.test(f))) results.push("fail");
  const result = ["tamper", "fail", "blocked"].find((x) => results.includes(x)) ?? "pass";
  return { result, exit: EXIT[result], sprints };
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
  throw new Stop(`no command ${command}`);
}

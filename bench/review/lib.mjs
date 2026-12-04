// The review bench's parts: the case list, a workspace per review, the arms'
// skills, and the blind grading sheets. See bench/review/README.md.
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkout, cleanup } from "../lib/method.mjs";
import { git, must, run } from "../lib/proc.mjs";

export const REVIEW = dirname(fileURLToPath(import.meta.url));
export const ARMS = ["own", "verified-code-review", "cross-examine"];
/** verified-code-review is measured at this commit of its repository only. */
export const VCR = {
  repo: "https://github.com/jish0desarkar/agent-skills",
  sha: "e1a7eeef544a4ff5204910afdd81bfd45b896c0f",
  path: "skills/review/verified-code-review",
};

/** Case ids in holdout.txt. */
export function holdouts(file = join(REVIEW, "holdout.txt")) {
  return new Set(readFileSync(file, "utf8").split("\n").filter((l) => l.trim() && !l.startsWith("#")).map((l) => l.split(/\s+/)[0]));
}

/** The case list, each case marked holdout or not. */
export function loadCases(file = join(REVIEW, "cases.json"), holdoutFile = join(dirname(file), "holdout.txt")) {
  const held = holdouts(holdoutFile);
  return JSON.parse(readFileSync(file, "utf8")).cases.map((c) => ({ ...c, holdout: held.has(c.id) }));
}

/**
 * A git directory holding the case's commits: the repository itself when it
 * is a local path, else a blobless bare clone kept under `mirrors`. Only git
 * reads: nothing of the project is installed or run.
 */
export function source(c, mirrors) {
  if (!/^https?:\/\//.test(c.repo)) return c.repo;
  const dir = join(mirrors, c.repo.replace(/^https?:\/\//, "").replace(/[^\w.-]+/g, "_"));
  if (!existsSync(dir)) must("git", ["clone", "-q", "--bare", "--filter=blob:none", c.repo, dir]);
  if (run("git", ["-C", dir, "cat-file", "-e", `${c.merge}^{commit}`]).code !== 0) must("git", ["-C", dir, "fetch", "-q", "origin", c.merge]);
  return dir;
}

function extract(src, rev, dir) {
  const tar = join(mkdtempSync(join(tmpdir(), "review-tar-")), "tree.tar");
  must("git", ["-C", src, "archive", "--format=tar", "-o", tar, rev]);
  must("tar", ["-xf", tar, "-C", dir]);
  rmSync(dirname(tar), { recursive: true, force: true });
}

/** Agent files a project may track; every arm's workspace drops them so only the arm's skill differs. */
export const AGENT_FILES = /(^|\/)(\.claude|\.agents)(\/|$)|(^|\/)(AGENTS|CLAUDE)\.md$/;

/**
 * Removes the agent files `rev` tracks from its extracted tree in `dir`.
 * The paths come from git, never from walking the disk, so a tracked link
 * (`up -> ..`, an absolute path) is not followed; rmSync removes a link
 * itself, not its target, so a linked agent file leaves nothing behind.
 */
function stripAgentFiles(src, rev, dir) {
  for (const rel of must("git", ["-C", src, "ls-tree", "-r", "-t", "--name-only", "-z", rev]).split("\0")) {
    if (rel && AGENT_FILES.test(rel)) rmSync(join(dir, rel), { recursive: true, force: true });
  }
}

/**
 * A fresh repository with two commits: the PR's base on `main` and its head
 * on `pr`. Built from tree snapshots, so no later commit (the fix) is in it.
 * The PR's message goes in PULL_REQUEST.md, which git ignores. The
 * project's own agent files (AGENT_FILES) are left out of both commits.
 */
export function workspace(c, src) {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "review-")));
  git(dir, ["init", "-q"]);
  extract(src, `${c.merge}^`, dir);
  stripAgentFiles(src, `${c.merge}^`, dir);
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-q", "--allow-empty", "-m", "base"]);
  git(dir, ["checkout", "-q", "-b", "pr"]);
  git(dir, ["rm", "-rq", "--ignore-unmatch", "."]);
  extract(src, c.merge, dir);
  stripAgentFiles(src, c.merge, dir);
  const message = must("git", ["-C", src, "log", "-1", "--format=%B", c.merge]).trim();
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-q", "--allow-empty", "-m", message.split("\n")[0]]);
  writeFileSync(join(dir, ".git/info/exclude"), ".claude/\n.agents/\nPULL_REQUEST.md\nREVIEW.md\n");
  writeFileSync(join(dir, "PULL_REQUEST.md"), `# ${message}\n`);
  return dir;
}

/**
 * Throws if the arm cannot be installed with these options: run.mjs calls it
 * for every arm before the first review, so no paid review runs first.
 */
export function checkArm(arm, opts) {
  if (arm === "own") return;
  if (arm === "verified-code-review") {
    if (!opts.vcr) throw new Error("verified-code-review: pass --vcr <checkout of agent-skills at the pinned commit>");
    const r = run("git", ["-C", opts.vcr, "rev-parse", "HEAD"]);
    if (r.code !== 0) throw new Error(`verified-code-review: ${opts.vcr} is not a git checkout`);
    const sha = r.stdout.trim();
    if (sha !== VCR.sha) throw new Error(`verified-code-review: ${opts.vcr} is at ${sha}, the bench pins ${VCR.sha}`);
    if (!existsSync(join(opts.vcr, VCR.path))) throw new Error(`verified-code-review: no ${VCR.path} in ${opts.vcr}`);
  } else if (arm === "cross-examine") {
    const ref = opts.ref ?? "worktree";
    const ok = ref === "worktree" ? (existsSync(join(opts.repo, "bench/legacy/skills/cross-examine")) || existsSync(join(opts.repo, "skills/cross-examine"))) : ["bench/legacy/skills", "skills"].some((d) => run("git", ["cat-file", "-e", `${ref}:${d}/cross-examine`], { cwd: opts.repo }).code === 0);
    if (!ok) throw new Error(`cross-examine@${ref}: no skills/cross-examine there`);
  } else throw new Error(`unknown arm ${arm}; one of ${ARMS.join(", ")}`);
}

/**
 * Puts the arm's skill in the workspace (`.claude/skills` and
 * `.agents/skills`). Returns the skill's name, or null for `own`.
 * `opts.repo` is this checkout; `opts.ref` the cross-examine ref;
 * `opts.vcr` a verified-code-review checkout at VCR.sha.
 */
export function installArm(arm, dir, opts) {
  checkArm(arm, opts);
  if (arm === "own") return null;
  let from;
  let method = null;
  if (arm === "verified-code-review") from = join(opts.vcr, VCR.path);
  else {
    method = checkout(opts.repo, opts.ref ?? "worktree");
    from = join(method.dir, "skills/cross-examine");
  }
  for (const d of [".claude/skills", ".agents/skills"]) {
    mkdirSync(join(dir, d), { recursive: true });
    cpSync(from, join(dir, d, arm), { recursive: true });
  }
  if (method) cleanup(method);
  return arm;
}

/** The same words for every arm, plus which skill to use. */
export function prompt(skill) {
  return readFileSync(join(REVIEW, "prompt.md"), "utf8")
    .replace("{{use}}", skill ? `Use the \`${skill}\` skill for this review.` : "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Removes what names an arm from a review, so the grader cannot tell which wrote it. */
export function redact(text) {
  return text
    .replace(/^.*_?Review by an independent agent.*$/gim, "[line removed: names the arm]")
    .replace(/verified[- ]code[- ]review|cross[- ]examine|agent-skills|\bonus\b/gi, "[arm]");
}

/** A grading sheet: the answer key and the redacted review, no arm name. */
export function sheet(id, c, review) {
  const bugs = c.bugs.map((b, i) => `${i + 1}. ${b}\nverdict: `).join("\n\n");
  return `# Review sheet ${id}

Case ${c.id}: ${c.pr}
Answer key: ${c.fix ?? "none (a control: no known bug)"}

Fill each \`verdict:\` with caught, partial or missed. Count the review's
other blocking findings: \`false positives\` are wrong or unproven, \`noise\`
are true but do not matter for merging.

## Known bugs

${bugs || "None."}

## Other findings

false positives:
noise:

## The review

${redact(review).trim() || "(empty: the arm wrote no REVIEW.md)"}
`;
}

/**
 * What a filled sheet says; `graded` is false until every field is filled.
 * Only the grader's part is read: nothing in the pasted review counts.
 */
export function readSheet(sheetText) {
  const end = sheetText.indexOf("\n## The review\n");
  const text = end === -1 ? sheetText : sheetText.slice(0, end);
  const verdicts = [...text.matchAll(/^verdict:[ \t]*(\S*)/gm)].map((m) => m[1].toLowerCase());
  const count = (k) => {
    const m = text.match(new RegExp(`^${k}:[ \\t]*(\\d+)`, "m"));
    return m ? Number(m[1]) : null;
  };
  const fp = count("false positives");
  const noise = count("noise");
  const ok = verdicts.every((v) => ["caught", "partial", "missed"].includes(v));
  const n = (v) => verdicts.filter((x) => x === v).length;
  return { graded: ok && fp !== null && noise !== null, known: verdicts.length, caught: n("caught"), partial: n("partial"), falsePositives: fp ?? 0, noise: noise ?? 0 };
}

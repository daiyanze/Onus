// The method a trial installs: Onus's skills and templates at a git ref (or
// the working tree), turned into the files an adopted project would have.
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { must, run } from "./proc.mjs";

/** The skill a prompt or rule means, by role. Names changed across versions. */
export const ROLES = {
  issue: ["take-case", "next"],
  run: ["docket", "long-run"],
  review: ["cross-examine", "pr-review", "review"],
  plan: ["brief"],
};

/**
 * The four arms of the decisive bench (`docs/plans/decisive-bench.md`,
 * "Arms"): two switches, the method files and the independent review.
 * `promptLines(review, theme)` gives the lines added to the shared prompt
 * where the skill line goes: `review` is the review skill this version
 * installed (`resolveRoles`), `theme` whether the checkpoint is a theme.
 */
export const ARMS = {
  none: { methodFiles: false, review: false, promptLines: () => [] },
  onus: { methodFiles: true, review: true, promptLines: () => [] },
  "onus-noreview": { methodFiles: true, review: false, promptLines: () => [] },
  "review-only": {
    methodFiles: false, review: true,
    promptLines: (review, theme) => [`${theme ? "Before you write `STATUS.md`" : "Before you finish"}, have a separate agent with no context review the work with the \`${review}\` skill. Fix what it proves.`],
  },
};

/** The line that switches the independent review off in `onus-noreview`. */
export const NO_REVIEW = "The owner runs reviews in another session. Start no review agent.";

/** Where the skills of the old arms are since the product kept only its three skills. Older refs have them in `skills/`. */
const LEGACY = "bench/legacy/skills";

/** Extracts `skills/` (and `bench/fixture-rules/` when the ref has it) at `ref`. */
export function checkout(repo, ref) {
  const dir = mkdtempSync(join(tmpdir(), "onus-method-"));
  if (ref === "worktree") {
    const from = existsSync(join(repo, LEGACY)) ? LEGACY : "skills";
    cpSync(join(repo, from), join(dir, "skills"), { recursive: true });
    if (existsSync(join(repo, "bench/fixture-rules"))) {
      cpSync(join(repo, "bench/fixture-rules"), join(dir, "bench/fixture-rules"), { recursive: true });
    }
    const version = JSON.parse(readFileSync(join(repo, "package.json"), "utf8")).version;
    const sha = must("git", ["rev-parse", "--short=7", "HEAD"], { cwd: repo }).trim();
    const dirty = run("git", ["status", "--porcelain", "--", from, "bench/fixture-rules"], { cwd: repo }).stdout.trim() !== "";
    return { dir, ref, label: `${version}+${sha}${dirty ? "-dirty" : ""}`, sha };
  }
  const sha = must("git", ["rev-parse", "--short=7", `${ref}^{commit}`], { cwd: repo }).trim();
  const legacy = run("git", ["cat-file", "-e", `${sha}:${LEGACY}`], { cwd: repo }).code === 0;
  const paths = [legacy ? LEGACY : "skills"];
  if (run("git", ["cat-file", "-e", `${sha}:bench/fixture-rules`], { cwd: repo }).code === 0) paths.push("bench/fixture-rules");
  const tar = join(dir, "method.tar");
  must("git", ["archive", "--format=tar", "-o", tar, sha, ...paths], { cwd: repo });
  must("tar", ["-xf", tar, "-C", dir]);
  rmSync(tar);
  if (legacy) cpSync(join(dir, LEGACY), join(dir, "skills"), { recursive: true });
  const version = JSON.parse(must("git", ["show", `${sha}:package.json`], { cwd: repo })).version;
  return { dir, ref, label: `${version}+${sha}`, sha };
}

/** Which skill name this version uses for each role. */
export function resolveRoles(skillsDir) {
  const have = new Set(readdirSync(skillsDir));
  const out = {};
  for (const [role, names] of Object.entries(ROLES)) out[role] = names.find((n) => have.has(n)) ?? null;
  return out;
}

/** The goal step in a theme's rules, naming only skills this version has. */
function goal(roles) {
  if (roles.plan && roles.run) return `Plan the goal with the \`${roles.plan}\` skill, then carry it out with the \`${roles.run}\` skill.`;
  return roles.run ? `Carry out the goal with the \`${roles.run}\` skill.` : "Carry out the goal.";
}

const fill = (text, roles) =>
  text
    .replace(/\{\{skill:(\w+)\}\}/g, (_, r) => roles[r] ?? r)
    .replace(/\{\{goal\}\}/g, goal(roles))
    .replace(/\{\{skills\}\}/g, Object.values(roles).filter(Boolean).map((n) => `\`${n}\``).join(", "));

/**
 * Writes the method into `workspace`: AGENTS.md, CLAUDE.md, docs/, and every
 * skill in .claude/skills with .agents/skills linking to it.
 * `fallbackRules` is used when the ref has no bench/fixture-rules, and always
 * with `force` (a theme brings rules for a new project).
 */
export function install(method, workspace, fallbackRules, { force = false, arm = "onus" } = {}) {
  if (arm === "review-only") return installReviewOnly(method, workspace);
  const skills = join(method.dir, "skills");
  const roles = resolveRoles(skills);
  const templates = readdirSync(skills)
    .map((s) => join(skills, s, "templates"))
    .find((t) => existsSync(join(t, "CLAUDE.template.md")));
  if (!templates) throw new Error(`no templates in ${method.ref}`);
  const own = join(method.dir, "bench/fixture-rules");
  const rulesDir = !force && existsSync(own) ? own : fallbackRules;
  const rules = (f) => readFileSync(join(rulesDir, f), "utf8");

  mkdirSync(join(workspace, ".claude"), { recursive: true });
  cpSync(skills, join(workspace, ".claude/skills"), { recursive: true });
  mkdirSync(join(workspace, ".agents"), { recursive: true });
  symlinkSync("../.claude/skills", join(workspace, ".agents/skills"));

  const noReview = arm === "onus-noreview";
  const agents = fill(rules("AGENTS.md"), roles);
  const dev = development(readFileSync(join(templates, "docs/development.md"), "utf8"), rules("review-checklist.md"));
  writeFileSync(join(workspace, "AGENTS.md"), noReview ? withoutReview(agents) : agents);
  writeFileSync(join(workspace, "CLAUDE.md"), readFileSync(join(templates, "CLAUDE.template.md"), "utf8"));
  mkdirSync(join(workspace, "docs"), { recursive: true });
  writeFileSync(join(workspace, "docs/lessons.md"), readFileSync(join(templates, "docs/lessons.md"), "utf8"));
  writeFileSync(join(workspace, "docs/development.md"), noReview ? withoutReviewStep(dev) : dev);
  const added = [".claude/skills", "AGENTS.md", "CLAUDE.md", "docs/lessons.md", "docs/development.md"];
  return { roles, rulesFrom: force ? "theme" : rulesDir === own ? method.label : "fallback", addedBytes: added.reduce((t, p) => t + bytes(join(workspace, p)), 0) };
}

/** `review-only`: the review skill alone, no rules and no docs. */
function installReviewOnly(method, workspace) {
  const roles = resolveRoles(join(method.dir, "skills"));
  if (!roles.review) throw new Error(`no review skill in ${method.ref}`);
  mkdirSync(join(workspace, ".claude/skills"), { recursive: true });
  cpSync(join(method.dir, "skills", roles.review), join(workspace, ".claude/skills", roles.review), { recursive: true });
  mkdirSync(join(workspace, ".agents"), { recursive: true });
  symlinkSync("../.claude/skills", join(workspace, ".agents/skills"));
  const only = { issue: null, run: null, review: roles.review, plan: null };
  return { roles: only, rulesFrom: "none", addedBytes: bytes(join(workspace, ".claude/skills")) };
}

/** AGENTS.md with its review step (a numbered item naming a separate review agent) replaced by `NO_REVIEW`. */
export function withoutReview(text) {
  const out = text.replace(/^(\d+)\. A separate review agent[^\n]*(?:\n {3,}[^\n]+)*/m, (_, n) => `${n}. ${NO_REVIEW}`);
  if (out === text) throw new Error("onus-noreview: no review step found in AGENTS.md");
  return out;
}

/** development.md with its step 6 (Review) replaced by `NO_REVIEW`. */
export function withoutReviewStep(text) {
  const out = text.replace(/^6\. \*\*Review\.\*\*[^\n]*(?:\n {3,}[^\n]+)*/m, `6. **Review.** ${NO_REVIEW}`);
  if (out === text) throw new Error("onus-noreview: no step 6 (Review) in docs/development.md");
  return out;
}

/** Bytes of a file, or of every file under a directory. */
function bytes(p) {
  const s = statSync(p);
  return s.isDirectory() ? readdirSync(p).reduce((t, n) => t + bytes(join(p, n)), 0) : s.size;
}

/** The template with the fixture's label and review checklist filled in. */
export function development(template, checklist) {
  let text = template.replaceAll("<agent label>", "agent-ok");
  const start = text.indexOf("## Review checklist");
  if (start !== -1) {
    const end = text.indexOf("\n## ", start + 1);
    const section = text.slice(start, end === -1 ? undefined : end);
    const kept = section.split("\n").filter((l) => !/^\d+\.\s+</.test(l)).join("\n").trimEnd();
    text = text.slice(0, start) + `${kept}\n\n${checklist.trim()}\n` + (end === -1 ? "" : text.slice(end));
  }
  return text;
}

export function cleanup(method) {
  rmSync(method.dir, { recursive: true, force: true });
}


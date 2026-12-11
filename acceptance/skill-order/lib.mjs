// Shared by the checks of skill-order. Reads skills/onus/SKILL.md and gives the part a lead reads before step 1
// (after the frontmatter, before the "## Steps" heading or the first numbered item), cut into paragraphs, each as
// one line. workspace() makes a temporary project root laid out as the bench's plugin install lays it out
// (bench/lib/method.mjs installPlugin): the skill in .claude/skills/onus, .agents/skills linking to it, and the
// scripts of the plugin in scripts/. It is removed when the check ends.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

export const ROOT = resolve(process.env.ONUS_ROOT || process.cwd());
export const SKILL = "skills/onus/SKILL.md";
export const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && !k.startsWith("ONUS_")));
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

export const fail = (m) => { console.log(`FAIL: ${m}`); process.exit(1); };
export const setup = (m) => { console.log(`SETUP: ${m}`); process.exit(2); };

/** The text a lead reads before step 1 of a SKILL.md text. */
export function before1(text) {
  const body = text.replace(/\r\n/g, "\n").replace(/^---\n[\s\S]*?\n---\n/, "");
  const lines = body.split("\n");
  const end = lines.findIndex((l) => /^#{1,6}\s+steps\b/i.test(l) || /^\s{0,3}1[.)]\s/.test(l));
  return lines.slice(0, end < 0 ? lines.length : end).join("\n");
}
/** Paragraphs (blank-line or list-item separated), each as one line. */
export const paras = (text) => text.split(/\n\s*\n|\n(?=\s*(?:\d+[.)]|[-*])\s)/).map((p) => p.replace(/\s+/g, " ").trim()).filter(Boolean);
export const readSkill = (root = ROOT) => {
  const p = join(root, SKILL);
  if (!existsSync(p)) setup(`${SKILL} is missing`);
  return readFileSync(p, "utf8");
};
/** The code spans of a paragraph. */
export const spans = (p) => [...p.matchAll(/`([^`]+)`/g)].map((m) => m[1].trim());
export const NOT = /\b(never|not|no|nothing|none|nor|don't|do not|neither)\b|n't\b/i;

/** A project root as the plugin install lays it out; returns its path. */
export function workspace() {
  const ws = realpathSync(mkdtempSync(join(tmpdir(), "onus-so-")));
  dirs.push(ws);
  const run = (cmd, args) => {
    const r = spawnSync(cmd, args, { cwd: ws, env, encoding: "utf8" });
    if (r.status !== 0) setup(`${cmd} ${args.join(" ")} in the temporary project: exit ${r.status} ${r.stderr}`);
  };
  run("git", ["init", "-q", "-b", "main"]);
  run("git", ["-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "--allow-empty", "-m", "init"]);
  mkdirSync(join(ws, ".claude/skills"), { recursive: true });
  cpSync(join(ROOT, "skills/onus"), join(ws, ".claude/skills/onus"), { recursive: true });
  mkdirSync(join(ws, ".agents"), { recursive: true });
  symlinkSync("../.claude/skills", join(ws, ".agents/skills"));
  mkdirSync(join(ws, "scripts"), { recursive: true });
  for (const f of ["onus.mjs", "onus-more.mjs", "onus-probe.mjs"]) {
    if (!existsSync(join(ROOT, "scripts", f))) setup(`scripts/${f} is missing in the repository`);
    cpSync(join(ROOT, "scripts", f), join(ws, "scripts", f));
  }
  return ws;
}
/** Runs a shell command line, as a lead would type it, in `cwd`. */
export const sh = (line, cwd) => spawnSync("sh", ["-c", line], { cwd, env, encoding: "utf8" });

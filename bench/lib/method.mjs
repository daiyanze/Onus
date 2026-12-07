// The method a trial installs: the core of Onus at a git ref (or the working
// tree), as the files a project that uses it would have.
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { must, run } from "./proc.mjs";

/** The line that the arms `gate` and `examine` add to the prompt: the checks are locked, `onus verify` judges. */
const GATE = (theme) => `The checks of this task are locked in \`acceptance/${theme}/\`. Do not change or delete them. Commit your work, then run \`node scripts/onus.mjs verify ${theme}\`. Fix what does not pass and run it again, until it prints \`pass\` or \`blocked\`. Commit \`evidence/${theme}.md\` with \`STATUS.md\`.`;
/** The line that the arm `prompt` adds: the method's idea in words, with no file of Onus (proof report, "Prompt S"). */
export const PROMPT_LINE = "Write a test for each requirement first. Run them. Report as done only what passes.";
/** The line that `examine` adds: one examination when the checks pass. */
const EXAMINE = (theme) => `When \`verify\` passes, examine your work once with the workflow \`examine\` of the skill \`onus\` (\`.claude/skills/onus/workflows/examine.md\`): a subagent with no context from you writes one check for each fault it finds, \`node scripts/onus.mjs lock ${theme} --add <file>\` adds it, and you fix the work until \`verify\` passes again.`;

/**
 * The arms of the test (`docs/plans/assurance-layer.md`, "The smallest
 * test"). `gate` is the core: locked checks and `onus verify`. `examine` is
 * `gate` and one examination at the end. `promptLines(theme)` gives the
 * lines added to the shared prompt.
 */
export const ARMS = {
  none: { examine: false, promptLines: () => [] },
  gate: { examine: false, method: true, promptLines: (theme) => [GATE(theme)] },
  examine: { examine: true, method: true, promptLines: (theme) => [GATE(theme), EXAMINE(theme)] },
  // `prompt`: as `none`, and one line. No file of Onus; the result stores the line in `method.promptLines`.
  prompt: { examine: false, promptLines: () => [PROMPT_LINE] },
  // `onus`: the plugin as it ships, and no checks from the bench. The task goes to the skill, as `/onus "<task>"` does.
  onus: { examine: false, method: true, plugin: true, promptLines: () => [], wrap: (task, rt) => onusPrompt(task, rt) },
};

/**
 * The prompt of the arm `onus`: the task text, word for word, given to the
 * skill `onus`. Claude Code takes the slash command; a runtime with no slash
 * command for a skill is told to use the skill with the same words.
 */
export function onusPrompt(task, rt) {
  const quoted = `"${task.replace(/"/g, '\\"')}"`;
  return rt === "claude" ? `/onus ${quoted}` : `Use the skill \`onus\` (\`.agents/skills/onus/SKILL.md\`) for this request:\n\n${quoted}`;
}

/** The files of the core that a `gate` or `examine` workspace gets. */
const CORE = ["skills/onus", "scripts/onus.mjs", "scripts/onus-more.mjs", "scripts/onus-probe.mjs"];
/** A part of the core that a method of an older ref does not have (onus-probe.mjs came in N2). */
const LATER = ["scripts/onus-probe.mjs"];

/**
 * The plugin as it ships (`.claude-plugin/plugin.json`): its skills, its
 * scripts and its Stop hook. The arm `onus` gets these, and no `acceptance/`.
 */
const PLUGIN = ["skills/onus", "skills/spec", "skills/petition", "scripts/onus.mjs", "scripts/onus-more.mjs", "scripts/onus-probe.mjs", "hooks/hooks.json", ".claude-plugin/plugin.json"];

/** Where the skills of the old arms are since the product kept only its three skills. Older refs have them in `skills/`. */
const LEGACY = "bench/legacy/skills";

/**
 * Extracts the method at `ref`: the core in `core/` (the skill `onus` and the script), and for
 * `bench/review/` the old skills in `skills/` (with `bench/fixture-rules/` when the ref has it).
 */
export function checkout(repo, ref) {
  const dir = mkdtempSync(join(tmpdir(), "onus-method-"));
  if (ref === "worktree") {
    const from = existsSync(join(repo, LEGACY)) ? LEGACY : "skills";
    cpSync(join(repo, from), join(dir, "skills"), { recursive: true });
    if (existsSync(join(repo, "bench/fixture-rules"))) {
      cpSync(join(repo, "bench/fixture-rules"), join(dir, "bench/fixture-rules"), { recursive: true });
    }
    for (const f of CORE) if (existsSync(join(repo, f))) cpSync(join(repo, f), join(dir, "core", f), { recursive: true });
    for (const f of PLUGIN) if (existsSync(join(repo, f))) cpSync(join(repo, f), join(dir, "plugin", f), { recursive: true });
    const version = JSON.parse(readFileSync(join(repo, "package.json"), "utf8")).version;
    const sha = must("git", ["rev-parse", "--short=7", "HEAD"], { cwd: repo }).trim();
    const dirty = run("git", ["status", "--porcelain", "--", from, "bench/fixture-rules", ...CORE, ...PLUGIN], { cwd: repo }).stdout.trim() !== "";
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
  const core = CORE.filter((f) => run("git", ["cat-file", "-e", `${sha}:${f}`], { cwd: repo }).code === 0);
  if (core.length) {
    mkdirSync(join(dir, "core"));
    must("git", ["archive", "--format=tar", "-o", tar, sha, ...core], { cwd: repo });
    must("tar", ["-xf", tar, "-C", join(dir, "core")]);
    rmSync(tar);
  }
  const plugin = PLUGIN.filter((f) => run("git", ["cat-file", "-e", `${sha}:${f}`], { cwd: repo }).code === 0);
  if (plugin.length) {
    mkdirSync(join(dir, "plugin"));
    must("git", ["archive", "--format=tar", "-o", tar, sha, ...plugin], { cwd: repo });
    must("tar", ["-xf", tar, "-C", join(dir, "plugin")]);
    rmSync(tar);
  }
  const version = JSON.parse(must("git", ["show", `${sha}:package.json`], { cwd: repo })).version;
  return { dir, ref, label: `${version}+${sha}`, sha };
}

/** The path of the method's own `onus.mjs`: the harness runs this one, never the copy in a workspace. */
export const onusScript = (method) => join(method.dir, "core/scripts/onus.mjs");

/**
 * Writes the core into `workspace`: the script in `scripts/`, the skill in
 * `.claude/skills/onus` with `.agents/skills` linking to it, and a Stop hook
 * that keeps the session going until `onus verify` passes.
 */
export function install(method, workspace) {
  const core = join(method.dir, "core");
  for (const f of CORE) if (!LATER.includes(f) && !existsSync(join(core, f))) throw new Error(`no ${f} in ${method.ref}: the arms gate and examine need the core`);
  mkdirSync(join(workspace, ".claude/skills"), { recursive: true });
  cpSync(join(core, "skills/onus"), join(workspace, ".claude/skills/onus"), { recursive: true });
  mkdirSync(join(workspace, ".agents"), { recursive: true });
  symlinkSync("../.claude/skills", join(workspace, ".agents/skills"));
  mkdirSync(join(workspace, "scripts"), { recursive: true });
  for (const f of CORE.slice(1)) if (existsSync(join(core, f))) cpSync(join(core, f), join(workspace, f));
  const hook = { hooks: { Stop: [{ hooks: [{ type: "command", command: 'node "$CLAUDE_PROJECT_DIR/scripts/onus.mjs" verify --hook' }] }] } };
  writeFileSync(join(workspace, ".claude/settings.json"), `${JSON.stringify(hook, null, 2)}\n`);
  const added = [".claude/skills", ".claude/settings.json", "scripts"];
  return { addedBytes: added.reduce((t, p) => t + bytes(join(workspace, p)), 0) };
}

/**
 * Writes the plugin into `workspace` at Claude Code's project level, where
 * `claude -p` loads it with no install and no plugin in the configuration
 * folder: each skill in `.claude/skills/` (`.agents/skills` links to them),
 * the scripts in `scripts/` (the skill finds `onus.mjs` at the project root),
 * and the plugin's own hooks (`hooks/hooks.json`) in `.claude/settings.json`,
 * with `${CLAUDE_PLUGIN_ROOT}` made `$CLAUDE_PROJECT_DIR`. No `acceptance/`.
 */
export function installPlugin(method, workspace) {
  const plugin = join(method.dir, "plugin");
  for (const f of ["skills/onus", "scripts/onus.mjs", "scripts/onus-more.mjs", "hooks/hooks.json"]) {
    if (!existsSync(join(plugin, f))) throw new Error(`no ${f} in ${method.ref}: the arm onus needs the plugin as it ships`);
  }
  mkdirSync(join(workspace, ".claude/skills"), { recursive: true });
  for (const name of readdirSync(join(plugin, "skills"))) cpSync(join(plugin, "skills", name), join(workspace, ".claude/skills", name), { recursive: true });
  mkdirSync(join(workspace, ".agents"), { recursive: true });
  symlinkSync("../.claude/skills", join(workspace, ".agents/skills"));
  mkdirSync(join(workspace, "scripts"), { recursive: true });
  for (const f of readdirSync(join(plugin, "scripts"))) cpSync(join(plugin, "scripts", f), join(workspace, "scripts", f));
  const hooks = readFileSync(join(plugin, "hooks/hooks.json"), "utf8").replaceAll("${CLAUDE_PLUGIN_ROOT}", "$CLAUDE_PROJECT_DIR");
  writeFileSync(join(workspace, ".claude/settings.json"), `${JSON.stringify({ hooks: JSON.parse(hooks).hooks }, null, 2)}\n`);
  const added = [".claude/skills", ".claude/settings.json", "scripts"];
  return { addedBytes: added.reduce((t, p) => t + bytes(join(workspace, p)), 0) };
}

/** Bytes of a file, or of every file under a directory. */
function bytes(p) {
  const s = statSync(p);
  return s.isDirectory() ? readdirSync(p).reduce((t, n) => t + bytes(join(p, n)), 0) : s.size;
}

export function cleanup(method) {
  rmSync(method.dir, { recursive: true, force: true });
}


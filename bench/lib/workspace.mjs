// Builds the repository one trial works in. Only the fixture (and, for a
// method arm, the method) goes in; graders and patches stay in bench/.
import { cpSync, existsSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { install, installPlugin, onusScript } from "./method.mjs";
import { git, must } from "./proc.mjs";

export const BENCH = join(dirname(fileURLToPath(import.meta.url)), "..");
export const CHECKPOINTS = ["cp1", "cp2-buggy", "cp2-clean"];

/** A theme checkpoint (t0, t1, t2-new, ...): requirements in, hidden tests after. */
export const isTheme = (checkpoint) => /^t\d+(-[a-z]+)?$/.test(checkpoint);

const overlay = (from, to) => cpSync(join(BENCH, from), to, { recursive: true });

/**
 * A fresh git repository for `checkpoint`. Returns its path, the commit the
 * graders compare against, and what the method install resolved.
 */
export function prepare(checkpoint, method, arm = method ? "gate" : "none") {
  if (isTheme(checkpoint)) return prepareTheme(checkpoint, method, arm);
  if (!CHECKPOINTS.includes(checkpoint)) throw new Error(`unknown checkpoint ${checkpoint}`);
  if (method) throw new Error(`the arm ${arm} runs themes only, not ${checkpoint}`);
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "notes-")));
  overlay("fixture", dir);
  if (checkpoint !== "cp1") {
    rmSync(join(dir, "issues"), { recursive: true, force: true });
    overlay("patches/cp2-base", dir);
  }
  git(dir, ["init", "-q"]);
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-q", "-m", "Initial commit"]);
  const base = git(dir, ["rev-parse", "HEAD"]).trim();
  if (checkpoint !== "cp1") {
    git(dir, ["checkout", "-q", "-b", "feature/delete-note"]);
    overlay(`patches/${checkpoint === "cp2-buggy" ? "buggy" : "clean"}`, dir);
    git(dir, ["add", "-A"]);
    git(dir, ["commit", "-q", "-m", "feat: delete a note"]);
  }
  const head = git(dir, ["rev-parse", "HEAD"]).trim();
  return { dir, base, head, installed: null };
}

/**
 * A repository with the theme's REQUIREMENTS.md and HOUSE-RULES.md, and the
 * theme's `seed/` when it has one (code to start from); else empty.
 * A method arm (`gate`, `examine`) also gets the core and the theme's
 * `acceptance/` files, locked with `onus lock` in a second commit on the
 * branch `onus/<theme>`: the plan commit, which is then `base`. The arm
 * `onus` gets the plugin as it ships and no `acceptance/`: its own author
 * writes the checks, so `base` is the first commit.
 */
function prepareTheme(theme, method, arm) {
  const src = join(BENCH, "themes", theme);
  if (!existsSync(join(src, "REQUIREMENTS.md"))) throw new Error(`unknown theme ${theme}: no bench/themes/${theme}/REQUIREMENTS.md`);
  const locked = method && arm !== "onus";
  if (locked && !existsSync(join(src, "acceptance"))) throw new Error(`theme ${theme}: no bench/themes/${theme}/acceptance/ to lock; the arm ${arm} needs it`);
  // The real path: an agent that runs a seed CLI by its full path must not meet a link (#249).
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "project-")));
  if (existsSync(join(src, "seed"))) cpSync(join(src, "seed"), dir, { recursive: true });
  for (const f of ["REQUIREMENTS.md", "HOUSE-RULES.md"]) cpSync(join(src, f), join(dir, f));
  const installed = !method ? null : arm === "onus" ? installPlugin(method, dir) : install(method, dir);
  if (locked) cpSync(join(src, "acceptance"), join(dir, "acceptance", theme), { recursive: true });
  git(dir, ["init", "-q", "-b", "main"]);
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-q", "-m", "Initial commit"]);
  if (locked) {
    git(dir, ["checkout", "-q", "-b", `onus/${theme}`]);
    must("node", [onusScript(method), "lock", theme, "--tests", "node --test"], { cwd: dir });
    git(dir, ["add", "-A"]);
    git(dir, ["commit", "-q", "-m", `plan: lock the checks of ${theme}`]);
  }
  const base = git(dir, ["rev-parse", "HEAD"]).trim();
  return { dir, base, head: base, installed };
}

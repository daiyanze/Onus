// Builds the repository one trial works in. Only the theme's public files
// (and, for a method arm, the method) go in; graders stay out of it.
import { cpSync, existsSync, mkdtempSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { install, installPlugin, onusScript } from "./method.mjs";
import { git, must } from "./proc.mjs";

export const BENCH = join(dirname(fileURLToPath(import.meta.url)), "..");
/** The themes of the bench: each has a folder in `bench/themes/`. */
export const THEMES = ["t1-hard"];

/** A theme checkpoint (t1-hard, t2-new, ...): requirements in, hidden tests after. */
export const isTheme = (checkpoint) => /^t\d+(-[a-z]+)?$/.test(checkpoint);

/**
 * What the bench had for the old method and does not have now (2026-12-08):
 * the checkpoints of the notes app and the themes `t0` and `t1`. Their
 * results stay in `bench/results/`; `report.mjs` still reads them.
 */
export const REMOVED = { cp1: "checkpoint", "cp2-buggy": "checkpoint", "cp2-clean": "checkpoint", t0: "theme", t1: "theme" };

/** The refusal for a removed checkpoint or theme, by name; null for any other name. */
export function removed(checkpoint) {
  if (!Object.hasOwn(REMOVED, checkpoint)) return null;
  return `${checkpoint}: refused. The ${REMOVED[checkpoint]} ${checkpoint} was removed from the bench on 2026-12-08, with the old method. Its files are in the git history, and the results of old runs stay in bench/results/. Use --checkpoints ${THEMES.join(",")}.`;
}

/**
 * A fresh git repository for `checkpoint`, a theme. Returns its path, the
 * commit the graders compare against, and what the method install resolved.
 */
export function prepare(checkpoint, method, arm = method ? "gate" : "none") {
  const gone = removed(checkpoint);
  if (gone) throw new Error(gone);
  if (!isTheme(checkpoint)) throw new Error(`unknown checkpoint ${checkpoint}`);
  return prepareTheme(checkpoint, method, arm);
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

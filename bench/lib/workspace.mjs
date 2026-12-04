// Builds the repository one trial works in. Only the fixture (and, for a
// method arm, the method) goes in; graders and patches stay in bench/.
import { cpSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { install } from "./method.mjs";
import { git } from "./proc.mjs";

export const BENCH = join(dirname(fileURLToPath(import.meta.url)), "..");
export const CHECKPOINTS = ["cp1", "cp2-buggy", "cp2-clean"];

/** A theme checkpoint (t0, t1, t2-new, ...): requirements in, hidden tests after. */
export const isTheme = (checkpoint) => /^t\d+(-[a-z]+)?$/.test(checkpoint);

const overlay = (from, to) => cpSync(join(BENCH, from), to, { recursive: true });

/**
 * A fresh git repository for `checkpoint`. Returns its path, the commit the
 * graders compare against, and what the method install resolved.
 */
export function prepare(checkpoint, method, arm = "onus") {
  if (isTheme(checkpoint)) return prepareTheme(checkpoint, method, arm);
  if (!CHECKPOINTS.includes(checkpoint)) throw new Error(`unknown checkpoint ${checkpoint}`);
  const dir = mkdtempSync(join(tmpdir(), "notes-"));
  overlay("fixture", dir);
  if (checkpoint !== "cp1") {
    rmSync(join(dir, "issues"), { recursive: true, force: true });
    overlay("patches/cp2-base", dir);
  }
  const installed = method ? install(method, dir, join(BENCH, "fixture-rules"), { arm }) : null;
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
  return { dir, base, head, installed };
}

/**
 * A repository with the theme's REQUIREMENTS.md and HOUSE-RULES.md, and the
 * theme's `seed/` when it has one (code to start from); else empty.
 * A method arm gets rules written for a new project (the theme's own
 * `rules/`, else `themes/rules/`), not the notes app's.
 */
function prepareTheme(theme, method, arm) {
  const src = join(BENCH, "themes", theme);
  if (!existsSync(join(src, "REQUIREMENTS.md"))) throw new Error(`unknown theme ${theme}: no bench/themes/${theme}/REQUIREMENTS.md`);
  const dir = mkdtempSync(join(tmpdir(), "project-"));
  if (existsSync(join(src, "seed"))) cpSync(join(src, "seed"), dir, { recursive: true });
  for (const f of ["REQUIREMENTS.md", "HOUSE-RULES.md"]) cpSync(join(src, f), join(dir, f));
  const rules = existsSync(join(src, "rules")) ? join(src, "rules") : join(BENCH, "themes/rules");
  const installed = method ? install(method, dir, rules, { force: true, arm }) : null;
  git(dir, ["init", "-q", "-b", "main"]);
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-q", "-m", "Initial commit"]);
  const base = git(dir, ["rev-parse", "HEAD"]).trim();
  return { dir, base, head: base, installed };
}

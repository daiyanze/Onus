// The clean copy of a commit that `onus ci` makes (plan, revision 11, part C).
//   onus ci --base <ref> --setup "<command>"   the command runs in each copy, before a check or a test runs there
// The command runs with ONUS_ROOT, the path of the repository: a project can link its installed packages
// (for example `ln -s "$ONUS_ROOT/node_modules" node_modules`) and not install them again.
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { git, tail, tryGit } from "./onus.mjs";

/** Run the setup command in the copy `dir`. Returns null when it passes (or when there is no command), else the fault, which names the copy. */
export function setupFault(dir, root, command, timeoutMs = 120_000) {
  if (!command) return null;
  const r = spawnSync("sh", ["-c", command], { cwd: dir, encoding: "utf8", timeout: timeoutMs, env: { ...process.env, ONUS_ROOT: root } });
  if (r.status === 0) return null;
  const exit = r.error?.code === "ETIMEDOUT" ? "timeout" : r.status ?? r.signal ?? "error";
  const output = tail(`${r.stdout ?? ""}${r.stderr ?? ""}`).trim();
  return `the setup failed in the copy ${dir} (exit ${exit})${output ? `: ${output.split("\n").join(" | ")}` : ""}`;
}

/**
 * Make a clean copy of `commit` (a detached worktree), run the setup there, then `body(dir)`. The copy is
 * removed at the end. Returns { setup: <fault> } when the setup fails (body does not run), else { value }.
 */
export function inCopy(root, commit, { setup = null, timeoutMs = 120_000 } = {}, body) {
  const dir = mkdtempSync(join(tmpdir(), "onus-plan-"));
  try {
    git(root, "worktree", "add", "--detach", "--force", dir, commit);
    const fault = setupFault(dir, root, setup, timeoutMs);
    return fault ? { setup: fault } : { value: body(dir) };
  } finally {
    tryGit(root, "worktree", "remove", "--force", dir);
    rmSync(dir, { recursive: true, force: true });
  }
}

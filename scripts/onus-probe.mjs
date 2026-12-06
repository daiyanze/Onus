// The setup in each clean copy that `onus ci` makes (plan, revision 11, part C).
//   onus ci --base <ref> --setup "<command>"   the command runs in each copy, before a check or a test runs there
// The command runs with ONUS_ROOT, the path of the repository: a project can link its installed packages
// (for example `ln -s "$ONUS_ROOT/node_modules" node_modules`) and not install them again.
// onus-more.mjs loads this file when it is there; it imports no other file of Onus.
import { spawnSync } from "node:child_process";

/** Run the setup command in the copy `dir`. Returns null when it passes (or when there is no command), else the fault, which names the copy. */
export function setupFault(dir, root, command, timeoutMs = 120_000) {
  if (!command) return null;
  const r = spawnSync("sh", ["-c", command], { cwd: dir, encoding: "utf8", timeout: timeoutMs, env: { ...process.env, ONUS_ROOT: root } });
  if (r.status === 0) return null;
  const exit = r.error?.code === "ETIMEDOUT" ? "timeout" : r.status ?? r.signal ?? "error";
  const output = `${r.stdout ?? ""}${r.stderr ?? ""}`.trim().split("\n").slice(-5).join(" | ");
  return `the setup failed in the copy ${dir} (exit ${exit})${output ? `: ${output}` : ""}`;
}

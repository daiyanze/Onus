// Shared by the checks of a3-workflow: the CLI, driven in a temporary git
// repository or at the root. A step that needs only what exists before this
// sprint ends as a fixture error (exit 2); `onus workflow` is the thing
// under test, and what it lacks ends as "not met" (exit 1).
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
export const SHIPPED = "skills/onus/workflows";
const CLI = join(ROOT, "scripts", "onus.mjs");
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")));
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

class Fixture extends Error {}
class Missing extends Error {}
export const fail = (message) => { throw new Missing(message); };
export const fixture = (message) => { throw new Fixture(message); };

/** `onus <args>` in `cwd`: the exit code, and stdout and stderr as one text. */
export function onus(cwd, ...args) {
  const r = spawnSync("node", [CLI, ...args], { cwd, encoding: "utf8", env, timeout: 30_000 });
  return { code: r.status ?? r.signal ?? "error", text: `${r.stdout ?? ""}${r.stderr ?? ""}`.trim() };
}

/** The command as it is before this sprint: it is there, and it runs. */
export function today() {
  if (!existsSync(CLI)) fixture("scripts/onus.mjs is missing");
  const r = onus(ROOT);
  if (r.code === 0 || !/usage/i.test(r.text)) fixture(`onus with no command gave exit ${r.code} and "${r.text}", not its usage`);
}

/** A temporary git repository of a project, removed when the check ends. `put` writes a file in it. */
export function project() {
  const root = mkdtempSync(join(tmpdir(), "onus-a3-"));
  dirs.push(root);
  for (const args of [["init", "-q", "-b", "main"], ["config", "user.email", "t@example.com"], ["config", "user.name", "t"], ["config", "commit.gpgsign", "false"]]) {
    const r = spawnSync("git", args, { cwd: root, encoding: "utf8", env });
    if (r.status !== 0) fixture(`git ${args.join(" ")}: ${r.stderr}`);
  }
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  return { root, put, workflow: (file) => onus(root, "workflow", file) };
}

export const short = (r) => `exit ${r.code} and "${r.text.split("\n").slice(-3).join(" | ")}"`;

export function check(body) {
  try {
    console.log(body());
  } catch (e) {
    if (!(e instanceof Fixture) && !(e instanceof Missing)) throw e;
    console.error(e instanceof Fixture ? `fixture error: ${e.message}` : `not met: ${e.message}`);
    process.exitCode = e instanceof Fixture ? 2 : 1;
  }
}

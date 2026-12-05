// Shared by the checks of p2-reply: the CLI, driven at the root or in a
// temporary git repository, and a workflow file built from its parts. A step
// that needs only what exists before this sprint ends as a fixture error
// (exit 2); what the work lacks ends as "not met" (exit 1).
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
export const SHIPPED = "skills/onus/workflows";
const CLI = join(ROOT, "scripts", "onus.mjs");
export const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")));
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

/** The result line of `onus verify`, the first line of a good Reply. */
export const RESULT = "- The result line of `onus verify`.";
export const PARTS = {
  When: ["The request reports behaviour that is wrong now."],
  Proof: ["- Each check must fail at the plan commit, when the bug is still there.", "- Each check passes at the head of the PR."],
  Steps: ["1. The author writes a check that shows the bug.", "2. Lock the checks, then make the plan commit.", "3. Mend the bug, and verify until it passes."],
  Note: ["The PR body says what was wrong, in one line."],
  Reply: [RESULT, "- The link to the PR."],
};
export const ORDER = Object.keys(PARTS);

/** A workflow file: the parts named in `order`, with `over` in place of the usual text. With `lines`, Steps gets more steps until the file has that many lines. */
export function file({ order = ORDER, over = {}, lines = 0 } = {}) {
  const build = (more) => {
    const out = ["# Workflow: mend", ""];
    for (const name of order) out.push(`## ${name}`, "", ...(over[name] ?? PARTS[name]), ...(name === "Steps" ? more : []), "");
    out.pop();
    return out;
  };
  const more = [];
  while (build(more).length < lines) more.push(`${more.length + 4}. One more unit of work, with its check.`);
  return `${build(more).join("\n")}\n`;
}

/** The command as it is before this sprint: `onus workflow` runs, and it refuses a file with no Steps. */
export function today() {
  if (!existsSync(CLI)) fixture("scripts/onus.mjs is missing");
  const p = project();
  p.put(".onus/workflows/t.md", file({ order: ORDER.filter((n) => n !== "Steps") }));
  const r = p.workflow(".onus/workflows/t.md");
  if (r.code !== 1 || !/steps/i.test(r.text)) fixture(`onus workflow on a file with no Steps gave ${short(r)}, not exit 1 with a line on Steps`);
}

/** A temporary git repository of a project, removed when the check ends. */
export function project() {
  const root = mkdtempSync(join(tmpdir(), "onus-p2-"));
  dirs.push(root);
  for (const args of [["init", "-q", "-b", "main"], ["config", "user.email", "t@example.com"], ["config", "user.name", "t"], ["config", "commit.gpgsign", "false"]]) {
    const r = spawnSync("git", args, { cwd: root, encoding: "utf8", env });
    if (r.status !== 0) fixture(`git ${args.join(" ")}: ${r.stderr}`);
  }
  const put = (name, text) => { mkdirSync(dirname(join(root, name)), { recursive: true }); writeFileSync(join(root, name), text); };
  return { root, put, workflow: (name) => onus(root, "workflow", name) };
}

/** The output of a run with the path and the name of the file taken out: what is left names the fault. */
export const said = (r, p, rel) => r.text.split(p.root).join("").split(rel).join("").split(rel.split("/").pop()).join("").trim();

export const short = (r) => `exit ${r.code} and "${r.text.split("\n").slice(-3).join(" | ")}"`;
export const count = (text) => text.trimEnd().split("\n").length;

export function check(body) {
  try {
    console.log(body());
  } catch (e) {
    if (!(e instanceof Fixture) && !(e instanceof Missing)) throw e;
    console.error(e instanceof Fixture ? `fixture error: ${e.message}` : `not met: ${e.message}`);
    process.exitCode = e instanceof Fixture ? 2 : 1;
  }
}

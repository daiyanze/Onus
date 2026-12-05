// Shared by the checks of p2-uses: the CLI, driven at the root or in a
// temporary git repository of a project, and approach files with a `Uses`
// line. A step that needs only what exists before this sprint ends as a
// fixture error (exit 2); what the work lacks ends as "not met" (exit 1).
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
export const DIR = ".onus/approaches";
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

/** The command as it is before this sprint: `onus workflow` passes the shipped approach, and its index names it. */
export function today() {
  if (!existsSync(CLI)) fixture("scripts/onus.mjs is missing");
  for (const f of ["skills/onus/approaches/INDEX.md", "skills/onus/approaches/text-to-checks.md"]) if (!existsSync(join(ROOT, f))) fixture(`${f} is missing`);
  const r = onus(ROOT, "workflow", "skills/onus/approaches/text-to-checks.md");
  if (r.code !== 0) fixture(`onus workflow on the shipped text-to-checks.md gave ${short(r)}, not exit 0`);
}

/** An approach file that is good before this sprint, with the line `Uses: <uses>` under its title when `uses` is given. */
export function approach(name, uses = null) {
  return [
    `# Approach: ${name}`, "",
    ...(uses === null ? [] : [`Uses: ${uses}`, ""]),
    "## When", "", `A request asks for the ${name} thing.`, "",
    "## Steps", "", "1. List each place.", "2. Change one place at a time, and run the tests after each.", "",
    "## Proof", "", `- A check that fails while the ${name} thing is not done.`, "- The project's tests pass.", "",
    "## Do not", "", "- Do not change generated files.", "",
    "## Source", "", "Real use: sprint 12.", "",
  ].join("\n");
}

/** The index of the approaches `names`, in the form of the shipped INDEX.md. */
export const index = (names) => ["# Approaches", "", "One line for each approach: its name and its `When`.", "", ...names.map((n) => `- \`${n}\`: a request asks for the ${n} thing.`), ""].join("\n");

/** A temporary git repository of a project, removed when the check ends. `files` is { path: text }. */
export function project(files = {}) {
  const root = mkdtempSync(join(tmpdir(), "onus-p2-"));
  dirs.push(root);
  for (const args of [["init", "-q", "-b", "main"], ["config", "user.email", "t@example.com"], ["config", "user.name", "t"], ["config", "commit.gpgsign", "false"]]) {
    const r = spawnSync("git", args, { cwd: root, encoding: "utf8", env });
    if (r.status !== 0) fixture(`git ${args.join(" ")}: ${r.stderr}`);
  }
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  for (const [file, text] of Object.entries(files)) put(file, text);
  const workflow = (file) => {
    const r = onus(root, "workflow", file);
    // The output with no path of the judged file in it: what is left is what the command says about it.
    return { ...r, said: r.text.split(root).join("").split(file).join("").split(file.split("/").pop()).join("") };
  };
  return { root, put, workflow };
}

/** `file` passes: exit 0. */
export function passes(p, file, what) {
  const r = p.workflow(file);
  if (r.code !== 0) fail(`${what}: wanted exit 0 from \`onus workflow ${file}\`, got ${short(r)}`);
}
/** `file` is refused: an exit that is not 0, and output that matches `names` (the fault `word`). */
export function refused(p, file, what, names, word) {
  const r = p.workflow(file);
  if (r.code === 0) fail(`${what}: wanted an exit that is not 0 from \`onus workflow ${file}\`, got ${short(r)}`);
  if (typeof r.code !== "number") fixture(`${what}: \`onus workflow ${file}\` did not end (${r.code})`);
  if (!names.test(r.said)) fail(`${what}: the output does not name the fault (${word}): got ${short(r)}`);
  return r.said.trim();
}

export const short = (r) => `exit ${r.code} and "${r.text.split("\n").slice(-3).join(" | ")}"`;
export const lines = (text) => text.trimEnd().split("\n").length;

export function check(body) {
  try {
    console.log(body());
  } catch (e) {
    if (!(e instanceof Fixture) && !(e instanceof Missing)) throw e;
    console.error(e instanceof Fixture ? `fixture error: ${e.message}` : `not met: ${e.message}`);
    process.exitCode = e instanceof Fixture ? 2 : 1;
  }
}

// Shared by the checks of a3-spec: a temporary git repository that holds
// acceptance/SPEC.md and the check files it names, and `onus spec` run there
// through the CLI. Making the repository needs only git: when that fails it
// is a fixture error. `onus spec` is the thing under test.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
const CLI = join(ROOT, "scripts", "onus.mjs");
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")));
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

class Fixture extends Error {}
class Missing extends Error {}
export const fail = (message) => { throw new Missing(message); };

export const AREAS = [
  "users and scenes", "scope and non-goals", "data and state", "outside services", "surface",
  "failure and edge cases", "security and permissions", "speed and size", "deploy and run", "actions that cannot be undone",
];
/** The check files that the good spec names; each exists in the fixture. */
export const CHECKS = ["acceptance/s01/1-add-note.sh", "acceptance/s01/2-export.sh", "acceptance/s01/3-bad-input.mjs"];

const ROWS = {
  "users and scenes": ["decided", "one person, at a terminal"],
  "scope and non-goals": ["decided", "see Non-goals"],
  "data and state": ["decided", "one JSON file in the home folder"],
  "outside services": ["later", "S03"],
  "surface": ["decided", "a command with three subcommands"],
  "failure and edge cases": ["left to the model", "exit 1 and one line on stderr"],
  "security and permissions": ["left to the model", "the file is readable by its owner only"],
  "speed and size": ["left to the model", "under one second for 10,000 notes"],
  "deploy and run": ["later", "S02"],
  "actions that cannot be undone": ["decided", "delete asks first"],
};

/**
 * The text of a good acceptance/SPEC.md (38 lines). Options make one fault:
 * `rows` replaces the state and third cell of an area, `drop` leaves a part
 * out, `checks` replaces the paths, `pad` adds lines to Non-goals.
 */
export function spec({ rows = {}, drop = null, checks = CHECKS, pad = 0 } = {}) {
  const table = AREAS.map((a) => { const [state, note] = rows[a] ?? ROWS[a]; return `| ${a} | ${state} | ${note} |`; });
  const parts = [
    ["Direction", ["A command-line tool that keeps short notes in one file.", "It is for one person on one machine."]],
    ["Core problems", ["- Notes are lost between terminal sessions.", "- A note is hard to find a week later.", "- The notes cannot be taken to another tool."]],
    ["Non-goals", ["- No sync between machines.", "- No rich text.", ...Array.from({ length: pad }, (_, i) => `- No feature number ${i + 1}.`)]],
    ["Done looks like", [
      `- Add a note: \`notes add "buy milk"\` prints the id 1. Check: \`${checks[0]}\``,
      `- Export: \`notes export\` prints every note as JSON. Check: \`${checks[1]}\``,
      `- Bad input: \`notes add\` with no text gives exit 1. Check: \`${checks[2]}\``,
    ]],
    ["Areas", ["| Area | State | Default or sprint |", "| --- | --- | --- |", ...table]],
  ];
  return ["# Spec: notes", "", ...parts.filter(([name]) => name !== drop).flatMap(([name, body]) => [`## ${name}`, "", ...body, ""])].join("\n").trimEnd() + "\n";
}

/** A temporary git repository with the check files of the good spec, committed. `run(text)` writes acceptance/SPEC.md and runs `onus spec`. */
export function repo() {
  if (!existsSync(CLI)) throw new Fixture(`no ${CLI}`);
  const root = mkdtempSync(join(tmpdir(), "onus-a3-spec-"));
  dirs.push(root);
  const git = (...args) => {
    const r = spawnSync("git", args, { cwd: root, encoding: "utf8", env });
    if (r.status !== 0) throw new Fixture(`git ${args.join(" ")}: ${r.stderr}`);
  };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("app.txt", "nothing yet\n");
  for (const f of CHECKS) put(f, f.endsWith(".mjs") ? "process.exit(1);\n" : "exit 1\n");
  put("acceptance/SPEC.md", spec());
  git("add", "-A");
  git("commit", "-q", "-m", "base");
  const run = (text) => {
    put("acceptance/SPEC.md", text);
    const r = spawnSync("node", [CLI, "spec"], { cwd: root, encoding: "utf8", env });
    const lines = `${r.stdout ?? ""}\n${r.stderr ?? ""}`.split("\n").map((l) => l.trim()).filter(Boolean);
    return { code: r.status, lines };
  };
  return { root, run };
}

const shown = (r) => `exit ${r.code}${r.lines.length ? ` and "${r.lines.slice(-2).join(" | ")}"` : " and no output"}`;

/** `onus spec` must give exit 0 for this spec. */
export function passes(r, what) {
  if (r.code !== 0) fail(`${what}: wanted exit 0 from \`onus spec\`, got ${shown(r)}`);
}

/** `onus spec` must give a non-zero exit, and one line of its output must name the fault (`names`: a pattern, loosely). */
export function fails(r, names, what) {
  if (r.code === 0 || r.code === null) fail(`${what}: wanted a non-zero exit from \`onus spec\`, got ${shown(r)}`);
  if (!r.lines.some((l) => names.test(l))) fail(`${what}: exit ${r.code}, but no line of the output names the fault (wanted a line like ${names}), got ${shown(r)}`);
}

/** Each fault check starts here: the good spec passes, so a failure after it is the fault alone. */
export function good() {
  const fixture = repo();
  passes(fixture.run(spec()), "the good spec");
  return fixture;
}

/** Run a check: one line on stdout when it proved something, else what is missing. */
export function check(body) {
  try {
    console.log(body());
  } catch (e) {
    if (!(e instanceof Fixture) && !(e instanceof Missing)) throw e;
    console.error(e instanceof Fixture ? `fixture error: ${e.message}` : `not met: ${e.message}`);
    process.exitCode = e instanceof Fixture ? 2 : 1;
  }
}

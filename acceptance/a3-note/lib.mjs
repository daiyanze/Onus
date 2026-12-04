// Shared by the checks of a3-note: a temporary git repository driven through
// the CLI only, and the text of a sprint note with one fault at a time.
// Steps that need only what the command does before this sprint (`lock`,
// `verify`, `ci` with no note) end as a fixture error (exit 2); what
// `onus note` and `onus ci` say about a note is the thing under test.
//
// The form of the fixture notes (the request leaves it open):
// - a part is a line that starts with the bold label: `**Adds.** text` or `**Adds:** text`;
// - an idea is a `- ` list item between the line of **Ideas** and the next part;
// - the evidence file is named in the part **Evidence**, as `evidence/<x>.md`;
// - lines are counted as `wc -l` counts them: the note ends with one newline.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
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
export const broken = (message) => { throw new Fixture(message); };

export const HELLO = 'grep -q hello app.txt && echo "app.txt says hello"\n';
export const LABELS = ["Adds", "Why this shape", "Ideas", "Choices", "Try it", "Evidence", "Not done", "Protected files"];

/**
 * The text of a sprint note. With no option: a good note of 20 lines, 3 ideas, no part "Protected files".
 * `punct`: the mark after each label. `protectedFiles`: add the last part. `drop`: a label to leave out.
 * `swap`: two labels that change places. `ideas`: how many. `evidence`: the file named. `lines`: pad to this length.
 */
export function note({ punct = ".", protectedFiles = false, drop = null, swap = null, ideas = 3, evidence = "evidence/s1.md", lines = null } = {}) {
  const b = (label) => `**${label}${punct}**`;
  const parts = [
    ["Adds", [`${b("Adds")} The app says hello when it starts.`]],
    ["Why this shape", [`${b("Why this shape")} One file and no option: the request asks for one word,`, "and a second file would need a loader."]],
    ["Ideas", [b("Ideas"), ...Array.from({ length: ideas }, (_, i) => `- Idea ${i + 1}: the check reads the file, not the screen.`)]],
    ["Choices", [b("Choices"), "- Lower case: the request writes it so.", "- No newline at the start: the first line is the word."]],
    ["Try it", [`${b("Try it")} Five minutes: run \`cat app.txt\` and read the word.`]],
    ["Evidence", [`${b("Evidence")} \`${evidence}\`: pass, 1 of 1 checks.`]],
    ["Not done", [`${b("Not done")} No translation of the word.`]],
    ...(protectedFiles ? [["Protected files", [b("Protected files"), "- `package.json`: the version."]]] : []),
  ].filter(([label]) => label !== drop);
  if (swap) {
    const [i, j] = swap.map((label) => parts.findIndex(([l]) => l === label));
    [parts[i], parts[j]] = [parts[j], parts[i]];
  }
  const count = () => parts.reduce((n, [, body]) => n + body.length, 0) + parts.length - 1;
  const pad = parts.find(([label]) => label === "Not done")?.[1];
  for (let n = 1; lines && pad && count() < lines; n++) pad.push(`More that is not done, line ${n}.`);
  const text = `${parts.map(([, body]) => body.join("\n")).join("\n\n")}\n`;
  if (lines && text.split("\n").length - 1 !== lines) broken(`the fixture note has ${text.split("\n").length - 1} lines, not ${lines}`);
  return text;
}

/** A repository with one commit on `main` (app.txt, and what `files` gives), and the branch `work` checked out. */
export function repo(files = {}) {
  const root = mkdtempSync(join(tmpdir(), "onus-a3-"));
  dirs.push(root);
  const sh = (cmd, args) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env });
  const git = (...args) => {
    const r = sh("git", args);
    if (r.status !== 0) broken(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message, ...paths) => { git("add", "-A", "--", ...(paths.length ? paths : ["."])); git("commit", "-q", "-m", message); };
  /** A clean checkout, as each CI run has. */
  const fresh = () => { git("reset", "-q", "--hard"); git("clean", "-qfd"); };
  const onus = (...args) => {
    const r = sh("node", [CLI, ...args]);
    if (r.error) broken(`node ${CLI}: ${r.error.message}`);
    const out = (r.stdout ?? "").trimEnd().split("\n");
    const all = `${r.stdout ?? ""}\n${r.stderr ?? ""}`.split("\n").map((l) => l.trim()).filter(Boolean);
    return { code: r.status, out, all, last: out[out.length - 1], err: (r.stderr ?? "").trim().split("\n").slice(-3).join(" | ") };
  };
  /** A command of today that must give exit 0. */
  const today = (...args) => {
    const r = onus(...args);
    if (r.code !== 0) broken(`onus ${args.join(" ")} gave exit ${r.code}: ${r.err}`);
    return r;
  };
  /** An honest sprint, with commands of today only: the plan commit, the work, the evidence commit. */
  const sprint = (name) => {
    put(`acceptance/${name}/REQUEST.md`, `Sprint ${name}: app.txt says hello.\n`);
    put(`acceptance/${name}/1-hello.sh`, HELLO);
    today("lock", name);
    commit(`plan: ${name}`, "acceptance");
    put("app.txt", "hello\n");
    commit("work", "app.txt");
    today("verify", name);
    commit(`evidence: ${name}`, `evidence/${name}.md`);
    fresh();
  };
  /** `onus ci --base main` at the head of `work`, in a clean checkout. */
  const ci = () => { fresh(); const r = onus("ci", "--base", "main"); fresh(); return r; };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put("app.txt", "nothing yet\n");
  for (const [file, text] of Object.entries(files)) put(file, text);
  commit("base");
  git("checkout", "-q", "-b", "work");
  return { root, git, put, commit, fresh, onus, sprint, ci };
}

export const shown = (r) => `exit ${r.code} and "${r.all.slice(-2).join(" | ")}"`;
const isCi = (r, code, word) => r.code === code && r.last.startsWith("ci: ") && r.last.includes(word);

/** A result that `onus ci` gave before this sprint too: when it is not there, the fixture is wrong. */
export function held(r, code, word, what) {
  if (!isCi(r, code, word)) broken(`${what}: this held before the work; wanted exit ${code} and a last line "ci: ${word}", got ${shown(r)}`);
}

/** The new result: this exit code and a last line `ci: ...<word>...`. */
export function want(r, code, word, what) {
  if (!isCi(r, code, word)) fail(`${what}: wanted exit ${code} and a last line "ci: ...${word}...", got ${shown(r)}`);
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

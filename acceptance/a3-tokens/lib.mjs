// Shared by the checks of a3-tokens: a fixture sprint in a temporary git
// repository, with its lock and its run log made by the command itself
// (`lock`, `verify`), and three Claude Code transcripts written by hand
// with round numbers. Steps that need only what the command does before
// this sprint end as a fixture error (exit 2); `onus tokens` is the thing
// under test.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
export const CLI = join(ROOT, "scripts", "onus.mjs");
export const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")));
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

export class Fixture extends Error {}
class Missing extends Error {}
export const fail = (message) => { throw new Missing(message); };

/** A temporary directory, removed when the check ends. */
export function tmp() {
  const dir = mkdtempSync(join(tmpdir(), "onus-a3-tokens-"));
  dirs.push(dir);
  return dir;
}

/** The author's brief of skills/onus/SKILL.md, as it was when these checks were written. */
const BRIEF = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "author-brief.txt"), "utf8");

// Weighted tokens: input + 1.25 cache write + 0.1 cache read + 5 output (bench/lib/token-audit.mjs).
const usage = (input, output, cacheRead = 0, cacheWrite = 0) => ({ input_tokens: input, output_tokens: output, cache_read_input_tokens: cacheRead, cache_creation_input_tokens: cacheWrite });
const at = (minute) => `2026-12-04T10:${String(minute).padStart(2, "0")}:00.000Z`;
const said = (minute, content, agentId) => ({ type: "user", isSidechain: Boolean(agentId), sessionId: "s1", timestamp: at(minute), message: { role: "user", content }, ...(agentId ? { agentId } : {}) });
const call = (minute, id, content, u, agentId) => ({ type: "assistant", isSidechain: Boolean(agentId), sessionId: "s1", timestamp: at(minute), message: { id, role: "assistant", model: "fixture", content, usage: u }, ...(agentId ? { agentId } : {}) });
const bash = (id, command) => ({ type: "tool_use", id, name: "Bash", input: { command } });
const edit = (id) => ({ type: "tool_use", id, name: "Edit", input: { file_path: "/w/app.txt", old_string: "a", new_string: "b" } });
const result = (minute, id, failed) => said(minute, [{ type: "tool_result", tool_use_id: id, is_error: failed, content: failed ? "Exit code 1\nnot ok" : "ok" }]);

/** What the fixture gives. The main session is 3800; the 1800 after the first failed fix are the rework. */
export const SUMS = { writer: 3800, author: 1300, examiner: 1700, rework: 1800, checks: 4, failed: 3, tamper: 2 };

const MAIN = [
  said(0, "Do the work of acceptance/s1/REQUEST.md."),
  call(20, "m1", [bash("t1", "npm test")], usage(1000, 100)), // 1000 + 500 = 1500
  result(21, "t1", true),
  // One model call on two lines, as Claude Code writes it: a line for each
  // content block, the same usage on both. Counted once: 200 + 100 + 200 = 500.
  call(22, "m2", [edit("t2")], usage(200, 40, 1000)),
  call(22, "m2", [bash("t3", "npm test")], usage(200, 40, 1000)),
  result(23, "t2", false),
  result(24, "t3", true), // the first failed fix: the same command fails again after an edit
  call(25, "m3", [edit("t4"), bash("t5", "npm test")], usage(400, 20, 0, 800)), // 400 + 1000 + 100 = 1500
  result(26, "t4", false),
  result(26, "t5", false),
  call(27, "m4", [{ type: "text", text: "Done." }], usage(50, 50)), // 50 + 250 = 300
];
const AUTHOR = [
  said(1, `Repository: /w. Sprint name: s1. The request, word for word, is acceptance/s1/REQUEST.md.\n${BRIEF}`, "a1"),
  call(2, "a1a", [{ type: "tool_use", id: "u1", name: "Write", input: { file_path: "/w/acceptance/s1/1-one.sh", content: "exit 1" } }], usage(600, 60), "a1"), // 600 + 300 = 900
  call(3, "a1b", [{ type: "text", text: "Four checks." }], usage(100, 20, 2000), "a1"), // 100 + 200 + 100 = 400
];
const EXAMINER = [
  said(10, "Follow the skill `examine` on the work of sprint s1 in /w. Report each finding with its proof.", "e1"),
  call(11, "e1a", [bash("v1", "git diff main --stat")], usage(500, 40, 0, 400), "e1"), // 500 + 500 + 200 = 1200
  call(12, "e1b", [{ type: "text", text: "No finding." }], usage(150, 70), "e1"), // 150 + 350 = 500
];

const WORDS = ["one", "two", "three", "four"];

/**
 * A repository with the sprint s1: four locked checks, and a run log that
 * `onus verify` wrote: three runs that failed, two that were tamper, one
 * that passed. A second sprint, s2 (one check, one failed run), is in the
 * same log. Returns the repository and the three transcript files.
 */
export function sprint() {
  const root = tmp();
  const sh = (cmd, args) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", env });
  const git = (...args) => {
    const r = sh("git", args);
    if (r.status !== 0) throw new Fixture(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message, ...paths) => { git("add", "-A", "--", ...(paths.length ? paths : ["."])); git("commit", "-q", "-m", message); };
  /** The command, from this repository or from another copy of it (`cli`). */
  const onus = (args, cli = CLI) => {
    const r = sh("node", [cli, ...args]);
    return { code: r.status, stdout: r.stdout ?? "", stderr: r.stderr ?? "", err: (r.stderr ?? "").trim().split("\n").slice(-3).join(" | ") };
  };
  /** A command of today (`lock`, `verify`) that must give this exit code. */
  const today = (code, args, cli) => {
    const r = onus(args, cli);
    if (r.code !== code) throw new Fixture(`onus ${args.join(" ")} gave exit ${r.code}, not ${code}: ${r.err}`);
  };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "t");
  git("config", "commit.gpgsign", "false");
  put(".gitignore", "evidence/\n");
  put("app.txt", "nothing yet\n");
  commit("base");
  git("checkout", "-q", "-b", "onus/s1");
  put("acceptance/s1/REQUEST.md", "Sprint s1: app.txt says one, two, three and four.\n");
  WORDS.forEach((w, i) => put(`acceptance/s1/${i + 1}-${w}.sh`, `grep -q ${w} app.txt && echo "app.txt says ${w}"\n`));
  put("acceptance/s2/REQUEST.md", "Sprint s2: app.txt says five.\n");
  put("acceptance/s2/1-five.sh", 'grep -q five app.txt && echo "app.txt says five"\n');
  today(0, ["lock", "s1", "--no-tests"]);
  today(0, ["lock", "s2", "--no-tests"]);
  commit("plan: s1 and s2", "acceptance");
  const changed = "acceptance/s1/1-one.sh";
  const tampered = () => {
    put(changed, "echo yes\n");
    today(2, ["verify", "s1"]);
    git("checkout", "-q", "--", changed);
  };
  today(1, ["verify", "s1"]);
  today(1, ["verify", "s2"]);
  today(1, ["verify", "s1"]);
  tampered();
  today(1, ["verify", "s1"]);
  tampered();
  put("app.txt", "one two three four\n");
  commit("work");
  today(0, ["verify", "s1"]);
  const where = tmp();
  const files = [["main.jsonl", MAIN], ["agent-a1.jsonl", AUTHOR], ["agent-e1.jsonl", EXAMINER]].map(([name, entries]) => {
    const file = join(where, name);
    writeFileSync(file, `${entries.map((e) => JSON.stringify(e)).join("\n")}\n`);
    return file;
  });
  return { root, onus, today, files };
}

// Rework first: its first cell may name the writer too.
const PARTS = [["rework", /rework/], ["examiner", /cross|examin/], ["author", /author/], ["gate", /gate/], ["writer", /writer/]];
export const NAMES = { writer: "Writer", author: "Author", examiner: "Cross-examination", gate: "Gate", rework: "Rework" };

/** The rows of the Markdown tables in a text, by the part that the first cell names: the rest of each row. */
export function rows(text) {
  const found = {};
  for (const line of text.split("\n")) {
    if (!/^\s*\|/.test(line) || /^[\s|:-]+$/.test(line)) continue;
    const cells = line.trim().replace(/^\||\|$/g, "").split("|");
    const part = PARTS.find(([, re]) => re.test(cells[0].toLowerCase()))?.[0];
    if (part) (found[part] ??= []).push(cells.slice(1).join(" | "));
  }
  return found;
}

/** The numbers of a row: 3,800 and 3800 and 3800.0 are the same number. */
const numbers = (row) => (row.replace(/(?<=\d)[,_](?=\d{3}(\D|$))/g, "").match(/\d+(?:\.\d+)?/g) ?? []).map(Number);

/**
 * The table of the fixture sprint, as the request asks: five rows, the
 * token figure of each, the count of locked checks for the author, and the
 * two counts for the gate. No column order and no other word is asked.
 */
export function wantTable(r, what) {
  if (r.code !== 0) fail(`${what}: wanted exit 0 and the table, got exit ${r.code} (${r.err || "no message"})`);
  const found = rows(r.stdout);
  for (const [part, name] of Object.entries(NAMES)) {
    const n = found[part]?.length ?? 0;
    if (n !== 1) fail(`${what}: wanted one table row whose first cell names ${name}, got ${n}`);
  }
  const need = (part, text, ...any) => {
    if (!any.some((x) => numbers(found[part][0]).includes(x))) fail(`${what}: the row of ${NAMES[part]} has no ${text} (the row: ${found[part][0].trim()})`);
  };
  // The request does not say whether the writer's figure holds the rework: the whole main session or the rest of it.
  need("writer", `${SUMS.writer} (the main session) and no ${SUMS.writer - SUMS.rework} (the main session less the rework)`, SUMS.writer, SUMS.writer - SUMS.rework);
  need("author", `${SUMS.author}, the weighted tokens of the author subagent`, SUMS.author);
  need("author", `${SUMS.checks}, the count of locked checks`, SUMS.checks);
  need("examiner", `${SUMS.examiner}, the weighted tokens of the examiner subagent`, SUMS.examiner);
  need("gate", "0 for its tokens", 0);
  // Three runs failed and two were tamper: "did not pass" is 3, or 5 with the tamper runs. The run that passed and the run of s2 are in neither.
  need("gate", `${SUMS.failed} or ${SUMS.failed + SUMS.tamper}, the count of runs of verify that did not pass`, SUMS.failed, SUMS.failed + SUMS.tamper);
  need("gate", `${SUMS.tamper}, the count of runs that were tamper`, SUMS.tamper);
  need("rework", `${SUMS.rework}, the weighted tokens after the first failed fix`, SUMS.rework);
  if (found.author[0].includes("waste?")) fail(`${what}: the author bought ${SUMS.checks} locked checks, and its row is marked waste?`);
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

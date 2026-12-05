// Criterion: `onus tokens` prints the count of times each approach and each
// skill file was opened.
//
// The check copies this repository (no .git, node_modules, acceptance or
// evidence) to a temporary git repository and puts a fixture `skills/` in
// it, so the skill files of the repository and the skill files beside the
// script are the same files. Three Claude Code transcripts (a main session,
// an author subagent, an examiner subagent) open them with `Read`:
//
//   skills/onus/SKILL.md                         2 (main 1, author 1)
//   skills/onus/workflows/feature.md             1 (main)
//   skills/onus/approaches/INDEX.md              4 (main 2, author 1, examiner 1)
//   skills/onus/approaches/text-to-checks.md     3 (main 1, author 2)
//   skills/onus/approaches/slow-start.md         0
//   skills/petition/SKILL.md                     0
//
// `onus tokens fixture <the three files>`, run with the copied script, must
// exit 0 and print, on each line that names one of these files (by path, or
// an approach by its name), its count. A file that no agent opened must be
// printed with 0: that is the count that tells which approach to delete.
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, sep } from "node:path";

const ROOT = process.env.ONUS_ROOT || process.cwd();
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")));
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });
const tmp = () => { const d = mkdtempSync(join(tmpdir(), "onus-p1-opened-")); dirs.push(d); return d; };
class Fixture extends Error {}
class Missing extends Error {}
const fail = (m) => { throw new Missing(m); };

const SKIP = new Set([".git", "node_modules", "acceptance", "evidence", "onus.plugin", ".runs", ".verify", "skills"]);
const approach = (when) => `# Approach\n\n## When\n\n${when}\n\n## Steps\n\n1. Do it.\n\n## Proof\n\n- A check that fails before the work.\n\n## Do not\n\n- Nothing to copy.\n\n## Source\n\nFixture.\n`;
const SKILLS = {
  "skills/onus/SKILL.md": "---\nname: onus\ndescription: Fixture.\n---\n\n# onus\n\n1. Read approaches/INDEX.md.\n",
  "skills/onus/workflows/feature.md": "# Feature\n\n## When\n\nA feature.\n\n## Proof\n\nThe checks fail before the work.\n\n## Steps\n\n1. Build it.\n\n## Note\n\nNone.\n",
  "skills/onus/approaches/INDEX.md": "# Approaches\n\n- `text-to-checks`: the text for agents has grown.\n- `slow-start`: a run starts slowly.\n",
  "skills/onus/approaches/text-to-checks.md": approach("The text for agents has grown."),
  "skills/onus/approaches/slow-start.md": approach("A run starts slowly."),
  "skills/petition/SKILL.md": "---\nname: petition\ndescription: Fixture.\n---\n\n# petition\n",
};
// What the fixture gives: the file, how a line names it, the count.
const WANT = [
  ["skills/onus/SKILL.md", /(^|[^\w-])onus\/SKILL\.md/, 2],
  ["skills/onus/workflows/feature.md", /(^|[^\w-])feature(\.md)?($|[^\w-])/, 1],
  ["skills/onus/approaches/INDEX.md", /INDEX\.md/, 4],
  ["skills/onus/approaches/text-to-checks.md", /text-to-checks/, 3],
  ["skills/onus/approaches/slow-start.md", /slow-start/, 0],
  ["skills/petition/SKILL.md", /(^|[^\w-])petition\/SKILL\.md/, 0],
];

function transcripts(repo) {
  const at = (m) => `2026-12-05T10:${String(m).padStart(2, "0")}:00.000Z`;
  const u = (i, o) => ({ input_tokens: i, output_tokens: o, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 });
  const said = (m, content, agentId) => ({ type: "user", isSidechain: Boolean(agentId), sessionId: "s1", timestamp: at(m), message: { role: "user", content }, ...(agentId ? { agentId } : {}) });
  const read = (id, file) => ({ type: "tool_use", id, name: "Read", input: { file_path: join(repo, file) } });
  const call = (m, id, content, agentId) => ({ type: "assistant", isSidechain: Boolean(agentId), sessionId: "s1", timestamp: at(m), message: { id, role: "assistant", model: "fixture", content, usage: u(100, 10) }, ...(agentId ? { agentId } : {}) });
  const ok = (m, id, agentId) => said(m, [{ type: "tool_result", tool_use_id: id, content: "text" }], agentId);
  const main = [
    said(0, "Do the work of acceptance/fixture/REQUEST.md."),
    call(1, "m1", [read("r1", "skills/onus/SKILL.md")]), ok(1, "r1"),
    call(2, "m2", [read("r2", "skills/onus/approaches/INDEX.md")]), ok(2, "r2"),
    // One model call on two lines, as Claude Code writes it: a line for each content block.
    call(3, "m3", [read("r3", "skills/onus/workflows/feature.md")]),
    call(3, "m3", [read("r4", "skills/onus/approaches/text-to-checks.md")]),
    ok(3, "r3"), ok(3, "r4"),
    call(4, "m4", [read("r5", "README.md")]), ok(4, "r5"),
    call(5, "m5", [read("r6", "skills/onus/approaches/INDEX.md")]), ok(5, "r6"),
    call(6, "m6", [{ type: "text", text: "Done." }]),
  ];
  const author = [
    said(1, "Repository: /w. Sprint name: fixture. You write the acceptance checks for one request.", "a1"),
    call(2, "a1a", [read("a1", "skills/onus/SKILL.md")], "a1"), ok(2, "a1", "a1"),
    call(3, "a1b", [read("a2", "skills/onus/approaches/INDEX.md")], "a1"), ok(3, "a2", "a1"),
    call(4, "a1c", [read("a3", "skills/onus/approaches/text-to-checks.md")], "a1"), ok(4, "a3", "a1"),
    call(5, "a1d", [read("a4", "skills/onus/approaches/text-to-checks.md")], "a1"), ok(5, "a4", "a1"),
    call(6, "a1e", [{ type: "text", text: "Checks written." }], "a1"),
  ];
  const examiner = [
    said(7, "Follow the workflow `examine` on the work of sprint fixture.", "e1"),
    call(8, "e1a", [read("e1", "skills/onus/approaches/INDEX.md")], "e1"), ok(8, "e1", "e1"),
    call(9, "e1b", [{ type: "text", text: "No finding." }], "e1"),
  ];
  const where = tmp();
  return [["main.jsonl", main], ["agent-a1.jsonl", author], ["agent-e1.jsonl", examiner]].map(([name, entries]) => {
    const file = join(where, name);
    writeFileSync(file, `${entries.map((e) => JSON.stringify(e)).join("\n")}\n`);
    return file;
  });
}

// The numbers of a line, with the file's name and every path taken out.
const numbers = (line, re) => (line.replace(new RegExp(re.source, "g"), " ").replace(/\S*[\\/]\S*/g, " ").match(/(?<![\w.-])\d+(?![\w-])/g) ?? []).map(Number);

try {
  const repo = join(tmp(), "repo");
  cpSync(ROOT, repo, { recursive: true, filter: (src) => !SKIP.has(relative(ROOT, src).split(sep)[0]) });
  for (const [file, text] of Object.entries(SKILLS)) { mkdirSync(dirname(join(repo, file)), { recursive: true }); writeFileSync(join(repo, file), text); }
  const init = spawnSync("git", ["init", "-q", "-b", "main"], { cwd: repo, encoding: "utf8", env });
  if (init.status !== 0) throw new Fixture(`git init: ${init.stderr}`);
  const files = transcripts(repo);
  const r = spawnSync("node", [join(repo, "scripts", "onus.mjs"), "tokens", "fixture", ...files], { cwd: repo, encoding: "utf8", env });
  const err = (r.stderr ?? "").trim().split("\n").slice(-3).join(" | ");
  if (r.status !== 0) fail(`onus tokens fixture with three transcripts: wanted exit 0, got exit ${r.status} (${err})`);
  const lines = (r.stdout ?? "").split("\n");
  for (const [file, re, n] of WANT) {
    const named = lines.filter((l) => re.test(l));
    if (!named.length) fail(`onus tokens printed no line that names ${file} (opened ${n} times in the transcripts)`);
    const wrong = named.find((l) => !numbers(l, re).includes(n));
    if (wrong) fail(`onus tokens: ${file} was opened ${n} times, and its line says otherwise: ${wrong.trim()}`);
  }
  console.log("onus tokens prints, for each approach and each skill file of a fixture, the times agents opened it across the main session and two subagents: onus/SKILL.md 2, workflows/feature.md 1, approaches/INDEX.md 4, text-to-checks 3, and 0 for the approach slow-start and petition/SKILL.md that no agent opened");
} catch (e) {
  if (!(e instanceof Fixture) && !(e instanceof Missing)) throw e;
  console.error(e instanceof Fixture ? `fixture error: ${e.message}` : `not met: ${e.message}`);
  process.exitCode = e instanceof Fixture ? 2 : 1;
}

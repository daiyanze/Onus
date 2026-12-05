// Shared by the checks of w1-tokens: Claude Code transcripts written by hand
// with round numbers, in a temporary directory, and the two real surfaces
// that read them: `node bench/lib/token-audit.mjs` (its JSON) and
// `onus tokens` (its table), run in a temporary git repository.
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")));
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

export class Fixture extends Error {}
class Missing extends Error {}
export const fail = (message) => { throw new Missing(message); };

function tmp() {
  const dir = mkdtempSync(join(tmpdir(), "onus-w1-tokens-"));
  dirs.push(dir);
  return dir;
}

// Weighted tokens: input + 1.25 cache write + 0.1 cache read + 5 output (bench/lib/token-audit.mjs).
const usage = (input, output) => ({ input_tokens: input, output_tokens: output, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 });
const at = (minute) => `2026-12-06T10:${String(minute).padStart(2, "0")}:00.000Z`;
const said = (minute, content, agentId) => ({ type: "user", isSidechain: Boolean(agentId), sessionId: "s1", timestamp: at(minute), message: { role: "user", content }, ...(agentId ? { agentId } : {}) });
const call = (minute, id, text, u, agentId) => ({ type: "assistant", isSidechain: Boolean(agentId), sessionId: "s1", timestamp: at(minute), message: { id, role: "assistant", model: "fixture", content: [{ type: "text", text }], usage: u }, ...(agentId ? { agentId } : {}) });

/** What the fixture gives, in weighted tokens: the main session, the writer subagent, the author subagent. */
export const SUMS = { main: 1500, writer: 1000, author: 500 };

const MAIN = [
  said(0, "Run the sprint s1 of acceptance/s1/REQUEST.md."),
  call(1, "m1", "The author writes the checks.", usage(1000, 100)), // 1000 + 500 = 1500
];
const AUTHOR = [
  said(2, "You write the acceptance checks for one request. You do not do the work. Sprint name: s1.", "a1"),
  call(3, "a1a", "Three checks.", usage(300, 40), "a1"), // 300 + 200 = 500
];
/** The writer's first prompt: it names writer.md; with `alsoChecks` it also says "acceptance checks". */
const writer = (alsoChecks) => [
  said(4, alsoChecks
    ? "Follow skills/onus/writer.md. Make each of the locked acceptance checks of sprint s1 pass."
    : "Follow skills/onus/writer.md. Do the work of sprint s1.", "w1"),
  call(5, "w1a", "Done.", usage(500, 100), "w1"), // 500 + 500 = 1000
];

/**
 * Transcript files in a temporary directory: the main session, the author
 * subagent and, by `kind`, a writer subagent ("writer"), a writer whose
 * prompt also says "acceptance checks" ("writer+checks"), or none ("none").
 */
export function transcripts(kind) {
  const where = tmp();
  const sets = [["main.jsonl", MAIN], ["agent-a1.jsonl", AUTHOR]];
  if (kind !== "none") sets.push(["agent-w1.jsonl", writer(kind === "writer+checks")]);
  return sets.map(([name, entries]) => {
    const file = join(where, name);
    writeFileSync(file, `${entries.map((e) => JSON.stringify(e)).join("\n")}\n`);
    return file;
  });
}

/** The JSON of `node bench/lib/token-audit.mjs` on the files. */
export function audit(files) {
  const r = spawnSync("node", [join(ROOT, "bench/lib/token-audit.mjs"), ...files], { encoding: "utf8", env });
  if (r.status !== 0) throw new Fixture(`token-audit.mjs gave exit ${r.status}: ${r.stderr.trim().split("\n").slice(-3).join(" | ")}`);
  return JSON.parse(r.stdout);
}

/** The table of `onus tokens s1 <files>` in an empty git repository (no lock, no run log): its lines up to the first blank one. */
export function table(files) {
  const repo = tmp();
  const g = spawnSync("git", ["init", "-q", "-b", "main"], { cwd: repo, encoding: "utf8", env });
  if (g.status !== 0) throw new Fixture(`git init: ${g.stderr}`);
  const r = spawnSync("node", [join(ROOT, "scripts/onus.mjs"), "tokens", "s1", ...files], { cwd: repo, encoding: "utf8", env });
  if (r.status !== 0) fail(`onus tokens gave exit ${r.status}: ${(r.stderr ?? "").trim().split("\n").slice(-3).join(" | ")}`);
  return r.stdout.split(/\n\s*\n/)[0];
}

/** The rows of a Markdown table, by the first cell: the cells after it. */
export function rows(text) {
  const found = {};
  for (const line of text.split("\n")) {
    if (!/^\s*\|/.test(line) || /^[\s|:-]+$/.test(line)) continue;
    const cells = line.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
    (found[cells[0]] ??= []).push(cells.slice(1));
  }
  return found;
}

/** The first number of a cell: 1,500 and 1500 are the same. */
export const number = (cell) => Number((String(cell).replace(/(?<=\d),(?=\d{3})/g, "").match(/\d+(?:\.\d+)?/) ?? [NaN])[0]);

export const show = (byRole) => Object.entries(byRole).map(([k, v]) => `${k} ${v.weighted}`).join(", ") || "no role";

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

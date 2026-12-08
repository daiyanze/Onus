// Shared by the checks of m2-tokens. It writes Claude Code transcripts by
// hand (a lead, an author, a writer and one subagent whose role is not
// known) in a temporary git repository, runs `onus tokens m2 <files>` there,
// and reads the table and the lines below it. Nothing is left behind.
// Exit 1: the work is not met. Exit 2: a fixture error.
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
export const CLI = join(ROOT, "scripts", "onus.mjs");
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")));
const dirs = [];
process.on("exit", () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

export const fail = (m) => { console.error(`not met: ${m}`); process.exit(1); };
export const fixture = (m) => { console.error(`fixture: ${m}`); process.exit(2); };

// Weighted = input + 1.25 cache write + 0.1 cache read + 5 output; raw = the sum of the four (bench/lib/token-audit.mjs).
const usage = (input, output, cacheRead = 0, cacheWrite = 0) => ({ input_tokens: input, output_tokens: output, cache_read_input_tokens: cacheRead, cache_creation_input_tokens: cacheWrite });
const at = (min, sec = 0) => `2026-12-08T10:${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}.000Z`;
const said = (min, content, agentId, sec = 0) => ({ type: "user", isSidechain: Boolean(agentId), sessionId: "s", timestamp: at(min, sec), message: { role: "user", content }, ...(agentId ? { agentId } : {}) });
const call = (min, id, content, u, agentId) => ({ type: "assistant", isSidechain: Boolean(agentId), sessionId: "s", timestamp: at(min), message: { id, role: "assistant", model: "fixture", content, usage: u }, ...(agentId ? { agentId } : {}) });
const bash = (id, command) => ({ type: "tool_use", id, name: "Bash", input: { command } });
const edit = (id) => ({ type: "tool_use", id, name: "Edit", input: { file_path: "/w/app.txt", old_string: "a", new_string: "b" } });
const text = (t) => ({ type: "text", text: t });
const result = (min, id, failed, agentId, sec = 0) => said(min, [{ type: "tool_result", tool_use_id: id, is_error: failed, content: failed ? "Exit code 1\nnot ok" : "ok" }], agentId, sec);

// The lead: 4 calls. Three of them follow a wait (sleep, gh pr checks --watch, gh run watch).
// L2 comes 6 minutes after L1: longer than the cache keeps; its cache write is 4000.
const LEAD = [
  said(0, "Run sprint m2 with /onus."),
  call(1, "L1", [bash("l1", "sleep 300")], usage(1000, 100)), //            raw 1100, weighted 1500
  result(6, "l1", false),
  call(7, "L2", [bash("l2", "gh pr checks 12 --watch")], usage(200, 100, 0, 4000)), // raw 4300, weighted 5700
  result(8, "l2", false, undefined, 0),
  call(8, "L3", [bash("l3", "gh run watch 99")], usage(300, 100, 1000)), // raw 1400, weighted 900
  result(9, "l3", false, undefined, 0),
  call(9, "L4", [text("Done.")], usage(400, 100, 1000)), //                  raw 1500, weighted 1000
];
// The author: 2 calls, raw 4600, weighted 6600.
const AUTHOR = [
  said(2, "You are the author of acceptance checks for one request. Sprint name: m2.", "a1"),
  call(2, "A1", [text("Writing the checks.")], usage(2000, 200), "a1"), //   raw 2200, weighted 3000
  call(3, "A2", [text("Four checks.")], usage(2100, 300), "a1"), //          raw 2400, weighted 3600
];
// A subagent whose role is not known: 2 calls, raw 1600, weighted 2000. Its sleep is not the lead's.
const OTHER = [
  said(4, "List the files under src and say what each one does.", "u1"),
  call(4, "U1", [bash("u1", "sleep 30")], usage(700, 50), "u1"), //          raw 750, weighted 950
  result(4, "u1", false, "u1", 30),
  call(5, "U2", [text("Three files.")], usage(800, 50), "u1"), //            raw 850, weighted 1050
];
// The writer: 5 calls, raw 15300, weighted 17200. `npm test` fails, an edit, it fails again at 12:30:
// that is the first failed fix, and the 5200 weighted tokens after it (W4, W5) are the rework.
// W4 comes 6 minutes after W3: its cache write is 2000.
const WRITER = [
  said(10, "Follow skills/onus/writer.md and build the work of sprint m2.", "w1"),
  call(10, "W1", [bash("w1", "npm test")], usage(3000, 100), "w1"), //       raw 3100, weighted 3500
  result(10, "w1", true, "w1", 30),
  call(11, "W2", [edit("w2")], usage(3000, 200), "w1"), //                   raw 3200, weighted 4000
  result(11, "w2", false, "w1", 30),
  call(12, "W3", [bash("w3", "npm test")], usage(3000, 300), "w1"), //       raw 3300, weighted 4500
  result(12, "w3", true, "w1", 30),
  call(18, "W4", [edit("w4")], usage(500, 100, 0, 2000), "w1"), //           raw 2600, weighted 3500
  result(18, "w4", false, "w1", 30),
  call(19, "W5", [bash("w5", "npm test")], usage(1000, 100, 2000), "w1"), // raw 3100, weighted 1700
  result(19, "w5", false, "w1", 30),
];

/** What the fixture gives: [weighted, raw, model calls] for each row, and the lines below the table. */
export const WANT = {
  Lead: [9100, 8300, 4],
  Author: [6600, 4600, 2],
  Writer: [17200, 15300, 5],
  "Other subagents": [2000, 1600, 2],
  total: [34900, 29800, 13],
  rework: 5200,
  leadWaits: 3,
  longWaits: 2,
  longWaitCacheWrite: 6000,
};

/** Runs `onus tokens m2` on the four transcripts in a fresh git repository. Returns { out, table, below }. */
export function run() {
  const root = mkdtempSync(join(tmpdir(), "onus-m2-tokens-"));
  dirs.push(root);
  const git = spawnSync("git", ["init", "-q"], { cwd: root, env });
  if (git.status !== 0) fixture(`git init failed: ${git.stderr}`);
  const files = [["lead", LEAD], ["author", AUTHOR], ["other", OTHER], ["writer", WRITER]].map(([name, entries]) => {
    const f = join(root, `${name}.jsonl`);
    writeFileSync(f, entries.map((e) => JSON.stringify(e)).join("\n") + "\n");
    return f;
  });
  const r = spawnSync(process.execPath, [CLI, "tokens", "m2", ...files], { cwd: root, env, encoding: "utf8" });
  if (r.status !== 0) fail(`onus tokens m2 <4 transcripts> exits ${r.status}: ${(r.stderr || r.stdout).trim().split("\n").slice(-3).join(" ")}`);
  const lines = r.stdout.split("\n");
  const first = lines.findIndex((l) => l.trim().startsWith("|"));
  if (first < 0) fail("onus tokens printed no table");
  let end = first;
  while (end < lines.length && lines[end].trim().startsWith("|")) end++;
  const table = lines.slice(first, end).map((l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
  // Below the table, the list of opened skill files is not part of the token numbers.
  const below = lines.slice(end).filter((l) => l.trim() && !/\.md\b/.test(l));
  return { out: r.stdout, table, below };
}

/** A cell (or a word of a line) as a number: digits with "," "_" or spaces between them. Else NaN. */
export const num = (s) => {
  const t = String(s).replace(/[`*]/g, "").trim();
  return /^\d{1,3}([,_  ]?\d{3})*(\.\d+)?$/.test(t) ? Number(t.replace(/[,_  ]/g, "")) : NaN;
};

/** The numbers in a line of text. */
export const numbers = (line) => (line.match(/\d[\d,_ ]*(?:\.\d+)?/g) ?? []).map((m) => num(m.replace(/[,_]$/, ""))).filter((n) => !Number.isNaN(n));

/** The row of the table whose first cell starts with `name`, case ignored. */
export const row = (table, name) => table.find((r) => r[0].replace(/[`*]/g, "").trim().toLowerCase().startsWith(name.toLowerCase()));

/** Whether the row holds a cell equal to each number, each in its own cell. */
export function holds(r, want) {
  const cells = r.slice(1).map(num);
  const used = new Set();
  return want.every((n) => {
    const i = cells.findIndex((c, k) => c === n && !used.has(k));
    if (i < 0) return false;
    used.add(i);
    return true;
  });
}

export const show = (r) => (r ? `| ${r.join(" | ")} |` : "no such row");

// level: surface
// Two parts. First, `onus tokens s1 <file>` on one transcript of a main session with no subagent lines (what a
// cloud session keeps) gives tokens in one row only, and that row is the whole total: the lead alone, nothing for
// the author, the cross-examination or other subagents. Second, docs/reference.md says so: one paragraph or table
// row of it names a cloud session, `onus tokens`, the subagent transcripts that are not there, and the lead (or the
// main session). The first part holds now; the second is the work.
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const ROOT = resolve(process.env.ONUS_ROOT || process.cwd());
const CLI = join(ROOT, "scripts", "onus.mjs");
const REF = join(ROOT, "docs", "reference.md");
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && !k.startsWith("ONUS_") && !k.startsWith("NODE_TEST")));
const dir = realpathSync(mkdtempSync(join(tmpdir(), "onus-m2r-")));
process.on("exit", () => rmSync(dir, { recursive: true, force: true }));
const out = (code, line) => { (code ? console.error : console.log)(line); process.exitCode = code; };

const run = () => {
  const g = spawnSync("git", ["init", "-q"], { cwd: dir, encoding: "utf8", env });
  if (g.status !== 0) return out(2, `fixture error: git init: ${g.stderr}`);
  const t = (at) => `2026-12-06T10:${at}:00Z`;
  const lead = [
    { type: "user", isSidechain: false, timestamp: t("00"), message: { role: "user", content: "Run sprint s1." } },
    { type: "assistant", isSidechain: false, timestamp: t("01"), message: { id: "m1", usage: { input_tokens: 1000, output_tokens: 100 }, content: [{ type: "text", text: "ok" }] } },
    { type: "user", isSidechain: false, timestamp: t("02"), message: { role: "user", content: "Go on." } },
    { type: "assistant", isSidechain: false, timestamp: t("03"), message: { id: "m2", usage: { input_tokens: 400, output_tokens: 20 }, content: [{ type: "text", text: "done" }] } },
  ];
  const file = join(dir, "lead.jsonl");
  writeFileSync(file, lead.map((e) => JSON.stringify(e)).join("\n") + "\n");
  const r = spawnSync("node", [CLI, "tokens", "s1", file], { cwd: dir, encoding: "utf8", env, timeout: 60_000 });
  if (r.status !== 0) return out(2, `fixture error: onus tokens exits ${r.status}: ${(r.stdout + r.stderr).trim().split("\n").slice(-3).join(" | ")}`);
  const rows = r.stdout.split("\n").filter((l) => /^\| [A-Z]/.test(l) && !l.startsWith("| Part "))
    .map((l) => l.split("|").map((c) => c.trim())).map((c) => ({ part: c[1], w: Number(c[2]) }));
  const total = rows.find((x) => x.part === "Total");
  const used = rows.filter((x) => x.part !== "Total" && x.w > 0);
  if (!total || total.w <= 0) return out(1, `not met: onus tokens on a lead-only transcript gives no total:\n${r.stdout}`);
  if (used.length !== 1 || used[0].w !== total.w) return out(1, `not met: onus tokens on a lead-only transcript puts tokens in ${used.length} rows (${used.map((x) => x.part).join(", ")}), wanted one row that is the whole total:\n${r.stdout}`);
  if (!existsSync(REF)) return out(1, "not met: no docs/reference.md");
  const text = readFileSync(REF, "utf8");
  const parts = text.split(/\n\s*\n/).flatMap((p) => (p.trim().startsWith("|") ? p.split("\n") : [p]));
  const said = parts.find((p) => /cloud/i.test(p) && /tokens/.test(p) && /subagent/i.test(p) && /transcript/i.test(p) && /\blead\b|main session/i.test(p));
  if (!said) return out(1, "not met: no paragraph or table row of docs/reference.md names a cloud session, `onus tokens`, the subagent transcripts and the lead together");
  return out(0, `onus tokens on a lead-only transcript gives one row (${used[0].part}, ${total.w} tokens) as the whole total, and docs/reference.md says a cloud session keeps no subagent transcript, so only the lead`);
};
run();

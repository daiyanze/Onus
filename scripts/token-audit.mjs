#!/usr/bin/env node
// Reads Claude Code transcripts (the session JSONL files under
// ~/.claude/projects) and gives what the runtime's summary does not: tool
// calls and weighted tokens per role and per category, output split into
// thinking and text, tool calls before the first edit, tokens spent after the
// first failed fix of a check, and the cache write of each call that follows
// a wait of more than 4 minutes.
//
//   node scripts/token-audit.mjs <session.jsonl> [<subagent.jsonl> ...]
import { readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** Price weights relative to uncached input (the token audit plan, in the git history before 2026-12-11). */
export const WEIGHTS = { input: 1, cacheWrite: 1.25, cacheRead: 0.1, output: 5 };
export const CATEGORIES = ["skillLoads", "docReads", "candidateScan", "ciWait", "tests", "review", "logRows", "other"];
/** A call later than this after the chain's previous call may find its cache gone. */
export const WAIT_MS = 4 * 60_000;
const EDITS = new Set(["Edit", "MultiEdit", "Write", "NotebookEdit"]);
const REVIEW = /cross-examine|\breview/i;
// Roles of a subagent, from its first prompt (the bench's "Measures", in the git history before 2026-12-11). The writer rule
// comes first: a prompt that names `writer.md` makes a writer, whatever else it says (plan revision 9).
// Only a prompt that names `cross-examine` or `examine` makes a reviewer; "review" alone does not.
const ROLE_RULES = [["writer", /(?:^|[\s/`'"(])writer\.md\b/i], ["reviewer", /cross-examine|\bexamine\b/i], ["checks", /acceptance checks?/i], ["challenger", /challenger/i]];
const subagentRole = (prompt, id) => ROLE_RULES.find(([, re]) => re.test(prompt))?.[0] ?? `subagent-${id}`;
const TESTS = /\b(npm (run )?(test|check)|npm run test:\w+|bun test|node --test|npx (vitest|jest)|vitest|jest|pytest|go test|cargo test|make (test|check))\b/;

const n = (v) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const round = (x) => Math.round(x * 10) / 10;
export const weighted = (u) => u.input * WEIGHTS.input + u.cacheWrite * WEIGHTS.cacheWrite + u.cacheRead * WEIGHTS.cacheRead + u.output * WEIGHTS.output;

/** The category of one tool call. Every call of a reviewer is review. */
export function category(name, input = {}, role = "writer") {
  if (role === "reviewer") return "review";
  const path = String(input.file_path ?? input.notebook_path ?? input.path ?? "");
  const cmd = String(input.command ?? "");
  const text = `${input.description ?? ""} ${input.prompt ?? ""} ${input.subagent_type ?? ""}`;
  if (/(^|\/)\.runs\//.test(path) || /(^|[\s/])\.runs\//.test(cmd)) return "logRows";
  if (name === "Skill" || (name === "Read" && /(^|\/)(skills\/.+\.md|SKILL\.md)$/.test(path))) return "skillLoads";
  if (name === "Read" && /\.md$/.test(path)) return "docReads";
  if ((name === "Task" || name === "Agent") && REVIEW.test(text)) return "review";
  if (name !== "Bash") return "other";
  if (/\bgh (pr checks|run (watch|view))\b|\bsleep \d/.test(cmd)) return "ciWait";
  if (/\bgh (pr (review|diff|comment)|api \S*\/(reviews|comments))\b/.test(cmd)) return "review";
  if (/\bgh (issue (list|view)|pr list)\b/.test(cmd)) return "candidateScan";
  if (TESTS.test(cmd)) return "tests";
  if (/\b(cat|head|sed -n|less)\b[^|]*\.md\b/.test(cmd)) return "docReads";
  return "other";
}

const chainOf = (e) => (e.isSidechain ? `agent-${e.agentId ?? "sidechain"}` : "main");
const blocks = (e) => (Array.isArray(e.message?.content) ? e.message.content : []);
const textOf = (c) => (typeof c === "string" ? c : Array.isArray(c) ? c.map((b) => b.text ?? "").join("\n") : "");

/**
 * Model calls, one per message id (Claude Code writes one line per content
 * block, each with the message's usage; the last line's usage is final),
 * with each chain's role. For a subagent: `writer` (its prompt names
 * `writer.md`), `reviewer` (`cross-examine`), `checks` (acceptance checks),
 * `challenger`, or `subagent-<id>`. The main session is `lead` when a
 * subagent is `writer`, else `writer`, so old transcripts keep their numbers.
 */
function calls(entries) {
  const roles = new Map();
  const byId = new Map();
  const results = new Map();
  for (const e of entries) {
    const chain = chainOf(e);
    if (e.type === "user") {
      if (!roles.has(chain)) {
        const prompt = textOf(e.message?.content);
        roles.set(chain, chain === "main" ? "writer" : subagentRole(prompt, e.agentId ?? "sidechain"));
      }
      for (const b of blocks(e)) if (b.type === "tool_result") results.set(b.tool_use_id, { at: Date.parse(e.timestamp), failed: b.is_error === true || /Exit code [1-9]/.test(textOf(b.content)) });
    }
    if (e.type !== "assistant" || !e.message?.usage) continue;
    const id = e.message.id ?? `${chain}:${byId.size}`;
    const c = byId.get(id) ?? { chain, at: Date.parse(e.timestamp), blocks: [] };
    c.usage = e.message.usage;
    c.blocks.push(...blocks(e));
    byId.set(id, c);
  }
  if ([...roles].some(([chain, role]) => chain !== "main" && role === "writer")) roles.set("main", "lead");
  return [...byId.values()].map((c) => {
    const role = roles.get(c.chain) ?? (c.chain === "main" ? "writer" : `subagent-${c.chain.slice(6)}`);
    const u = { input: n(c.usage.input_tokens), output: n(c.usage.output_tokens), cacheRead: n(c.usage.cache_read_input_tokens), cacheWrite: n(c.usage.cache_creation_input_tokens) };
    const tools = c.blocks.filter((b) => b.type === "tool_use").map((b) => ({ ...b, category: category(b.name, b.input, role), result: results.get(b.id) }));
    const thinking = c.blocks.reduce((t, b) => t + (b.type === "thinking" ? String(b.thinking ?? "").length : 0), 0);
    const other = c.blocks.reduce((t, b) => t + (b.type === "text" ? String(b.text ?? "").length : b.type === "tool_use" ? JSON.stringify(b.input ?? {}).length : 0), 0);
    return { ...c, role, usage: u, weighted: weighted(u), tools, thinkingShare: thinking + other ? thinking / (thinking + other) : 0 };
  });
}

/**
 * The first failed fix of a check: a check (a test or check command) fails,
 * the writer edits, and the same command fails again. Returns the time of
 * that second failure, or null. `writer` holds the calls of the role
 * `writer`: the main session, or the writer subagent when there is a lead.
 */
function firstFailedFix(writer) {
  const failed = new Map(); // command -> edited since it failed
  for (const c of writer) {
    for (const t of c.tools) {
      if (EDITS.has(t.name)) for (const k of failed.keys()) failed.set(k, true);
      if (t.category !== "tests" || !t.result) continue;
      const cmd = String(t.input?.command ?? "").trim();
      if (!t.result.failed) failed.delete(cmd);
      else if (failed.get(cmd) === true) return t.result.at;
      else failed.set(cmd, false);
    }
  }
  return null;
}

/** Whether the main session loaded both the plan and the run skill an arm installed (`roles` from method.mjs). */
export function methodRan(loaded, roles) {
  if (!roles?.plan || !roles?.run) return false;
  return loaded.includes(roles.plan) && loaded.includes(roles.run);
}

/** The audit of one session: its main transcript and its subagents' entries. */
export function audit(entries) {
  const all = calls(entries).sort((a, b) => a.at - b.at);
  const byRole = {};
  const byCategory = Object.fromEntries(CATEGORIES.map((k) => [k, { toolCalls: 0, weighted: 0 }]));
  const output = { thinking: 0, text: 0 };
  const cacheAfterWait = [];
  const last = new Map();
  for (const c of all) {
    const r = (byRole[c.role] ??= { calls: 0, toolCalls: 0, input: 0, output: 0, cacheRead: 0, cacheWrite: 0, weighted: 0, outputSplit: { thinking: 0, text: 0 }, tools: {} });
    r.calls++;
    r.toolCalls += c.tools.length;
    // Tool names and counts only: no argument is kept.
    for (const t of c.tools) r.tools[t.name] = (r.tools[t.name] ?? 0) + 1;
    for (const k of ["input", "output", "cacheRead", "cacheWrite"]) r[k] += c.usage[k];
    r.weighted += c.weighted;
    const cats = c.tools.length ? c.tools.map((t) => t.category) : [c.role === "reviewer" ? "review" : "other"];
    for (const t of c.tools) byCategory[t.category].toolCalls++;
    for (const k of cats) byCategory[k].weighted += c.weighted / cats.length;
    const thinking = Math.round(c.usage.output * c.thinkingShare);
    output.thinking += thinking;
    output.text += c.usage.output - thinking;
    r.outputSplit.thinking += thinking;
    r.outputSplit.text += c.usage.output - thinking;
    const prev = last.get(c.chain);
    if (prev !== undefined && c.at - prev > WAIT_MS) cacheAfterWait.push({ role: c.role, gapSec: Math.round((c.at - prev) / 1000), cacheWrite: c.usage.cacheWrite, cacheRead: c.usage.cacheRead });
    last.set(c.chain, c.at);
  }
  // Output per role: its tokens, and the thinking and text split of them (roadmap Metrics).
  for (const r of Object.values(byRole)) {
    r.weighted = round(r.weighted);
    r.output = { tokens: r.output, ...r.outputSplit };
    delete r.outputSplit;
  }
  for (const k of CATEGORIES) byCategory[k].weighted = round(byCategory[k].weighted);
  const main = all.filter((c) => c.chain === "main");
  const mainTools = main.flatMap((c) => c.tools);
  const firstEdit = mainTools.findIndex((t) => EDITS.has(t.name));
  const failedAt = firstFailedFix(all.filter((c) => c.role === "writer"));
  // Skills the main session loaded: a Skill call, or a read of a skill's SKILL.md.
  const skillsLoaded = [...new Set(mainTools.flatMap((t) => {
    if (t.name === "Skill" && t.input?.skill) return [String(t.input.skill).replace(/^.*:/, "")];
    const m = t.name === "Read" ? String(t.input?.file_path ?? "").match(/skills\/([\w-]+)\/SKILL\.md$/) : null;
    return m ? [m[1]] : [];
  }))];
  return {
    calls: all.length,
    weighted: round(all.reduce((t, c) => t + c.weighted, 0)),
    byRole,
    byCategory,
    output,
    toolCallsBeforeFirstEdit: firstEdit === -1 ? null : firstEdit,
    tokensAfterFirstFailedFix: failedAt === null ? 0 : round(all.filter((c) => c.at > failedAt).reduce((t, c) => t + c.weighted, 0)),
    cacheAfterWait,
    skillsLoaded,
    reviewRan: (byRole.reviewer?.calls ?? 0) > 0,
    // Per-call usage, for counting cost call by call (lib/prices.mjs). Not written to results.
    callUsage: all.map((c) => c.usage),
  };
}

const parse = (text) => text.split("\n").filter((l) => l.trim()).flatMap((l) => {
  try { return [JSON.parse(l)]; } catch { return []; }
});

/** The audit of transcript files: the session's own file and its subagents' files. */
export const auditFiles = (files) => audit(files.flatMap((f) => parse(readFileSync(f, "utf8"))));

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  if (process.argv.length < 3) {
    console.error("usage: node scripts/token-audit.mjs <session.jsonl> [<subagent.jsonl> ...]");
    process.exit(2);
  }
  console.log(JSON.stringify(auditFiles(process.argv.slice(2)), null, 2));
}

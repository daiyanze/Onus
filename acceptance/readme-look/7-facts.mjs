// level: structure
// Criterion 7, in README.md and README.zh-CN.md: the facts that a file can show.
// - The example of `onus verify` output is real: each result line ("verify: <result>, <n> of <m> checks pass.
//   Evidence: evidence/<sprint>.md") names an evidence file that is here, and that file's first lines give the
//   same result and the same counts ("**<result>** · <n> of <m> checks pass"). Each README has one or more.
// - The rows of `onus run` (Claude Code, Codex) still end in "not confirmed yet" (README.md) and "尚未确认"
//   (README.zh-CN.md).
// - Breaker Delta is named only in the section on the old method (the one that names bench/legacy), and no link
//   goes to it (none is there at the base).
// - No hidden content: no HTML comment, no "hidden" attribute or display:none, no link definition used as a
//   comment ("[//]: #"), no zero-width character.
// - Each link to a file of this repository (relative, or a blob/tree page of daiyanze/Onus) goes to a file that is
//   here; each `onus <command>` is a command that scripts/onus.mjs takes; each `npm run <script>` is a script of
//   package.json.
import { execFileSync } from "node:child_process";
import { BASE, ROOT, FILES, VERIFY_LINE, commands, exists, fail, fences, fixture, marked, namedCommands, ok, read, sections, cells } from "./lib.mjs";

const real = commands();
const scripts = new Set(Object.keys(JSON.parse(read("package.json")).scripts || {}));
const BREAKER = /breaker[\s-]*delta|breakerdelta|浪尖雷达/i;
const breakerLinks = (t) => [...t.matchAll(/\]\(([^)]*)\)|href\s*=\s*["']([^"']*)["']|https?:\/\/[^\s)>"']+/gi)].map((m) => m[1] ?? m[2] ?? m[0]).filter((u) => /breaker/i.test(u));
let baseLinks = [];
for (const f of FILES) {
  try { baseLinks.push(...breakerLinks(execFileSync("git", ["show", `${BASE}:${f}`], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }))); }
  catch { fixture(`cannot read ${f} at ${BASE.slice(0, 7)} (no git history?)`); }
}
baseLinks = new Set(baseLinks);

const problems = [];
const seen = [];
for (const [file, want] of [["README.md", "not confirmed yet"], ["README.zh-CN.md", "尚未确认"]]) {
  const text = read(file);
  const p = (m) => problems.push(`${file}: ${m}`);
  // The example of verify output.
  const results = fences(text).flatMap((b) => b.body.split("\n")).map((l) => l.match(VERIFY_LINE)).filter(Boolean);
  if (!results.length) p("no example of `onus verify` output (\"verify: <result>, <n> of <m> checks pass. Evidence: evidence/<sprint>.md\") in a fenced block");
  for (const [, result, , n, m, ev] of results) {
    if (!exists(ev)) { p(`the example names ${ev}, which is not here`); continue; }
    const head = read(ev).split("\n").slice(0, 6).join("\n");
    const got = head.match(/\*\*(pass|fail|tamper|blocked)\*\*\s*·\s*(\d+) of (\d+) checks pass/);
    if (!got) p(`${ev} has no result line in its first lines`);
    else if (got[1] !== result || got[2] !== n || got[3] !== m) p(`the example says "${result}, ${n} of ${m}", and ${ev} says "${got[1]}, ${got[2]} of ${got[3]}"`);
  }
  // The rows of onus run.
  for (const runtime of ["Claude Code", "Codex"]) {
    const row = text.split("\n").filter((l) => /^\s*\|/.test(l)).map(cells).find((c) => c[0] === runtime && c.some((x) => /\$ONUS_PROMPT/.test(x)));
    if (!row) p(`no row of \`onus run\` for ${runtime}`);
    else if (row[row.length - 1] !== want) p(`the ${runtime} row of \`onus run\` ends in "${row[row.length - 1]}", not "${want}"`);
  }
  // Breaker Delta.
  const secs = sections(text);
  const preamble = secs.length ? text.split("\n").slice(0, secs[0].start).join("\n") : text;
  if (BREAKER.test(preamble)) p("names Breaker Delta at the top");
  for (const s of secs) if (BREAKER.test(`${s.heading}\n${s.body}`) && !/bench\/legacy/.test(s.body)) p(`names Breaker Delta in "${s.heading}", not the section on the old method`);
  const fresh = breakerLinks(text).filter((u) => !baseLinks.has(u));
  if (fresh.length) p(`new link${fresh.length > 1 ? "s" : ""} to Breaker Delta: ${fresh.join(", ")}`);
  // Hidden content.
  if (/<!--/.test(text)) p("has an HTML comment (hidden from the reader)");
  if (/<[a-z][^>]*\s(hidden\b|style\s*=\s*["'][^"']*display\s*:\s*none)/i.test(text)) p("has an element hidden from the reader");
  if (/^\s*\[(\/\/|comment|_)\]:/im.test(text)) p("has a link definition used as a comment (hidden from the reader)");
  if (/[​-‍⁠﻿]/.test(text)) p("has a zero-width character");
  // Links to files, commands, npm scripts.
  const prose = marked(text).filter((x) => !x.fenced).map((x) => x.line).join("\n");
  const targets = [...prose.matchAll(/\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)|\b(?:href|src)\s*=\s*["']([^"']+)["']/g)].map((x) => x[1] ?? x[2]);
  for (const t of targets) {
    if (t.startsWith("#") || /^mailto:/i.test(t)) continue;
    if (/^https?:/i.test(t)) {
      const path = t.match(/^https?:\/\/github\.com\/daiyanze\/onus\/(?:blob|tree)\/[\w.-]+\/([^?#]+)/i);
      if (path && !exists(decodeURIComponent(path[1]).replace(/\/$/, ""))) p(`a link goes to ${t}, and ${path[1]} is not here`);
      continue;
    }
    const rel = decodeURIComponent(t.replace(/^\.\//, "").replace(/[?#].*$/, "")).replace(/\/$/, "");
    if (rel && !exists(rel)) p(`a link goes to ${t}, which is not a file here`);
  }
  const unknown = [...namedCommands(text)].filter((c) => !real.has(c));
  if (unknown.length) p(`names ${unknown.map((c) => `\`onus ${c}\``).join(", ")}, which scripts/onus.mjs does not take`);
  const npm = [...text.matchAll(/\bnpm run ([\w:-]+)/g)].map((x) => x[1]).filter((s) => !scripts.has(s));
  if (npm.length) p(`names \`npm run ${npm.join("`, `npm run ")}\`, which package.json does not have`);
  seen.push(`${file} (${results.length} verify example${results.length === 1 ? "" : "s"})`);
}
if (problems.length) fail(problems.join("; "));
ok(`the facts a file can show stay true in each README: the onus verify example matches its evidence file, the onus run rows stay not confirmed, Breaker Delta only in the old method with no new link, nothing hidden, each file link, command and npm script is real: ${seen.join(", ")}`);

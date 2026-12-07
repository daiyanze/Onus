// level: structure
// Criterion 9, in README.md and README.zh-CN.md: the section "Supported agents" (in README.zh-CN.md, the section
// at the same place) has a table with:
// - a row for each of Claude Code, Claude (Cowork), Codex and Pi (the first cell: "Claude Code"; a cell with
//   "Cowork"; "Codex"; "Pi");
// - three columns or more (the agent, how to install, the status), and no empty cell in these rows.
// README.md: each of the four rows has a status word (confirm..., verif..., observ..., tested, tried), and the
// rows of Codex and Pi say what is not confirmed ("not confirmed", "not yet confirmed", "unconfirmed", "not
// verified", "not tested", "not tried"): VALIDATION.md says of Pi and Codex "Not confirmed on a machine".
// The check cannot see that each way to install works.
import { EN, ZH, fail, layout, ok, plain, tables, flat } from "./lib.mjs";

const NAME = "Supported agents";
const L = layout("there is no table of agents", NAME);
const AGENTS = [["Claude Code", /^Claude Code$/i], ["Claude (Cowork)", /cowork/i], ["Codex", /^Codex\b/i], ["Pi", /^Pi\b/]];
const STATUS = /confirm|verif|observ|\btested\b|\btried\b/i;
const NOT = /\bnot (yet )?(confirmed|verified|tested|tried)\b|\bunconfirmed\b|\bunverified\b|\buntested\b/i;
const clean = (c) => flat(plain(c).replace(/[`*_]/g, ""));
const problems = [];
const seen = [];
for (const [file, key] of [[EN, "en"], [ZH, "zh"]]) {
  const s = L[key][NAME];
  const p = (m) => problems.push(`${file}, "${s.heading}": ${m}`);
  const rowOf = (t, re) => t.rows.find((r) => re.test(clean(r[0] || "")));
  const table = tables(s.body).map((t) => ({ t, n: AGENTS.filter(([, re]) => rowOf(t, re)).length })).sort((a, b) => b.n - a.n)[0];
  if (!table) { p("no table"); continue; }
  const missing = AGENTS.filter(([, re]) => !rowOf(table.t, re)).map(([n]) => n);
  if (missing.length) { p(`the table has no row for ${missing.join(", ")}`); continue; }
  if (table.t.header.length < 3) p(`the table has ${table.t.header.length} columns; three or more (the agent, how to install, the status)`);
  for (const [agent, re] of AGENTS) {
    const row = rowOf(table.t, re);
    if (row.length < table.t.header.length || row.some((c) => !clean(c))) p(`the row of ${agent} has an empty cell`);
    if (file !== EN) continue;
    const rest = row.slice(1).map(clean).join(" | ");
    if (!STATUS.test(rest)) p(`the row of ${agent} has no status (what is confirmed, and what is not)`);
    else if ((agent === "Codex" || agent === "Pi") && !NOT.test(rest)) p(`the row of ${agent} does not say what is not confirmed (VALIDATION.md: "Not confirmed on a machine")`);
  }
  seen.push(`${file} (${table.t.header.length} columns)`);
}
if (problems.length) fail(problems.join("; "));
ok(`"Supported agents" of each README is a table with a row for Claude Code, Claude (Cowork), Codex and Pi, each with how to install and a status; README.md says what is not confirmed for Codex and Pi: ${seen.join(", ")}`);

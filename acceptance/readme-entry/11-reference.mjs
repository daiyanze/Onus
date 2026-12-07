// level: structure
// Criterion 11 (and the facts of criterion 13 that move with the reference content).
// A. docs/reference.md holds, with nothing lost, these sections of README.md at the base (308dcd3): "Features",
//    "Commands", "Workflows", "Setup", "Runtimes for `onus run`", "The old method", "Versions", "Sources".
//    For each of them, docs/reference.md has: each table row (a row with each cell of the base row, in the same
//    column; a link counts as its text, so a path may change); each fenced block, line for line (the caller
//    workflow YAML, the `onus run` command); each code span (each `onus` command and its flags); each link (to the
//    same web page or the same file of the repository); each number; and, for each item of "Sources", its first
//    three words.
// B. The facts of earlier checks that read them in README.md hold in docs/reference.md:
//    - each command that scripts/onus.mjs takes is named as `onus <command>` (a5-readme/2);
//    - each shipped workflow of skills/onus/workflows/ is named (a5-readme/3);
//    - the setup: the status "onus / verify", a ruleset with a required status check, the sprint branches and main
//      in one paragraph, a caller workflow under .github/workflows/ on pull_request_target with a job "onus" that
//      uses daiyanze/Onus/.github/workflows/onus-verify.yml (a1-status/1 to 4);
//    - the runtimes: the rows of Claude Code and Codex with a start and a continue command with "$ONUS_PROMPT",
//      Claude Code with --session-id and --resume "$ONUS_SESSION", each "not confirmed yet", and one full
//      `onus run` line with --start and --continue (a1-runtimes/1 to 3, n1-run/6, g3-records/1, readme-look/7);
//    - `onus probe`, `--blocks`, `onus ci` with `--setup` in one line, `scripts/onus-probe.mjs` (n2-gate/5).
// C. README.md and README.zh-CN.md each link to docs/reference.md from "Documentation".
// D. Each relative link and each "#anchor" of README.md, README.zh-CN.md and docs/reference.md (outside fenced
//    blocks; a blob or tree page of daiyanze/Onus counts) goes to a file that is here, and to a heading of it.
// The check cannot see that a sentence of the base, outside these parts, is still there word for word.
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { EN, REF, ROOT, ZH, broken, cells, commands, exists, fail, fences, fixture, flat, layout, links, name, ok, plain, read, readBase, resolve, sections, short, spans, tables, unfenced } from "./lib.mjs";

if (!exists(REF)) fail(`${REF} is not there: the reference content is not moved`);
const ref = read(REF);
const problems = [];
const cell = (c) => flat(plain(c));
const refRows = tables(ref).flatMap((t) => t.rows.map((r) => r.map(cell)));
const refBlocks = fences(ref).map((b) => b.body.replace(/[ \t]+$/gm, "").trim());
const refSpans = new Set(spans(ref));
const target = (file, t) => { const r = resolve(file, t); return r.kind === "web" ? r.url.replace(/\/$/, "") : r.kind === "file" ? `file:${r.path}` : null; };
const refLinks = new Set(links(ref).map((l) => target(REF, l.target)));
const refSeen = flat(plain(unfenced(ref)));
const refNumbers = new Set(refSeen.match(/\d+(?:\.\d+)*/g) || []);

// A. Nothing lost.
const base = readBase(EN);
const PARTS = ["Features", "Commands", "Workflows", "Setup", "Runtimes for `onus run`", "The old method", "Versions", "Sources"];
const count = { rows: 0, blocks: 0, spans: 0, links: 0 };
for (const part of PARTS) {
  const s = sections(base).find((x) => name(x.heading) === name(part));
  if (!s) fixture(`${EN} at the base has no section "${part}"`);
  const lost = [];
  for (const t of tables(s.body)) for (const row of t.rows.map((r) => r.map(cell))) {
    count.rows++;
    if (!refRows.some((r) => row.every((c, k) => (r[k] || "").includes(c)))) lost.push(`the table row ${short(row.join(" | "), 70)}`);
  }
  for (const b of fences(s.body)) {
    count.blocks++;
    if (!refBlocks.includes(b.body.replace(/[ \t]+$/gm, "").trim())) lost.push(`the ${b.info || "fenced"} block that starts ${short(b.body.split("\n")[0], 50)}`);
  }
  for (const c of new Set(spans(s.body))) { count.spans++; if (!refSpans.has(c)) lost.push(`the code span \`${c}\``); }
  for (const l of links(s.body)) {
    const t = target(EN, l.target);
    if (!t) continue;
    count.links++;
    if (!refLinks.has(t)) lost.push(`the link to ${l.target}`);
  }
  for (const n of new Set(flat(plain(unfenced(s.body))).match(/\d+(?:\.\d+)*/g) || [])) if (!refNumbers.has(n)) lost.push(`the number ${n}`);
  if (name(part) === "sources") {
    const items = unfenced(s.body).split(/\n(?=\s*[-*+]\s)/).map((x) => flat(plain(x.replace(/^\s*[-*+]\s+/, "")))).filter(Boolean);
    for (const it of items) { const head = it.split(" ").slice(0, 3).join(" "); if (!refSeen.includes(head)) lost.push(`the source ${short(head, 50)}`); }
  }
  if (lost.length) problems.push(`${REF} lost from "${part}" of the base README: ${lost.slice(0, 4).join(", ")}${lost.length > 4 ? ` and ${lost.length - 4} more` : ""}`);
}

// B. The facts of earlier checks.
const named = new Set([...refSpans].map((c) => (c.match(/^(?:node\s+scripts\/)?onus(?:\.mjs)?\s+([a-z][\w-]*)/) || [])[1]).filter(Boolean));
const noCommand = commands().filter((c) => !named.has(c));
if (noCommand.length) problems.push(`${REF} does not name ${noCommand.map((c) => `\`onus ${c}\``).join(", ")}`);
const dir = "skills/onus/workflows";
if (!exists(dir)) fixture(`${dir} is missing`);
const flows = readdirSync(join(ROOT, dir)).filter((f) => f.endsWith(".md") && f !== "TEMPLATE.md").map((f) => f.slice(0, -3)).sort();
const noFlow = flows.filter((n) => !new RegExp(`(?<![\\w-])${n}(?![\\w-])`).test(ref));
if (noFlow.length) problems.push(`${REF} does not name the shipped workflow${noFlow.length > 1 ? "s" : ""} ${noFlow.join(", ")}`);
// The setup: the section that holds the caller workflow.
const refSections = sections(ref);
const within = (re) => refSections.find((s) => re.test(s.body)) || { heading: "the file", body: ref };
const setup = within(/uses:\s*["']?daiyanze\/Onus\/\.github\/workflows\/onus-verify\.yml@\S+/);
const yaml = fences(setup.body).find((b) => /uses:\s*["']?daiyanze\/Onus\/\.github\/workflows\/onus-verify\.yml@\S+/.test(b.body));
const setupProse = unfenced(setup.body);
const s = (m) => problems.push(`${REF}, the setup of the CI check: ${m}`);
if (!yaml) s('no code block with "uses: daiyanze/Onus/.github/workflows/onus-verify.yml@<ref>"');
else {
  if (!/\bpull_request_target\b/.test(yaml.body)) s("the caller workflow does not run on pull_request_target");
  if (!/^jobs:\s*\n(?:.*\n)*?\s+onus:\s*$/m.test(yaml.body)) s('the caller workflow has no job named "onus"');
  if (!/\.github\/workflows\/[\w.-]+\.ya?ml/.test(setup.body.replace(/daiyanze\/Onus\/\.github\/workflows\/\S*/g, ""))) s("it does not name the file under .github/workflows/ that the project adds");
  if (!/\bonus \/ verify\b/.test(setup.body)) s('it does not name the status "onus / verify"');
  if (!/rule\s?set|branch protection/i.test(setupProse) || !/requir\w*[^.\n]{0,80}status|status[^.\n]{0,80}requir/i.test(setupProse)) s("it does not say that the setting is a ruleset with a required status check");
  if (!setupProse.split(/\n\s*\n/).some((p) => /sprint/i.test(p) && /(?<![@\w])main\b/.test(p))) s("it does not name, in one paragraph, the sprint branches and main");
}
// The runtimes.
const START = 'claude -p --session-id "$ONUS_SESSION" "$ONUS_PROMPT"', RESUME = 'claude -p --resume "$ONUS_SESSION" "$ONUS_PROMPT"';
const r = (m) => problems.push(`${REF}, the runtimes for \`onus run\`: ${m}`);
const row = (n) => (ref.split("\n").filter((l) => /^\s*\|/.test(l)).map(cells).find((c) => c[0] === n && c.some((x) => /\$ONUS_PROMPT/.test(x))) || []).slice(1);
const claude = row("Claude Code"), codex = row("Codex");
if (claude[0] !== `\`${START}\`` || claude[1] !== `\`${RESUME}\`` || claude.at(-1) !== "not confirmed yet") r(`the Claude Code row is ${JSON.stringify(claude)}`);
if (codex[0] !== '`codex exec "$ONUS_PROMPT"`' || codex[1] !== '`codex exec resume --last "$ONUS_PROMPT"`' || codex.at(-1) !== "not confirmed yet") r(`the Codex row is ${JSON.stringify(codex)}`);
const run = within(/claude -p/);
const one = run.body.replace(/\\\r?\n/g, " ").split("\n").find((l) => /onus(\.mjs)?\s+run\s+\S/.test(l) && l.includes("--start") && l.includes("--continue"));
if (!one || !one.includes(`--start '${START}'`) || !one.includes(`--continue '${RESUME}'`)) r("no full `onus run <sprint>` line with --start and --continue of Claude Code");
if (refSections.filter((x) => /claude -p|codex exec/.test(x.body)).length > 1) r("the runtime commands are in more than one section");
// The probe and the setup flag.
const lines = ref.split("\n");
const noProbe = [[/\bonus probe\b/.test(ref), "`onus probe`"], [/--blocks\b/.test(ref), "`--blocks`"], [lines.some((l) => /\bonus ci\b/.test(l) && /--setup\b/.test(l)), "`onus ci --setup`"], [ref.includes("scripts/onus-probe.mjs"), "`scripts/onus-probe.mjs`"]].filter(([has]) => !has).map(([, w]) => w);
if (noProbe.length) problems.push(`${REF} does not name ${noProbe.join(", ")}`);

// C. Each README links to it from "Documentation".
const L = layout(`no "Documentation" links to ${REF}`, "Documentation");
for (const [file, key] of [[EN, "en"], [ZH, "zh"]]) {
  const d = L[key].Documentation;
  if (!links(d.body).some((l) => { const x = resolve(file, l.target); return x.kind === "file" && x.path === REF; })) problems.push(`${file}, "${d.heading}": no link to ${REF}`);
}

// D. Each relative link and each anchor.
let n = 0;
for (const file of [EN, ZH, REF]) {
  const bad = [];
  for (const l of links(read(file))) { n++; const b = broken(file, l.target); if (b) bad.push(b); }
  if (bad.length) problems.push(`${file}: ${bad.length} link${bad.length > 1 ? "s" : ""} that lead${bad.length > 1 ? "" : "s"} nowhere: ${[...new Set(bad)].slice(0, 4).join("; ")}`);
}
if (problems.length) fail(problems.join("; "));
ok(`${REF} holds the reference content of the base README with nothing lost (${count.rows} table rows, ${count.blocks} fenced blocks, ${count.spans} code spans, ${count.links} links of ${PARTS.length} sections), the ${commands().length} commands, the ${flows.length} workflows, the setup of the CI check and the runtime rows ("not confirmed yet"); each README links to it from "Documentation"; each of the ${n} links of the three files leads to a file or a heading that exists`);

// Criterion 1: VALIDATION.md gets a section on the core as it is now. It
// says what the evidence files (evidence/*.md) show and what no run has
// shown. The trial runs of `onus run` and the first night are "not run".
// What this check sees: a "## " section that is not in VALIDATION.md at the
// base, that names evidence/ (and each evidence/<name>.md it names is
// there), with a line that names `onus run` and says "not run", and a line
// that names the night and says "not run".
//
// Folded in, as steps that must stay true (they hold before the work, so
// they can have no check of their own):
// - Criterion 4: the README rows of `onus run` (Claude Code, Codex) still
//   end in "not confirmed yet" (README.md) and "尚未确认" (README.zh-CN.md).
// - Criterion 5: the new section does not name Breaker Delta; README.md
//   and README.zh-CN.md name it only in the section on the old method (the
//   one that names bench/legacy); no file of the three has a link to Breaker
//   Delta that it did not have at the base.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { BASE, BREAKER, ROOT, breakerLinks, cells, fail, ok, read, readBase, sections } from "./lib.mjs";

const V = "VALIDATION.md";
const now = read(V);
const before = readBase(V);
const problems = [];

// Criterion 1.
const old = new Set(sections(before).map((s) => s.heading));
const added = sections(now).filter((s) => s.heading && !old.has(s.heading));
const core = added.filter((s) => /evidence\//.test(s.body));
if (!core.length) {
  problems.push(added.length
    ? `no new section of ${V} names evidence/ (new: ${added.map((s) => `"${s.heading}"`).join(", ")})`
    : `${V} has no new "## " section`);
} else {
  const body = core.map((s) => s.body).join("\n");
  const missing = [...new Set(body.match(/evidence\/[\w.-]+\.md/g) || [])].filter((p) => !existsSync(join(ROOT, p)));
  if (missing.length) problems.push(`the new section names evidence files that are not there: ${missing.join(", ")}`);
  const lines = body.split("\n");
  if (!lines.some((l) => /onus run/.test(l) && /not run/i.test(l))) problems.push("the new section has no line that names `onus run` and says \"not run\"");
  if (!lines.some((l) => /night/i.test(l) && /not run/i.test(l))) problems.push("the new section has no line that names the first night and says \"not run\"");
  if (BREAKER.test(body)) problems.push("the new section on the core now names Breaker Delta");
}

// Criterion 4.
for (const [file, want] of [["README.md", "not confirmed yet"], ["README.zh-CN.md", "尚未确认"]]) {
  const text = read(file);
  for (const runtime of ["Claude Code", "Codex"]) {
    const row = text.split("\n").map(cells).find((c) => c && c[0] === runtime && c.some((x) => /\$ONUS_PROMPT/.test(x)));
    if (!row) problems.push(`${file} has no row of \`onus run\` for ${runtime}`);
    else if (row[row.length - 1] !== want) problems.push(`${file}: the ${runtime} row of \`onus run\` ends in "${row[row.length - 1]}", not "${want}"`);
  }
}

// Criterion 5.
for (const file of ["README.md", "README.zh-CN.md"]) {
  const outside = sections(read(file)).filter((s) => !/bench\/legacy/.test(s.body) && BREAKER.test(`${s.heading}\n${s.body}`));
  if (outside.length) problems.push(`${file} names Breaker Delta outside the section on the old method: ${outside.map((s) => `"${s.heading || "(top)"}"`).join(", ")}`);
}
const baseLinks = new Set(["VALIDATION.md", "README.md", "README.zh-CN.md"].flatMap((f) => breakerLinks(readBase(f))));
const newLinks = ["VALIDATION.md", "README.md", "README.zh-CN.md"].flatMap((f) => breakerLinks(read(f)).filter((u) => !baseLinks.has(u)).map((u) => `${f}: ${u}`));
if (newLinks.length) problems.push(`new links to Breaker Delta: ${newLinks.join("; ")}`);

if (problems.length) fail(problems.join("; "));
ok(`${V} has a new section "${core.map((s) => s.heading).join('", "')}" on the core now, with the evidence files, and \`onus run\` trials and the first night "not run"; the README rows of \`onus run\` stay "not confirmed yet"; Breaker Delta only in the old method, no new link (base ${BASE.slice(0, 7)})`);

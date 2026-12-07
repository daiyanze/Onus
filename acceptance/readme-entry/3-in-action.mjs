// level: structure
// Criterion 3, in README.md and README.zh-CN.md: the section "See it in action" (in README.zh-CN.md, the section at
// the same place).
// - It links to one evidence file, evidence/<name>.md, that is in this repository, and to no other: one run only.
// - A quoted line is a line of a fenced block or of a block quote ("> ") of the section. Each quoted line is, word
//   for word, a line of that evidence file (a line of only "..." or "…" is a cut, and a line that ends in "..." or
//   "…" may be the start, 20 characters or more, of a line of the file). So no result is invented.
// - The quoted lines hold: a line of the request (the part "Request" of the file); the result line of the file
//   ("**pass** · <n> of <m> checks pass · head ..."); for one check or more that the section names by its file
//   name, a line of its output before the work ("Before, at the lock") and a line of its output now ("Now");
//   and two lines or more of the part "No check proves these" ("- not covered: ..." or "- not verified: ...").
// The quoted lines stay in English in README.zh-CN.md: they are the words of the file.
// The check cannot see that the run is a good example, or that the text around the lines is true.
import { EN, ZH, fail, layout, links, marked, ok, read, resolve, exists, short } from "./lib.mjs";

const NAME = "See it in action";
const L = layout("there is no run to see", NAME);

/** The parts of an evidence file. */
function evidence(text) {
  const lines = text.split("\n");
  const strip = (l) => l.replace(/^\s*>\s?/, "").trim();
  const out = { all: new Set(lines.flatMap((l) => [l.trim(), strip(l)]).filter(Boolean)), result: null, request: [], noProof: [], checks: [] };
  let part = "", check = null, mode = "", fenced = false;
  for (const line of lines) {
    if (!fenced && /^## /.test(line)) { part = line.slice(3).trim(); check = null; continue; }
    if (!out.result && /^\*\*(pass|fail|tamper|blocked)\*\* · \d+ of \d+ checks pass/.test(line)) out.result = line.trim();
    if (/^Request$/.test(part) && /^\s*>/.test(line) && strip(line)) out.request.push(strip(line));
    if (/^No check proves these/.test(part) && /^- not (covered|verified):/.test(line)) out.noProof.push(line.trim());
    if (!fenced && /^### /.test(line)) { check = { file: line.slice(4).replace(/:\s*(pass|FAIL.*)$/, "").trim(), before: [], now: [] }; out.checks.push(check); mode = ""; continue; }
    if (!check) continue;
    if (/^```/.test(line)) { fenced = !fenced; if (!fenced) mode = ""; continue; }
    if (!fenced && /^Before, at the lock/.test(line)) mode = "before";
    else if (!fenced && /^Now \(/.test(line)) mode = "now";
    else if (fenced && mode && line.trim()) check[mode].push(line.trim());
  }
  return out;
}
const CUT = /(\.\.\.|…)$/;
/** The line of `set` that a quoted line is (whole, or its start before a cut), or null. */
function match(q, set) {
  for (const x of set) if (x === q) return x;
  if (!CUT.test(q)) return null;
  const start = q.replace(CUT, "").trimEnd();
  if (start.length < 20) return null;
  for (const x of set) if (x.startsWith(start)) return x;
  return null;
}

const problems = [];
const seen = [];
for (const [file, key] of [[EN, "en"], [ZH, "zh"]]) {
  const s = L[key][NAME];
  const p = (m) => problems.push(`${file}, "${s.heading}": ${m}`);
  const files = [...new Set(links(s.body).map((l) => resolve(file, l.target)).filter((r) => r.kind === "file" && /^evidence\/[^/]+\.md$/.test(r.path)).map((r) => r.path))];
  if (files.length !== 1) { p(files.length ? `links to ${files.length} evidence files (${files.join(", ")}); the section shows one run only` : "no link to an evidence file (evidence/<name>.md)"); continue; }
  if (!exists(files[0])) { p(`links to ${files[0]}, which is not here`); continue; }
  const ev = evidence(read(files[0]));
  // The quoted lines.
  const quoted = [];
  for (const m of marked(s.body)) {
    const q = m.line.match(/^\s{0,3}>\s?(.*)$/);
    if (m.fenced && !/^\s{0,3}(`{3,}|~{3,})/.test(m.line)) quoted.push(m.line.trim());
    else if (!m.fenced && q && !/^\s*(`{3,}|~{3,})/.test(q[1])) quoted.push(q[1].trim());
  }
  const real = quoted.filter((q) => q && !/^(\[?(\.\.\.|…)\]?)$/.test(q));
  if (!real.length) { p("no quoted line (a fenced block or a block quote)"); continue; }
  const invented = real.filter((q) => !match(q, ev.all));
  if (invented.length) { p(`${invented.length} quoted line${invented.length > 1 ? "s are" : " is"} not word for word in ${files[0]}: ${short(invented[0])}`); continue; }
  const has = (set) => real.filter((q) => match(q, set));
  if (!has(ev.request).length) p(`quotes no line of the request of ${files[0]}`);
  if (!ev.result || !has([ev.result]).length) p(`does not quote the result line of ${files[0]} (${short(ev.result || "none")})`);
  const shown = ev.checks.filter((c) => s.body.includes(c.file) && has(c.before).length && has(c.now).length);
  if (!shown.length) p(`shows no check of ${files[0]} with its name, a line of its output before the work and a line of its output now`);
  const np = has(ev.noProof).length;
  if (np < 2) p(`quotes ${np} line${np === 1 ? "" : "s"} of "No check proves these" of ${files[0]}; two or more`);
  seen.push(`${file} (${files[0]}: ${real.length} quoted lines, check ${shown.map((c) => c.file).join(", ") || "none"})`);
}
if (problems.length) fail(problems.join("; "));
ok(`"See it in action" of each README shows one real run: it links to one evidence file, each quoted line is word for word in it, with the request, a check before and now, the result line and two lines or more that no check proves: ${seen.join("; ")}`);

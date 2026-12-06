// level: structure
// Criterion 8.
// - README.md has 220 lines at most.
// - README.zh-CN.md is in Chinese (30 lines or more with a Han character) and has the same parts as README.md, as
//   a reader sees them: both start with a centered top, with the same badge images; both have a mermaid diagram,
//   with the same count of lines in each; the same count of "## " and of "### " headings; the same count of tables,
//   with the same count of body rows in each, in order; the same count of fenced blocks; the same count of
//   in-page links; the same web links and links to files (a link between the two README files does not count);
//   the same `onus <command>` names; the same lines of `onus verify` output.
// - Plain, short sentences: in README.md, each sentence (outside fenced blocks and HTML tags, cell by cell, a code
//   span as one word) has 25 words at most; in README.zh-CN.md, each sentence has 50 Han characters at most.
// The check cannot see that the Chinese says the same as the English, or that a sentence is plain.
import { EN, VERIFY_LINE, ZH, anchorLinks, centered, fail, fences, headings, images, isBadge, marked, namedCommands, ok, read, tables, top } from "./lib.mjs";

const MAX = 220;
const en = read(EN), zh = read(ZH);
const problems = [];

const count = en.trimEnd().split("\n").length;
if (count > MAX) problems.push(`${EN} has ${count} lines; ${MAX} at most`);
const han = zh.split("\n").filter((l) => /\p{Script=Han}/u.test(l)).length;
if (han < 30) problems.push(`${ZH} has ${han} lines with a Chinese character; 30 or more make it a Chinese text`);

function parts(text) {
  const head = top(text);
  const c = centered(head);
  const first = head.split("\n").find((l) => l.trim()) || "";
  const prose = marked(text).filter((x) => !x.fenced).map((x) => x.line).join("\n");
  const links = [...prose.matchAll(/\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)|\bhref\s*=\s*["']([^"']+)["']/g)].map((x) => x[1] ?? x[2])
    .filter((u) => !u.startsWith("#") && !/^(\.\/)?README(\.zh-CN)?\.md$/.test(u));
  const fs = fences(text);
  return {
    "a centered top": c.length > 0 && /^\s*<(div|p|h[1-6]|center)\b/i.test(first),
    "badge images": [...new Set(images(c.map((b) => b.html).join("\n")).filter(isBadge).map((i) => i.src))].sort().join(" "),
    "mermaid diagrams (lines)": fs.filter((b) => /^mermaid\b/i.test(b.info)).map((b) => b.body.split("\n").filter((l) => l.trim()).length).join(","),
    "\"## \" headings": headings(text).filter((h) => h.level === 2).length,
    "\"### \" headings": headings(text).filter((h) => h.level === 3).length,
    "tables (body rows)": tables(text).map((t) => t.rows.length).join(","),
    "fenced blocks": fs.length,
    "in-page links": anchorLinks(text).length,
    "links to the web and to files": [...new Set(links)].sort().join(" "),
    "`onus <command>` names": [...namedCommands(text)].sort().join(" "),
    "lines of `onus verify` output": fs.flatMap((b) => b.body.split("\n")).filter((l) => VERIFY_LINE.test(l)).map((l) => l.trim()).sort().join(" / "),
  };
}
const a = parts(en), b = parts(zh);
if (!a["a centered top"] || !b["a centered top"]) problems.push(`not both files start with a centered top (${EN}: ${a["a centered top"] ? "yes" : "no"}, ${ZH}: ${b["a centered top"] ? "yes" : "no"})`);
if (!a["mermaid diagrams (lines)"] || !b["mermaid diagrams (lines)"]) problems.push(`not both files have a mermaid diagram`);
for (const k of Object.keys(a)) if (k !== "a centered top" && a[k] !== b[k]) problems.push(`the ${k} differ: ${EN} ${JSON.stringify(String(a[k]).slice(0, 200))}, ${ZH} ${JSON.stringify(String(b[k]).slice(0, 200))}`);

// Short sentences.
function sentences(text) {
  const out = [];
  for (const x of marked(text)) {
    if (x.fenced) continue;
    for (const cell of x.line.split("|")) {
      const plain = cell.replace(/`[^`]*`/g, "CODE").replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/<[^>]+>/g, " ");
      for (const s of plain.split(/(?<=[.:;!?])\s+|[。；！？：]/)) if (s.trim()) out.push({ s: s.trim(), i: x.i });
    }
  }
  return out;
}
const longEn = sentences(en).filter(({ s }) => s.split(/\s+/).filter((w) => /\w/.test(w)).length > 25);
if (longEn.length) problems.push(`${EN} has ${longEn.length} sentence${longEn.length > 1 ? "s" : ""} of more than 25 words: ${longEn.slice(0, 3).map(({ s, i }) => `line ${i + 1} "${s.slice(0, 70)}..."`).join("; ")}`);
const longZh = sentences(zh).filter(({ s }) => (s.match(/\p{Script=Han}/gu) || []).length > 50);
if (longZh.length) problems.push(`${ZH} has ${longZh.length} sentence${longZh.length > 1 ? "s" : ""} of more than 50 Han characters: ${longZh.slice(0, 3).map(({ s, i }) => `line ${i + 1} "${s.slice(0, 40)}..."`).join("; ")}`);

if (problems.length) fail(problems.join("; "));
ok(`${EN} has ${count} lines (${MAX} at most); ${ZH} is in Chinese (${han} lines) and has the same parts (a centered top, the badges, the mermaid diagram, ${a["\"## \" headings"]} "## " headings, the tables, the blocks, the links, the commands, the verify output); the sentences stay short (25 words, 50 Han characters at most)`);

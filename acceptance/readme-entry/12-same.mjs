// level: structure
// Criterion 12: README.zh-CN.md says the same as README.md, for the READMEs of the entry (README.md with the nine
// sections of criterion 2). The top and each "## " section of README.zh-CN.md are compared with the part of
// README.md at the same place:
// - the same links: the same web pages and the same files of the repository, in the same count (a link between
//   the two READMEs does not count; a "#anchor" link counts by the place of the section it goes to);
// - the same code blocks: the same count of fenced blocks, each with the same lines, so the `/onus "<request>"`
//   line and the quoted evidence are the same words in both (a "mermaid" block: the same
//   nodes and the same arrows; its labels are in Chinese), and each code span of README.md is in README.zh-CN.md;
// - the same numbers: in the whole file, the same set of numbers of two digits or more, or with a point (a number
//   of one digit may be a word in one language);
// - the same count of tables, with the same count of columns and rows, and the same count of list items;
// - it is in Chinese: the prose of each part (no block quote, no code) has one Han character or more for each
//   three words of README.md.
// The check cannot read that a Chinese sentence means the same as the English one.
import { EN, ZH, fail, fences, flat, graph, han, headings, layout, links, ok, plain, read, resolve, short, spans, tables, top, unfenced, words } from "./lib.mjs";

const L = layout("the READMEs of the entry are not there to compare");
const en = read(EN), zh = read(ZH);
const problems = [];
const parts = (text, all) => [{ heading: "the top", body: top(text) }, ...all];
const E = parts(en, L.enAll), Z = parts(zh, L.zhAll);
const place = (text, all) => { const hs = headings(text); return (anchor) => { const h = hs.find((x) => x.slug === anchor.toLowerCase() || x.slug === anchor); if (!h) return "#?"; const k = all.findIndex((s) => h.i >= s.start && h.i < s.end); return `#part${k + 1}${k >= 0 && all[k].start === h.i ? "" : `:${h.level}`}`; }; };
const pe = place(en, L.enAll), pz = place(zh, L.zhAll);
const targets = (file, body, at) => links(body).map((l) => resolve(file, l.target)).filter((r) => !(r.kind === "file" && (r.path === EN || r.path === ZH) && !r.anchor))
  .map((r) => (r.kind === "web" ? r.url : r.kind === "page" ? at(r.anchor) : `${r.path}${r.anchor ? `#${r.anchor}` : ""}`)).sort();
const items = (body) => unfenced(body).split("\n").filter((l) => /^\s*([-*+]|\d+[.)])\s/.test(l)).length;

for (let k = 0; k < E.length; k++) {
  const a = E[k], b = Z[k];
  const p = (m) => problems.push(`${k ? `section ${k} ("${a.heading}", "${b.heading}")` : "the top"}: ${m}`);
  const la = targets(EN, a.body, pe), lb = targets(ZH, b.body, pz);
  if (la.join("\n") !== lb.join("\n")) {
    const only = (x, y) => { const rest = [...y]; return x.filter((t) => { const i = rest.indexOf(t); if (i < 0) return true; rest.splice(i, 1); return false; }); };
    p(`the links differ (only in ${EN}: ${only(la, lb).slice(0, 3).join(", ") || "none"}; only in ${ZH}: ${only(lb, la).slice(0, 3).join(", ") || "none"})`);
  }
  const fa = fences(a.body), fb = fences(b.body);
  if (fa.length !== fb.length) p(`${fa.length} fenced blocks in ${EN}, ${fb.length} in ${ZH}`);
  else for (let j = 0; j < fa.length; j++) {
    if (/^mermaid\b/i.test(fa[j].info)) {
      const ga = graph(fa[j].body), gb = graph(fb[j].body);
      const sig = (g) => `${[...g.nodes.keys()].sort().join(" ")} / ${g.edges.map((e) => e.join(">")).sort().join(" ")}`;
      if (!/^mermaid\b/i.test(fb[j].info) || sig(ga) !== sig(gb)) p("the mermaid block does not have the same nodes and arrows");
    } else if (fa[j].info !== fb[j].info || fa[j].body.replace(/[ \t]+$/gm, "") !== fb[j].body.replace(/[ \t]+$/gm, "")) {
      const la2 = fa[j].body.split("\n"), lb2 = fb[j].body.split("\n");
      const d = la2.findIndex((l, i) => l.trimEnd() !== (lb2[i] ?? "").trimEnd());
      p(`fenced block ${j + 1} differs (${EN}: ${short(la2[d] ?? "", 60)}; ${ZH}: ${short(lb2[d] ?? lb2[la2.length] ?? "", 60)})`);
    }
  }
  const ta = tables(a.body).map((t) => `${t.header.length}x${t.rows.length}`).join(", "), tb = tables(b.body).map((t) => `${t.header.length}x${t.rows.length}`).join(", ");
  if (ta !== tb) p(`the tables differ (columns x rows: ${ta || "none"} in ${EN}, ${tb || "none"} in ${ZH})`);
  if (items(a.body) !== items(b.body)) p(`${items(a.body)} list items in ${EN}, ${items(b.body)} in ${ZH}`);
  const text = (body) => flat(plain(unfenced(body).replace(/^\s{0,3}>.*$/gm, " ")).replace(/(`+)[^`\n]*?\1/g, " ").replace(/^\s*#+\s.*$/gm, " "));
  const w = words(text(a.body)), h = han(text(b.body));
  if (h * 3 < w) p(`${ZH} has ${h} Han characters for ${w} words of ${EN}: it does not say the same in Chinese`);
}
const sa = new Set(spans(en)), sb = new Set(spans(zh));
const lost = [...sa].filter((c) => !sb.has(c));
if (lost.length) problems.push(`${lost.length} code span${lost.length > 1 ? "s" : ""} of ${EN} ${lost.length > 1 ? "are" : "is"} not in ${ZH}: ${lost.slice(0, 4).map((c) => `\`${c}\``).join(", ")}`);
const numbers = (text) => new Set((flat(plain(unfenced(text)).replace(/(`+)[^`\n]*?\1/g, " ")).match(/(?<![\w.])\d+(?:[.,]\d+)*(?![\w]|\.\d)/g) || []).filter((n) => n.length > 1));
const na = numbers(en), nb = numbers(zh);
const da = [...na].filter((n) => !nb.has(n)), db = [...nb].filter((n) => !na.has(n));
if (da.length || db.length) problems.push(`the numbers differ (only in ${EN}: ${da.join(", ") || "none"}; only in ${ZH}: ${db.join(", ") || "none"})`);
if (problems.length) fail(problems.join("; "));
ok(`README.zh-CN.md has, part by part (the top and ${L.enAll.length} sections), the same links, the same fenced blocks, the same tables and list items as README.md, each of its ${sa.size} code spans and the same numbers (${[...na].sort().join(", ")}), in Chinese`);

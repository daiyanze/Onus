// level: structure
// Criterion 6, in README.md and README.zh-CN.md: the section "How it works" (in README.zh-CN.md, the section at the
// same place) has one fenced block "mermaid", a flowchart ("flowchart" or "graph").
// README.md, read by the nodes and the arrows of the block:
// - A node for each step, each a node of its own, and each reaches the next along the arrows: the request
//   ("request"); define acceptance checks ("check"); freeze them ("freeze", "frozen"); implement ("implement");
//   verify ("verif..."); deliver with evidence ("evidence").
// - A failed verify goes back to implement: an arrow goes from the verify node to the implement node.
// - A blocked run has its own end: a node with "block..." that the request reaches, with no arrow out of it, and
//   that is not the node of the evidence.
// - No internal role name (author, writer, lead), no `onus` command (the word "onus" in small letters, "/onus")
//   and no file path (acceptance/, evidence/, scripts/, skills/, docs/, hooks/, or a name that ends in .md, .mjs,
//   .js, .json, .yml, .yaml, .sh, .py) in the block.
// README.zh-CN.md: the block has the same nodes (ids) and the same arrows as that of README.md, a Han character in
// each label, and the same three rules (with 出题人, 作者, 写手 as role names).
// When $ONUS_PICTURES is set, the check saves a drawing of each diagram (an SVG that the check draws from the nodes
// and the arrows it read; not what GitHub draws). The picture is never a result.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { EN, ZH, fail, fences, graph, han, layout, ok, reaches } from "./lib.mjs";

const NAME = "How it works";
const L = layout("there is no diagram for the user", NAME);
const STEPS = [["the request", /request/i], ["define acceptance checks", /check/i], ["freeze them", /freez|frozen/i], ["implement", /implement/i], ["verify", /verif/i], ["deliver with evidence", /evidence/i]];
const ROLE = /(?<![\p{L}\p{N}])(authors?|writers?|leads?)(?![\p{L}\p{N}])/iu, ROLE_ZH = /出题人|作者|写手/;
const COMMAND = /(?<![\w])\/?onus(?![\w])/;
const PATH = /(?<![\w])(acceptance|evidence|scripts|skills|docs|hooks|\.github|\.onus)\/|[\w>-]\.(md|mjs|js|json|ya?ml|sh|py)(?![\w])/i;

function block(file, s, p) {
  const blocks = fences(s.body).filter((b) => /^mermaid\b/i.test(b.info));
  if (blocks.length !== 1) { p(`${blocks.length} mermaid blocks; one`); return null; }
  if (!/^\s*(flowchart|graph)\b/.test(blocks[0].body)) { p("the mermaid block is not a flowchart"); return null; }
  const body = blocks[0].body;
  const role = body.match(ROLE) || (file === ZH && body.match(ROLE_ZH));
  if (role) p(`the diagram has the internal role name "${role[0]}"`);
  if (COMMAND.test(body)) p("the diagram has an `onus` command");
  const path = body.match(PATH);
  if (path) p(`the diagram has a file path (${JSON.stringify(body.slice(Math.max(0, path.index - 12), path.index + 14).trim())})`);
  return { body, ...graph(body) };
}

const problems = [];
const p = (file, key) => (m) => problems.push(`${file}, "${L[key][NAME].heading}": ${m}`);
const en = block(EN, L.en[NAME], p(EN, "en"));
const zh = block(ZH, L.zh[NAME], p(ZH, "zh"));
let path = null;
if (en) {
  const say = p(EN, "en");
  const cands = STEPS.map(([, re]) => [...en.nodes].filter(([, label]) => re.test(label)).map(([id]) => id));
  const go = (k, chosen) => {
    if (k === STEPS.length) return chosen;
    for (const id of cands[k]) {
      if (chosen.includes(id) || (k && !reaches(en.edges, chosen[k - 1], id))) continue;
      const r = go(k + 1, [...chosen, id]);
      if (r) return r;
    }
    return null;
  };
  const none = STEPS.filter((_, k) => !cands[k].length).map(([n]) => n);
  // Prefer a path whose verify node has an arrow back to its implement node.
  const all = [];
  const each = (k, chosen) => {
    if (k === STEPS.length) { all.push(chosen); return; }
    for (const id of cands[k]) if (!chosen.includes(id) && (!k || reaches(en.edges, chosen[k - 1], id))) each(k + 1, [...chosen, id]);
  };
  if (!none.length) each(0, []);
  path = all.find((c) => en.edges.some(([f, t]) => f === c[4] && t === c[3])) || go(0, []);
  if (none.length) say(`the diagram has no node for ${none.join(", ")}`);
  else if (!path) say(`the diagram does not go ${STEPS.map(([n]) => n).join(" → ")} along its arrows, each step a node of its own`);
  else {
    if (!en.edges.some(([f, t]) => f === path[4] && t === path[3])) say("no arrow goes from the verify node back to the implement node (a failed verify)");
    const ends = [...en.nodes].filter(([id, label]) => /block/i.test(label) && id !== path[5] && !en.edges.some(([f]) => f === id) && reaches(en.edges, path[0], id));
    if (!ends.length) say("a blocked run has no end of its own (a node with \"blocked\", with no arrow out of it, that the request reaches)");
  }
}
if (en && zh) {
  const say = p(ZH, "zh");
  const ids = (g) => [...g.nodes.keys()].sort().join(" "), arrows = (g) => g.edges.map((e) => e.join(">")).sort().join(" ");
  if (ids(en) !== ids(zh)) say(`the diagram has the nodes ${ids(zh)}, and that of ${EN} has ${ids(en)}`);
  else if (arrows(en) !== arrows(zh)) say(`the diagram does not have the same arrows as that of ${EN}`);
  const latin = [...zh.nodes].filter(([, label]) => !han(label)).map(([id]) => id);
  if (latin.length) say(`the node${latin.length > 1 ? "s" : ""} ${latin.join(", ")} of the diagram ${latin.length > 1 ? "are" : "is"} not in Chinese`);
}
for (const [file, g] of [[EN, en], [ZH, zh]]) if (g) picture(file, g);
if (problems.length) fail(problems.join("; "));
ok(`"How it works" of each README has one Mermaid flowchart: ${path.map((id) => en.nodes.get(id)).join(" → ")}; a failed verify goes back to implement; a blocked run has its own end; no role name, no onus command, no file path (${en.nodes.size} nodes, ${en.edges.length} arrows in each)`);

/** A drawing for a person: the nodes in a column, each arrow as a line of text. Never a result. */
function picture(file, g) {
  const dir = process.env.ONUS_PICTURES;
  if (!dir) return;
  try {
    const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const ids = [...g.nodes.keys()];
    const W = 760, H = 44, top = 50;
    const y = (k) => top + k * (H + 16);
    const boxes = ids.map((id, k) => `<rect x="20" y="${y(k)}" width="330" height="${H}" rx="6" fill="#eef" stroke="#447"/><text x="32" y="${y(k) + 27}">${esc(id)}: ${esc(g.nodes.get(id))}</text>`);
    const arrows = g.edges.map(([f, t], k) => `<text x="390" y="${top + 20 + k * 24}">${esc(g.nodes.get(f))} → ${esc(g.nodes.get(t))}</text>`);
    const height = Math.max(y(ids.length), top + 30 + g.edges.length * 24) + 20;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${height}" font-family="sans-serif" font-size="14"><rect width="100%" height="100%" fill="#fff"/><text x="20" y="28" font-weight="bold">${esc(file)}: the nodes (left) and the arrows (right) that the check read. Not GitHub's drawing.</text>${boxes.join("")}${arrows.join("")}</svg>\n`;
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, `${file}-how-it-works.svg`), svg);
  } catch { /* a picture is never a result */ }
}

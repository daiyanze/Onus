// level: structure
// Criterion 4, in README.md and README.zh-CN.md. A fenced block with the info "mermaid" that starts with a diagram
// type (flowchart, graph, sequenceDiagram, stateDiagram, journey, timeline) and shows the steps of one request in
// this order: author, `onus lock`, plan commit, writer, `onus verify`, evidence, PR. Each step is a node of its own
// (a Chinese label counts: 作者 / 出题, 计划提交, 写, 证据, 拉取请求 / 合并请求).
// For a flowchart or a graph: the edges are read, and each step's node reaches the next step's node along them.
// For another type: each step is named after the one before it. The check cannot see that GitHub draws the block.
import { FILES, fail, fences, ok, read } from "./lib.mjs";

const STEPS = [
  ["author", /\bauthor|作者|出题/i],
  ["onus lock", /onus lock/i],
  ["plan commit", /plan commit|计划提交|plan 提交/i],
  ["writer", /\bwriter|写手|写者|执行者/i],
  ["onus verify", /onus verify/i],
  ["evidence", /evidence|证据/i],
  ["PR", /\bPR\b|pull request|拉取请求|合并请求/i],
];
const TYPE = /^\s*(flowchart|graph|sequenceDiagram|stateDiagram(-v2)?|journey|timeline)\b/;

/** The nodes ({ id: label }) and the edges ([from, to]) of a flowchart. */
function graph(body) {
  const nodes = new Map(), edges = [];
  const ARROW = /\s*(?:<?-{2,}>|<?={2,}>|<?-\.+->|--\s+[^->|]+?\s+-->|==\s+[^=>|]+?\s+==>|-\.\s+[^.|]+?\s+\.->|<?--[ox]|--{2,}|={3,})\s*(?:\|[^|]*\|)?\s*/;
  const node = (part) => {
    const m = part.trim().match(/^([\p{L}\p{N}_-]+)\s*(?:\(\[(.*)\]\)|\[\[(.*)\]\]|\[\((.*)\)\]|\(\((.*)\)\)|\[\/(.*)[\/\\]\]|\[\\(.*)[\/\\]\]|\[(.*)\]|\((.*)\)|\{\{(.*)\}\}|\{(.*)\}|>(.*)\])?\s*(?::::[\w-]+)?$/u);
    if (!m) return null;
    const label = m.slice(2).find((x) => x !== undefined);
    const clean = label === undefined ? undefined : label.replace(/^["']|["']$/g, "").replace(/<br\s*\/?>/gi, " ").replace(/`/g, "");
    if (clean !== undefined || !nodes.has(m[1])) nodes.set(m[1], clean ?? nodes.get(m[1]) ?? m[1]);
    return m[1];
  };
  for (const raw of body.split("\n").slice(1)) {
    const line = raw.replace(/%%.*$/, "").trim().replace(/;$/, "");
    if (!line || /^(subgraph|end|classDef|class|style|linkStyle|click|direction)\b/.test(line)) continue;
    const parts = line.split(new RegExp(ARROW.source, "u"));
    const ids = parts.map((part) => part.split(/\s+&\s+/).map(node).filter(Boolean));
    for (let k = 0; k + 1 < ids.length; k++) for (const a of ids[k]) for (const b of ids[k + 1]) edges.push([a, b]);
  }
  return { nodes, edges };
}

function reaches(edges, a, b) {
  const seen = new Set([a]), todo = [a];
  while (todo.length) {
    const x = todo.pop();
    for (const [f, t] of edges) if (f === x && !seen.has(t)) { if (t === b) return true; seen.add(t); todo.push(t); }
  }
  return false;
}

/** A choice of one distinct node for each step, each reaching the next; or null. */
function path(nodes, edges) {
  const cands = STEPS.map(([, re]) => [...nodes].filter(([, label]) => re.test(label)).map(([id]) => id));
  const go = (k, chosen) => {
    if (k === STEPS.length) return chosen;
    for (const id of cands[k]) {
      if (chosen.includes(id)) continue;
      if (k && !reaches(edges, chosen[k - 1], id)) continue;
      const r = go(k + 1, [...chosen, id]);
      if (r) return r;
    }
    return null;
  };
  return { found: go(0, []), cands };
}

const problems = [];
const seen = [];
for (const file of FILES) {
  const p = (m) => problems.push(`${file}: ${m}`);
  const blocks = fences(read(file)).filter((b) => /^mermaid\b/i.test(b.info));
  if (!blocks.length) { p("no mermaid block"); continue; }
  const results = blocks.map((b) => {
    if (!TYPE.test(b.body)) return "the mermaid block does not start with a diagram type";
    if (/^\s*(flowchart|graph)\b/.test(b.body)) {
      const { nodes, edges } = graph(b.body);
      const { found, cands } = path(nodes, edges);
      if (found) return null;
      const none = STEPS.filter((_, k) => !cands[k].length).map(([n]) => n);
      return none.length ? `the diagram has no node for ${none.join(", ")}` : `the diagram does not go ${STEPS.map(([n]) => n).join(" → ")} along its arrows`;
    }
    let at = -1;
    for (const [name, re] of STEPS) {
      const rest = b.body.slice(at + 1);
      const m = rest.match(re);
      if (!m) return `the diagram does not name ${name} after the step before it`;
      at += 1 + m.index + m[0].length - 1;
    }
    return null;
  });
  if (results.every(Boolean)) p(results.find(Boolean));
  else seen.push(file);
}
if (problems.length) fail(problems.join("; "));
ok(`each README has a mermaid diagram that goes ${STEPS.map(([n]) => n).join(" → ")}: ${seen.join(", ")}`);

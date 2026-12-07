// Shared by the checks of readme-entry: read README.md, README.zh-CN.md and docs/reference.md as a reader sees
// their parts (the top, the sections, the links, the tables, the fenced blocks, the diagram), and report.
// No dependency, no network. A thing that is there before this sprint and is missing ends as a "fixture error"
// (exit 2); what the work must add ends as "not met" (exit 1).
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, normalize } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
export const EN = "README.md";
export const ZH = "README.zh-CN.md";
export const FILES = [EN, ZH];
export const REF = "docs/reference.md";
/** The head of `main` when this sprint was cut: "the README of the base branch". */
export const BASE = "308dcd3789f44ba4a72838a233549e47362de258";
/** The sections of the entry, in order (criterion 2). */
export const NAMES = ["See it in action", "Why Onus?", "Quick start", "How it works", "What to use it for", "Evidence", "Supported agents", "Limitations", "Documentation"];

export const fixture = (message) => { console.error(`fixture error: ${message}`); process.exit(2); };
export const fail = (message) => { console.error(`not met: ${one(message)}`); process.exit(1); };
export const ok = (message) => console.log(`ok: ${one(message)}`);
const one = (s) => String(s).replace(/\s*\n\s*/g, " ");
export const short = (s, n = 90) => { const t = one(s).trim(); return JSON.stringify(t.length > n ? `${t.slice(0, n)}…` : t); };

export const exists = (rel) => existsSync(join(ROOT, rel));
/** The text of a file that is there before this sprint. */
export function read(rel) {
  if (!exists(rel)) fixture(`${rel} is missing`);
  return readFileSync(join(ROOT, rel), "utf8").replace(/\r/g, "");
}
/** The text of a file at the base commit. */
export function readBase(rel) {
  try { return execFileSync("git", ["show", `${BASE}:${rel}`], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1 << 26 }).replace(/\r/g, ""); }
  catch { return fixture(`cannot read ${rel} at the base ${BASE.slice(0, 7)} (no git history?)`); }
}

/** Each line, with `fenced` true for a line in (or on the fence of) a fenced block. */
export function marked(text) {
  let fence = null;
  return text.split("\n").map((line, i) => {
    const f = line.match(/^\s{0,3}(`{3,}|~{3,})(.*)$/);
    if (fence) {
      if (f && f[1][0] === fence[0] && f[1].length >= fence.length && !f[2].trim()) fence = null;
      return { line, i, fenced: true };
    }
    if (f) { fence = f[1]; return { line, i, fenced: true }; }
    return { line, i, fenced: false };
  });
}
/** The text outside fenced blocks. */
export const unfenced = (text) => marked(text).filter((m) => !m.fenced).map((m) => m.line).join("\n");

/** The fenced blocks: { info, body, start, end }. */
export function fences(text) {
  const out = [];
  let cur = null;
  for (const [i, line] of text.split("\n").entries()) {
    const f = line.match(/^\s{0,3}(`{3,}|~{3,})(.*)$/);
    if (!cur) { if (f) cur = { fence: f[1], info: f[2].trim(), body: [], start: i }; continue; }
    if (f && f[1][0] === cur.fence[0] && f[1].length >= cur.fence.length && !f[2].trim()) {
      out.push({ info: cur.info, body: cur.body.join("\n"), start: cur.start, end: i });
      cur = null;
      continue;
    }
    cur.body.push(line);
  }
  return out;
}

/** GitHub's anchor for a heading text. */
export function slug(text) {
  return text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, "")
    .replace(/ /g, "-");
}

/** The headings outside fenced blocks: { level, text, i, slug }, with GitHub's anchors (ATX and <h1>..<h6>). */
export function headings(text) {
  const seen = new Map();
  const out = [];
  for (const m of marked(text)) {
    if (m.fenced) continue;
    const h = m.line.match(/^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/);
    const x = h ? null : m.line.match(/<h([1-6])\b[^>]*>(.*?)<\/h\1>/i);
    if (!h && !x) continue;
    const level = h ? h[1].length : Number(x[1]);
    const t = h ? h[2] : x[2];
    const base = slug(t);
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    out.push({ level, text: t, i: m.i, slug: n ? `${base}-${n}` : base, html: !h });
  }
  return out;
}

/** The sections of "## " headings: { heading, slug, start, end, body, k }. */
export function sections(text) {
  const lines = text.split("\n");
  const hs = headings(text).filter((h) => h.level === 2 && !h.html);
  return hs.map((h, k) => {
    const end = k + 1 < hs.length ? hs[k + 1].i : lines.length;
    return { heading: h.text, slug: h.slug, start: h.i, end, body: lines.slice(h.i + 1, end).join("\n"), k };
  });
}

/** The lines before the first "## " heading (the top of the page). */
export function top(text) {
  const first = sections(text)[0];
  return text.split("\n").slice(0, first ? first.start : undefined).join("\n");
}

/** A heading as a name: no emoji or mark before it, no markup, one case, "?" and "？" the same. */
export const name = (t) => t.replace(/[`*_]/g, "").replace(/^[^\p{L}\p{N}]+/u, "").replace(/？/g, "?").replace(/\s+/g, " ").trim().toLowerCase();

/**
 * The entry layout: for each name of NAMES, the section of README.md with that heading and the section of
 * README.zh-CN.md at the same place. A check of one section starts here: when the layout is not there, the work is
 * not there, and the check ends as "not met".
 */
export function layout(what, want) {
  const en = sections(read(EN)), zh = sections(read(ZH));
  const out = { en: {}, zh: {}, enAll: en, zhAll: zh };
  const missing = NAMES.filter((n) => !en.some((s) => name(s.heading) === name(n)));
  if (missing.length) fail(`${EN} has no section "${missing.includes(want) ? want : missing[0]}"${what ? `, so ${what}` : ""} (its "## " headings: ${en.map((s) => s.heading).join(" | ") || "none"})`);
  if (zh.length !== en.length) fail(`${ZH} has ${zh.length} "## " sections and ${EN} has ${en.length}${what ? `, so ${what} in Chinese cannot be found by its place` : ""}`);
  for (const n of NAMES) {
    const s = en.find((x) => name(x.heading) === name(n));
    out.en[n] = s;
    out.zh[n] = zh[s.k];
  }
  return out;
}

/** The pipe tables outside fenced blocks: { start, end, header: [cells], rows: [[cells]] }. */
export function tables(text) {
  const ls = marked(text);
  const out = [];
  for (let k = 0; k + 1 < ls.length; k++) {
    if (ls[k].fenced || !/^\s*\|/.test(ls[k].line)) continue;
    if (k > 0 && !ls[k - 1].fenced && /^\s*\|/.test(ls[k - 1].line)) continue;
    if (!/^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/.test(ls[k + 1].line)) continue;
    const rows = [];
    let j = k + 2;
    while (j < ls.length && !ls[j].fenced && /^\s*\|/.test(ls[j].line)) rows.push(cells(ls[j++].line));
    out.push({ start: k, end: j, header: cells(ls[k].line), rows });
  }
  return out;
}

/** The cells of a table row; a "|" in a code span or after "\" does not split. */
export function cells(line) {
  const out = [];
  let cur = "", code = false;
  const s = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  for (let k = 0; k < s.length; k++) {
    const c = s[k];
    if (c === "`") code = !code;
    if (c === "\\" && s[k + 1] === "|") { cur += "|"; k++; continue; }
    if (c === "|" && !code) { out.push(cur.trim()); cur = ""; continue; }
    cur += c;
  }
  out.push(cur.trim());
  return out;
}

/** What a reader sees of a markdown text: no tag, no image, a link as its text, no emphasis mark. Code spans stay. */
export const plain = (t) => t
  .replace(/!\[([^\]]*)\]\([^)]*\)/g, " ")
  .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
  .replace(/<img\b[^>]*>/gi, " ")
  .replace(/<[^>]+>/g, " ")
  .replace(/\*\*|__/g, "")
  .replace(/&nbsp;/g, " ");
/** The visible prose of a text: outside fenced blocks, as `plain`. */
export const prose = (text) => plain(unfenced(text));
/** One line of spaces. */
export const flat = (t) => t.replace(/\s+/g, " ").trim();

/** The code spans of a text outside fenced blocks. */
export const spans = (text) => [...unfenced(text).matchAll(/(`+)([^`\n]|[^`\n][^\n]*?[^`\n])\1(?!`)/g)].map((m) => m[2].trim());

/** The units of prose: a paragraph, or each table row and each list item on its own. Outside fenced blocks. */
export function units(text) {
  const out = [];
  for (const block of prose(text).split(/\n\s*\n/)) {
    const lines = block.split("\n").filter((l) => l.trim());
    if (!lines.length) continue;
    if (!lines.some((l) => /^\s*(\||[-*+]\s|\d+[.)]\s)/.test(l))) { out.push(flat(block)); continue; }
    let cur = null;
    for (const l of lines) {
      if (/^\s*(\||[-*+]\s|\d+[.)]\s)/.test(l)) { if (cur !== null) out.push(flat(cur)); cur = l; } else cur = cur === null ? l : `${cur} ${l}`;
    }
    if (cur !== null) out.push(flat(cur));
  }
  return out;
}

/** The links of a text outside fenced blocks: [{ target, i }] (markdown links and images, href and src). */
export function links(text) {
  const out = [];
  for (const m of marked(text)) {
    if (m.fenced) continue;
    const line = m.line.replace(/(`+)[^`\n]*?\1/g, (s) => " ".repeat(s.length));
    for (const a of line.matchAll(/\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)) out.push({ target: a[1], i: m.i });
    for (const a of line.matchAll(/\b(?:href|src)\s*=\s*["']([^"']+)["']/gi)) out.push({ target: a[1], i: m.i });
  }
  return out;
}

const dec = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
/**
 * Where a link of a file goes: { kind: "web" | "page" | "file", path, anchor }. `path` is from the root of the
 * repository. A blob or tree page of daiyanze/Onus is a file of this repository.
 */
export function resolve(file, target) {
  if (/^(mailto|tel):/i.test(target)) return { kind: "web", url: target };
  const gh = target.match(/^https?:\/\/github\.com\/daiyanze\/onus\/(?:blob|tree)\/[\w.-]+\/([^?#]+)(?:#(.*))?$/i);
  if (gh) return { kind: "file", path: dec(gh[1]).replace(/\/$/, ""), anchor: gh[2] ? dec(gh[2]) : null };
  if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith("//")) return { kind: "web", url: target };
  if (target.startsWith("#")) return { kind: "page", path: file, anchor: dec(target.slice(1)) };
  const [p, a] = target.split("#");
  const path = normalize(join(dirname(file), dec(p.replace(/\?.*$/, "")))).replace(/\\/g, "/").replace(/\/$/, "");
  return { kind: "file", path: path === "." ? "" : path, anchor: a ? dec(a) : null };
}
/** A problem with a link of a file, or null. */
export function broken(file, target) {
  const r = resolve(file, target);
  if (r.kind === "web") return null;
  if (r.path.startsWith("..")) return `${target} goes out of the repository`;
  if (r.path && !exists(r.path)) return `${target} goes to ${r.path}, which is not here`;
  if (r.anchor === null || r.anchor === "") return null;
  const p = r.path || ".";
  if (!/\.md$/i.test(p) || !statSync(join(ROOT, p)).isFile()) return null;
  const slugs = new Set(headings(read(p)).map((h) => h.slug));
  const ids = new Set([...read(p).matchAll(/\b(?:id|name)\s*=\s*["']([^"']+)["']/g)].map((m) => m[1]));
  return slugs.has(r.anchor.toLowerCase()) || slugs.has(r.anchor) || ids.has(r.anchor) ? null : `${target} goes to #${r.anchor}, which is no heading of ${p}`;
}

/** The nodes ({ id: label }) and the edges ([from, to]) of a Mermaid flowchart. */
export function graph(body) {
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
export function reaches(edges, a, b) {
  const seen = new Set([a]), todo = [a];
  while (todo.length) {
    const x = todo.pop();
    for (const [f, t] of edges) if (f === x && !seen.has(t)) { if (t === b) return true; seen.add(t); todo.push(t); }
  }
  return false;
}

/** The count of Han characters, and of words that are not Han. */
export const han = (t) => (t.match(/\p{Script=Han}/gu) || []).length;
export const words = (t) => (t.replace(/\p{Script=Han}/gu, " ").match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || []).length;

/** The commands that scripts/onus.mjs takes: lock, verify, run and the list MORE. */
export function commands() {
  const m = read("scripts/onus.mjs").match(/const MORE = \[([^\]]*)\]/);
  if (!m) fixture("scripts/onus.mjs has no list MORE of commands");
  return ["lock", "verify", "run", ...[...m[1].matchAll(/"([\w-]+)"/g)].map((x) => x[1])];
}

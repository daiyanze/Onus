// Shared by the checks of readme-look: read the two README files as a reader
// sees their parts (the top, the badges, the headings and their anchors, the
// tables, the fenced blocks), and report. No dependency, no network.
// A thing that exists before this sprint and is not there ends as a
// "fixture error" (exit 2); what the work must add ends as "not met" (exit 1).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const ROOT = process.env.ONUS_ROOT || process.cwd();
export const EN = "README.md";
export const ZH = "README.zh-CN.md";
export const FILES = [EN, ZH];
/** The head of `main` when this sprint was cut. */
export const BASE = "74bc6586ccb1ce77fe169725328fe1e4e2081914";

export const fixture = (message) => { console.error(`fixture error: ${message}`); process.exit(2); };
export const fail = (message) => { console.error(`not met: ${message}`); process.exit(1); };
export const ok = (message) => console.log(`ok: ${message}`);

/** The text of a file that is there before this sprint. */
export function read(rel) {
  const path = join(ROOT, rel);
  if (!existsSync(path)) fixture(`${rel} is missing`);
  return readFileSync(path, "utf8").replace(/\r/g, "");
}
export const exists = (rel) => existsSync(join(ROOT, rel));

/** The version in package.json. */
export function version() {
  const v = JSON.parse(read("package.json")).version;
  if (!/^\d+\.\d+\.\d+/.test(v || "")) fixture("package.json has no version");
  return v;
}

/** The commands that scripts/onus.mjs takes: lock, verify, run and the list MORE. */
export function commands() {
  const src = read("scripts/onus.mjs");
  const m = src.match(/const MORE = \[([^\]]*)\]/);
  if (!m) fixture("scripts/onus.mjs has no list MORE of commands");
  const more = [...m[1].matchAll(/"([\w-]+)"/g)].map((x) => x[1]);
  return new Set(["lock", "verify", "run", ...more]);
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
    if (f) { fence = f[1]; return { line, i, fenced: true, info: f[2].trim() }; }
    return { line, i, fenced: false };
  });
}

/** The fenced blocks: { info, body, start } (start: the index of the opening line). */
export function fences(text) {
  const out = [];
  let cur = null;
  for (const [i, line] of text.split("\n").entries()) {
    const f = line.match(/^\s{0,3}(`{3,}|~{3,})(.*)$/);
    if (!cur) {
      if (f) cur = { fence: f[1], info: f[2].trim(), body: [], start: i };
      continue;
    }
    if (f && f[1][0] === cur.fence[0] && f[1].length >= cur.fence.length && !f[2].trim()) {
      out.push({ info: cur.info, body: cur.body.join("\n"), start: cur.start, end: i });
      cur = null;
      continue;
    }
    cur.body.push(line);
  }
  return out;
}

/** The headings outside fenced blocks: { level, text, i, slug }, with GitHub's anchors. */
export function headings(text) {
  const seen = new Map();
  const out = [];
  for (const m of marked(text)) {
    if (m.fenced) continue;
    const h = m.line.match(/^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/);
    if (!h) continue;
    const base = slug(h[2]);
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    out.push({ level: h[1].length, text: h[2], i: m.i, slug: n ? `${base}-${n}` : base });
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

/** The sections of "## " headings: { heading, start, end, body } (end: index after the last line). */
export function sections(text) {
  const lines = text.split("\n");
  const hs = headings(text).filter((h) => h.level === 2);
  return hs.map((h, k) => {
    const end = k + 1 < hs.length ? hs[k + 1].i : lines.length;
    return { heading: h.text, slug: h.slug, start: h.i, end, body: lines.slice(h.i + 1, end).join("\n") };
  });
}

/** The lines before the first heading of level 2 or more (the top of the page). */
export function top(text) {
  const first = headings(text).find((h) => h.level >= 2);
  return text.split("\n").slice(0, first ? first.i : undefined).join("\n");
}

/** The centered HTML elements of a text: { tag, html, start, end } (offsets in the text). */
export function centered(text) {
  const out = [];
  const open = /<(div|p|h[1-6]|center)\b([^>]*)>/gi;
  let m;
  while ((m = open.exec(text))) {
    const tag = m[1].toLowerCase();
    if (tag !== "center" && !/\balign\s*=\s*["']?center/i.test(m[2])) continue;
    if (out.some((o) => m.index >= o.start && m.index < o.end)) continue;
    // Find the matching close tag, with nesting of the same tag.
    const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, "gi");
    re.lastIndex = m.index + m[0].length;
    let depth = 1, r, end = text.length;
    while ((r = re.exec(text))) {
      depth += r[1] ? -1 : 1;
      if (!depth) { end = r.index + r[0].length; break; }
    }
    out.push({ tag, html: text.slice(m.index, end), start: m.index, end });
  }
  return out;
}

/** The images of a text, with the link around each: { alt, src, href }. Markdown and HTML. */
export function images(text) {
  const out = [];
  // [![alt](src)](href)
  for (const m of text.matchAll(/\[!\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)) out.push({ alt: m[1], src: m[2], href: m[3], at: m.index, len: m[0].length });
  // ![alt](src) not inside a link
  for (const m of text.matchAll(/!\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)) {
    if (out.some((o) => m.index > o.at && m.index < o.at + o.len)) continue;
    out.push({ alt: m[1], src: m[2], href: null, at: m.index, len: m[0].length });
  }
  // <a href="..."> ... <img src="..." alt="..."> ... </a>, and a bare <img>
  const anchors = [...text.matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)];
  for (const m of text.matchAll(/<img\b([^>]*)>/gi)) {
    const attr = (name) => (m[1].match(new RegExp(`\\b${name}\\s*=\\s*["']([^"']*)["']`, "i")) || [])[1] ?? "";
    const a = anchors.find((x) => m.index > x.index && m.index < x.index + x[0].length);
    out.push({ alt: attr("alt"), src: attr("src"), href: a ? a[1] : null, at: m.index, len: m[0].length });
  }
  return out.sort((x, y) => x.at - y.at);
}

/** An image is a badge when its source is a badge service or a workflow's badge.svg. */
export const isBadge = (img) => /shields\.io|badgen\.net|\/badge\.svg|forthebadge|badge\.fury/i.test(img.src);

/** The words a badge shows or names: its alt text and its decoded source. */
export function badgeText(img) {
  let src = img.src;
  try { src = decodeURIComponent(src); } catch { /* keep it */ }
  return `${img.alt} ${src.replace(/--/g, "\u0000").replace(/[_-]/g, " ").replace(/\u0000/g, "-")}`;
}

/** The pipe tables outside fenced blocks: { start, header: [cells], rows: [[cells]] }. */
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

/** The commands that a text names in code spans as `onus <command>` or `onus.mjs <command>`. */
export function namedCommands(text) {
  const out = new Set();
  for (const m of text.matchAll(/`([^`\n]+)`/g)) {
    const c = m[1].match(/^(?:node\s+scripts\/)?onus(?:\.mjs)?\s+([a-z][\w-]*)/);
    if (c) out.add(c[1]);
  }
  return out;
}

/** The in-page links of a text, outside fenced blocks: [{ anchor, i }]. */
export function anchorLinks(text) {
  const out = [];
  for (const m of marked(text)) {
    if (m.fenced) continue;
    for (const a of m.line.matchAll(/\]\(\s*#([^)\s]+)\s*\)/g)) out.push({ anchor: decodeURIComponent(a[1]), i: m.i });
    for (const a of m.line.matchAll(/<a\b[^>]*\bhref\s*=\s*["']#([^"']+)["']/gi)) out.push({ anchor: decodeURIComponent(a[1]), i: m.i });
  }
  return out;
}

/** The result line that `onus verify` prints (scripts/onus.mjs). */
export const VERIFY_LINE = /^\s*(?:\$\s*)?verify: (pass|fail|tamper|blocked)(?: \(([^)]*)\))?, (\d+) of (\d+) checks pass.*\. Evidence: (evidence\/[\w.-]+\.md)\s*$/;

/** The section whose heading matches a pattern. */
export const section = (text, pattern) => sections(text).find((s) => pattern.test(s.heading));

export const QUICK = /quick\s?-?start|快速开始|快速上手/i;

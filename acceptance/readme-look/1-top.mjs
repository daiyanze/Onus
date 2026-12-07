// level: structure
// Criterion 1, in README.md and README.zh-CN.md. What a reader sees at the top (the lines before the first heading
// of level 2 or more):
// - The page starts with a centered HTML element (align="center", or <center>), and the centered part has the
//   name "Onus" in a level-1 heading (an <h1> tag or a "# " line; an image's alt text counts), a tagline (text
//   that is not the name and not a badge), and the badges.
// - A CI badge of .github/workflows/check.yml (the GitHub badge.svg or the shields.io workflow status of
//   daiyanze/Onus) whose link goes to that workflow (its GitHub page, or the file).
// - A version badge: its source has the version of package.json, or reads it (shields.io github/package-json).
//   No badge shows another version.
// - Badges that name each runtime: Claude Code, Codex, Pi (the runtimes of package.json's description).
// - No badge for a thing that is not there: a license, npm, stars, forks, downloads, coverage.
// - Each badge's link is real: a file of this repository, an anchor of the page, or a page of daiyanze/Onus whose
//   path (blob/tree) is a file here; another host is a runtime's own page.
// When $ONUS_PICTURES is set and the tools are there (markdown-it, wkhtmltoimage), it saves a picture of each top,
// with each remote badge drawn from its alt text (no network). The picture is never a result.
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { FILES, badgeText, centered, exists, fail, fixture, headings, images, isBadge, ok, read, top, version } from "./lib.mjs";

if (!exists(".github/workflows/check.yml")) fixture(".github/workflows/check.yml is missing");
const V = version();
const desc = JSON.parse(read("package.json")).description || "";
const RUNTIMES = [["Claude Code", /claude\s*code/i], ["Codex", /\bcodex\b/i], ["Pi", /(?<![\w-])pi(?![\w])/i]];
for (const [name] of RUNTIMES) if (!desc.includes(name)) fixture(`package.json's description does not name the runtime ${name}`);
const REPO = /^https?:\/\/github\.com\/daiyanze\/onus(?=[/?#]|$)/i;
const FORBIDDEN = /licen[cs]e|\bnpm\b|npmjs|\/v\/npm|stars|stargazers|forks|downloads|\/dm\/|\/dt\/|coverage|codecov|coveralls|followers|watchers|contributors/i;

const problems = [];
const seen = [];
for (const file of FILES) {
  const text = read(file);
  const head = top(text);
  const p = (m) => problems.push(`${file}: ${m}`);
  const first = head.split("\n").find((l) => l.trim());
  const blocks = centered(head);
  if (!first || !blocks.length || !/^\s*<(div|p|h[1-6]|center)\b/i.test(first) || !blocks.some((b) => head.indexOf(first) >= b.start && head.indexOf(first) < b.end)) {
    p(`the page does not start with a centered element (first line: ${JSON.stringify((first || "").slice(0, 60))})`);
    continue;
  }
  const html = blocks.map((b) => b.html).join("\n");
  const imgs = images(html);
  const badges = imgs.filter(isBadge);
  // The name.
  const h1 = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => m[1]).concat(html.split("\n").filter((l) => /^\s*#\s+/.test(l)));
  if (!h1.some((h) => /\bOnus\b/.test(h.replace(/<img\b[^>]*\balt\s*=\s*["']([^"']*)["'][^>]*>/gi, "$1").replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")))) p("the centered top has no level-1 heading with the name Onus");
  // The tagline: the centered text without the name, the images, the tags and the links of only an image.
  const plain = html
    .replace(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi, " ").replace(/^\s*#\s+.*$/gm, " ")
    .replace(/\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)/g, " ").replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/<[^>]+>/g, " ").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*_`·|&;]|nbsp/g, " ");
  const words = plain.match(/[\p{L}\p{N}]+/gu) || [];
  const han = (plain.match(/\p{Script=Han}/gu) || []).length;
  if (words.filter((w) => !/^\p{Script=Han}+$/u.test(w)).length + han < 4) p("the centered top has no tagline (text that is not the name and not a badge)");
  if (!badges.length) { p("the centered top has no badge"); continue; }
  // CI.
  const ci = badges.filter((b) => /github\.com\/daiyanze\/onus\/actions\/workflows\/check\.yml\/badge\.svg/i.test(b.src) || /shields\.io\/github\/actions\/workflow\/status\/daiyanze\/onus\/check\.yml/i.test(b.src));
  if (!ci.length) p("no CI badge of .github/workflows/check.yml for daiyanze/Onus");
  else if (!ci.some((b) => b.href && (/^https?:\/\/github\.com\/daiyanze\/onus\/actions\/workflows\/check\.yml(?:[?#].*)?$/i.test(b.href) || /^(\.\/)?\.github\/workflows\/check\.yml$/.test(b.href) || /^https?:\/\/github\.com\/daiyanze\/onus\/(blob|tree)\/[\w.-]+\/\.github\/workflows\/check\.yml$/i.test(b.href)))) p("the CI badge does not link to the workflow check.yml");
  // Version.
  const versions = badges.filter((b) => /version|release|\bv\d/i.test(badgeText(b)) || /package-json/i.test(b.src));
  if (!versions.some((b) => badgeText(b).includes(V) || /shields\.io\/github\/package-json\/v\/daiyanze\/onus/i.test(b.src))) p(`no badge shows the version of package.json (${V})`);
  for (const b of badges) for (const x of badgeText(b).match(/\b\d+\.\d+\.\d+\b/g) || []) if (x !== V) p(`a badge shows the version ${x}; package.json has ${V}`);
  // Runtimes.
  const all = badges.map(badgeText).join(" \n ");
  const missing = RUNTIMES.filter(([, re]) => !re.test(all)).map(([n]) => n);
  if (missing.length) p(`no badge names the runtime${missing.length > 1 ? "s" : ""} ${missing.join(", ")}`);
  // Nothing that is not there.
  for (const b of badges) if (FORBIDDEN.test(`${b.alt} ${b.src}`)) p(`a badge for a thing that is not there: ${JSON.stringify(b.alt || b.src)}`);
  // Each link is real.
  const slugs = new Set(headings(text).map((h) => h.slug));
  for (const b of badges) {
    if (!b.href) continue;
    if (b.href.startsWith("#")) { if (!slugs.has(decodeURIComponent(b.href.slice(1)))) p(`a badge links to #${b.href.slice(1)}, which no heading has`); continue; }
    if (!/^https?:/i.test(b.href)) { if (!exists(b.href.replace(/^\.\//, "").replace(/[?#].*$/, ""))) p(`a badge links to ${b.href}, which is not a file here`); continue; }
    const path = b.href.match(/^https?:\/\/github\.com\/daiyanze\/onus\/(?:blob|tree)\/[\w.-]+\/([^?#]+)/i);
    if (path && !exists(decodeURIComponent(path[1]))) p(`a badge links to ${b.href}, and ${path[1]} is not a file here`);
  }
  for (const b of badges) if (!/^https?:/i.test(b.src) && !exists(b.src.replace(/^\.\//, ""))) p(`a badge image ${b.src} is not a file here`);
  seen.push(`${file} (${badges.length} badges)`);
  picture(file, head);
}

if (problems.length) fail(problems.join("; "));
ok(`each README starts centered with the name, a tagline and real badges only (CI of check.yml, version ${V}, Claude Code, Codex, Pi): ${seen.join(", ")}`);

/** A picture of the top, for a person; it is never a result. */
function picture(file, head) {
  const dir = process.env.ONUS_PICTURES;
  if (!dir) return;
  if (spawnSync("sh", ["-c", "command -v wkhtmltoimage"], { encoding: "utf8" }).status !== 0) return;
  import("markdown-it").then(({ default: MarkdownIt }) => {
    const body = new MarkdownIt({ html: true }).render(head)
      .replace(/<img\b[^>]*\bsrc\s*=\s*["']https?:[^"']*["'][^>]*>/gi, (tag) => `<span class="badge">${((tag.match(/\balt\s*=\s*["']([^"']*)["']/i) || [])[1] || "badge")}</span>`);
    const tmp = mkdtempSync(join(tmpdir(), "onus-readme-look-"));
    const page = join(tmp, "top.html");
    writeFileSync(page, `<!doctype html><meta charset="utf-8"><style>body{font:16px -apple-system,sans-serif;max-width:860px;margin:24px auto;color:#1f2328}.badge{display:inline-block;background:#555;color:#fff;border-radius:3px;padding:2px 6px;margin:2px;font-size:11px}</style>${body}`);
    spawnSync("wkhtmltoimage", ["--quiet", "--disable-javascript", "--width", "900", page, join(dir, `${file}-top.png`)], { timeout: 6000 });
    rmSync(tmp, { recursive: true, force: true });
  }).catch(() => {});
}

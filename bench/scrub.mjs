#!/usr/bin/env node
// Checks raw trial logs for known token patterns before they leave the
// machine, and writes scrubbed copies. See bench/README.md, "Evidence".
//
//   node bench/scrub.mjs <file|dir>...              refuse (exit 1) if any holds a token
//   node bench/scrub.mjs --out <dir> <file|dir>...  write scrubbed copies, then refuse
//                                                   if a token is still found in a copy
//
// The check after scrubbing reads the text with JSON \u escapes and %XX
// undone, so a token written in escaped form, which scrubbing does not
// rewrite, is still found. A zip is never rewritten: each entry (and each
// zip inside it) is read, and any token in it refuses the zip. Output names
// the file and the pattern, never the token.
import { mkdirSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { inflateRawSync } from "node:zlib";

export const PATTERNS = {
  anthropic: /sk-ant-[A-Za-z0-9_-]{20,}/g,
  openai: /sk-(?:proj-)?[A-Za-z0-9_-]{20,}/g,
  github: /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{22,})/g,
  aws: /\bAKIA[0-9A-Z]{16}\b/g,
  slack: /\bxox[abprs]-[A-Za-z0-9-]{10,}/g,
  google: /\bAIza[0-9A-Za-z_-]{35}/g,
  bearer: /\bBearer [A-Za-z0-9._~+/-]{20,}=*/g,
  privateKey: /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g,
};

/** The text with every known pattern replaced by `[scrubbed:<name>]`. */
export function scrub(text) {
  let out = text;
  for (const [name, re] of Object.entries(PATTERNS)) out = out.replace(re, `[scrubbed:${name}]`);
  return out;
}

const unescape = (text) => text
  .replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
  .replace(/%([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
  .replace(/\\\//g, "/");

/** Names of the patterns found in the text, as written or unescaped. */
export function findTokens(text) {
  const plain = unescape(text);
  return Object.entries(PATTERNS).filter(([, re]) => [text, plain].some((t) => new RegExp(re.source).test(t))).map(([name]) => name);
}

/** The entries of a zip: { name, data }. Stored and deflated entries; nested zips are expanded. */
export function zipEntries(buf, prefix = "") {
  let eocd = buf.length - 22;
  while (eocd >= 0 && buf.readUInt32LE(eocd) !== 0x06054b50) eocd--;
  if (eocd < 0) throw new Error(`${prefix || "zip"}: no end of central directory`);
  const out = [];
  for (let i = 0, p = buf.readUInt32LE(eocd + 16); i < buf.readUInt16LE(eocd + 10); i++) {
    const method = buf.readUInt16LE(p + 10);
    const size = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const name = buf.toString("utf8", p + 46, p + 46 + nameLen);
    const local = buf.readUInt32LE(p + 42);
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    p += 46 + nameLen + buf.readUInt16LE(p + 30) + buf.readUInt16LE(p + 32);
    if (name.endsWith("/")) continue;
    const raw = buf.subarray(start, start + size);
    if (method !== 0 && method !== 8) throw new Error(`${prefix}${name}: zip method ${method} is not read; refusing`);
    const data = method === 8 ? inflateRawSync(raw) : raw;
    if (name.endsWith(".zip")) out.push(...zipEntries(data, `${prefix}${name}!`));
    else out.push({ name: `${prefix}${name}`, data });
  }
  return out;
}

/** Problems with one file: `<name>: <patterns>` for each part that holds a token. */
export function check(file) {
  const buf = readFileSync(file);
  const parts = file.endsWith(".zip") ? zipEntries(buf).map((e) => ({ name: `${file}!${e.name}`, text: e.data.toString("utf8") })) : [{ name: file, text: buf.toString("utf8") }];
  return parts.flatMap((p) => {
    const found = findTokens(p.text);
    return found.length ? [`${p.name}: ${found.join(", ")}`] : [];
  });
}

const walk = (p) => (statSync(p).isDirectory() ? readdirSync(p).sort().flatMap((n) => walk(join(p, n))) : [p]);

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const { values: o, positionals } = parseArgs({ options: { out: { type: "string" } }, allowPositionals: true });
  if (positionals.length === 0) {
    console.error("usage: node bench/scrub.mjs [--out <dir>] <file|dir>...");
    process.exit(2);
  }
  const problems = [];
  for (const root of positionals) {
    for (const f of walk(root)) {
      if (!o.out) {
        problems.push(...check(f));
        continue;
      }
      const dest = join(o.out, statSync(root).isDirectory() ? relative(root, f) : basename(f));
      mkdirSync(dirname(dest), { recursive: true });
      if (f.endsWith(".zip")) {
        const found = check(f);
        problems.push(...found);
        if (found.length === 0) writeFileSync(dest, readFileSync(f));
        continue;
      }
      writeFileSync(dest, scrub(readFileSync(f, "utf8")));
      problems.push(...check(dest));
    }
  }
  if (problems.length) {
    console.error(`refused: a token is still in ${problems.length} file(s):\n${problems.join("\n")}`);
    process.exit(1);
  }
  console.log(o.out ? `scrubbed copies in ${o.out}; no known token found` : "no known token found");
}

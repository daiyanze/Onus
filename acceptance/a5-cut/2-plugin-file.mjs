// `npm run plugin`, in a temporary copy of the repository, makes a file with
// no old skill in it and with the three skills and scripts/onus.mjs.
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, relative, sep } from "node:path";
import { fail, fixture, pass, readJson, root, OLD } from "./lib.mjs";

const NEED = ["skills/onus/SKILL.md", "skills/spec/SKILL.md", "skills/petition/SKILL.md", "scripts/onus.mjs"];

function walk(dir, base = dir, out = new Map()) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, base, out);
    else out.set(relative(base, p).split(sep).join("/"), `${st.size}:${st.mtimeMs}`);
  }
  return out;
}

/** Entry names of a zip file, from its central directory. */
function zipEntries(file) {
  const b = readFileSync(file);
  let e = -1;
  for (let i = b.length - 22; i >= 0; i--) if (b.readUInt32LE(i) === 0x06054b50) { e = i; break; }
  if (e < 0) return null;
  const count = b.readUInt16LE(e + 10);
  let off = b.readUInt32LE(e + 16);
  const names = [];
  for (let i = 0; i < count; i++) {
    if (b.readUInt32LE(off) !== 0x02014b50) return null;
    const n = b.readUInt16LE(off + 28), x = b.readUInt16LE(off + 30), c = b.readUInt16LE(off + 32);
    names.push(b.toString("utf8", off + 46, off + 46 + n));
    off += 46 + n + x + c;
  }
  return names;
}

function judge(entries, how) {
  const names = entries.map((n) => n.replace(/^\.\//, ""));
  const old = OLD.filter((o) => names.some((n) => n.startsWith(`skills/${o}/`)));
  if (old.length) fail(`the plugin file (${how}) still holds skills/${old.join("/, skills/")}/`);
  const lost = NEED.filter((n) => !names.includes(n));
  if (lost.length) fail(`the plugin file (${how}) lacks ${lost.join(", ")}`);
  pass(`the plugin file (${how}) holds the three skills and scripts/onus.mjs, and no old skill (${names.length} entries)`);
}

const script = readJson("package.json").scripts?.plugin;
if (typeof script !== "string") fixture("package.json has no `plugin` script");

const has = (cmd) => spawnSync(cmd, ["--version"], { stdio: "ignore" }).status === 0;
const tmp = mkdtempSync(join(tmpdir(), "a5-cut-"));
process.on("exit", () => rmSync(tmp, { recursive: true, force: true }));
const copy = join(tmp, "repo");
try {
  cpSync(root, copy, {
    recursive: true,
    filter: (src) => { const r = relative(root, src); return r !== "node_modules" && r !== ".git"; },
  });
} catch (e) { fixture(`cannot copy the repository: ${e.message}`); }

if (!has("zip") || !has("npm")) {
  // Text fallback: the paths the script's argument list names, as the tree holds them.
  console.log("note: zip or npm is missing; reading the plugin script's argument list instead of running it");
  const args = script.split(/&&|;/).filter((c) => /\bzip\b/.test(c)).join(" ").split(/\s+/)
    .map((a) => a.replace(/^['"]|['"]$/g, "").replace(/^\.\//, "").replace(/\/$/, ""));
  const entries = [];
  const all = walk(copy);
  for (const a of args) {
    if (!a || a.startsWith("-") || a === "zip") continue;
    for (const f of all.keys()) if (f === a || f.startsWith(`${a}/`)) entries.push(f);
  }
  judge(entries, "from the script's argument list");
}

const before = walk(copy);
const run = spawnSync("npm", ["run", "plugin", "--silent"], { cwd: copy, encoding: "utf8" });
if (run.status !== 0) fail(`npm run plugin ends with exit ${run.status}: ${(run.stderr || run.stdout || "").trim().split("\n").slice(-1)[0]}`);
const after = walk(copy);
const made = [...after.keys()].filter((f) => before.get(f) !== after.get(f));
let entries = null, name = null;
for (const f of made) {
  const e = zipEntries(join(copy, f));
  if (e) { entries = e; name = f; break; }
}
if (!entries) fail(`npm run plugin made no zip file (new or changed files: ${made.join(", ") || "none"})`);
if (existsSync(join(root, name)) && !before.has(name)) fixture("the copy is not the repository");
judge(entries, name);

// Helpers for the bench-order checks. Nothing here writes in the repository:
// every git repository, transcript, fake runtime, workspace and result folder
// is under one temporary folder, and the check removes it.
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

export const root = process.cwd();
for (const f of ["bench/run.mjs", "bench/lib/onus-arm.mjs", "bench/themes/t1-hard"]) {
  if (!existsSync(join(root, f))) fixture(`${f} is missing (run the check from the root of the repository)`);
}
for (const k of Object.keys(process.env)) if (/^ONUS_/.test(k) || k === "NODE_TEST_CONTEXT" || /^GIT_/.test(k)) delete process.env[k];
Object.assign(process.env, { GIT_AUTHOR_NAME: "check", GIT_AUTHOR_EMAIL: "check@example.invalid", GIT_COMMITTER_NAME: "check", GIT_COMMITTER_EMAIL: "check@example.invalid", GIT_CONFIG_NOSYSTEM: "1" });

export function fail(msg) { console.log(`FAIL: ${msg}`); process.exit(1); }
export function fixture(msg) { console.log(`fixture error: ${msg}`); process.exit(2); }
export class Fail extends Error {}
export function no(msg) { throw new Fail(msg); }

let ownDir = null;
export function own() {
  if (!ownDir) {
    ownDir = mkdtempSync(join(tmpdir(), "bench-order-"));
    mkdirSync(join(ownDir, "tmp"));
    mkdirSync(join(ownDir, "home"));
  }
  return ownDir;
}
export function sub(name) {
  const d = join(own(), name);
  mkdirSync(d, { recursive: true });
  return d;
}
/** Runs `body`, then `before` (wait for what the check started), removes the temporary folder, and ends with the result. */
export async function check(body, before = async () => {}) {
  let msg; let err = null;
  try { msg = await body(); } catch (e) { err = e; }
  try { await before(); } catch {}
  if (ownDir) rmSync(ownDir, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 });
  if (err instanceof Fail) fail(err.message);
  if (err) fixture(err.stack ?? String(err));
  console.log(`ok: ${msg}`);
  process.exit(0);
}

export function sh(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, cwd: root, timeout: 300_000, ...opts });
  if (r.error && r.error.code === "ENOENT") fixture(`${cmd} is not installed`);
  r.all = `${r.stdout ?? ""}\n${r.stderr ?? ""}`;
  return r;
}

// ---- git repositories for methodRanOnus

let clock = Date.parse("2026-12-01T10:00:00Z") / 1000;
/** git in `dir`, each call one minute later than the last (author and committer date), or with `env` of its own. */
export function git(dir, args, env = {}) {
  clock += 60;
  const date = `${clock} +0000`;
  const r = sh("git", args, { cwd: dir, env: { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date, ...env } });
  if (r.status !== 0) fixture(`git ${args.join(" ")}: ${r.all.trim()}`);
  return r.stdout.trim();
}
export function write(dir, rel, text) {
  mkdirSync(join(dir, rel, ".."), { recursive: true });
  writeFileSync(join(dir, rel), text);
}
export function commit(dir, message, env = {}) {
  git(dir, ["add", "-A"], env);
  git(dir, ["-c", "commit.gpgsign=false", "commit", "-q", "-m", message], env);
  return git(dir, ["rev-parse", "HEAD"]);
}
/** A repository with a base commit (the code to change) on `main`; returns { dir, base }. */
export function repo(name) {
  const dir = sub(name);
  git(dir, ["init", "-q", "-b", "main"]);
  git(dir, ["config", "gc.auto", "0"]);
  write(dir, "src/app.js", "export const greet = () => 'hi';\n");
  write(dir, "lib/util.js", "export const two = 1;\n");
  write(dir, "REQUIREMENTS.md", "R01: greet says hello.\n");
  return { dir, base: commit(dir, "base") };
}
/** The plan commit of sprint `s`: its check and its lock. */
export function plan(dir, s = "greet") {
  write(dir, `acceptance/${s}/1-hello.mjs`, "// level: surface\nconsole.log('greet says hello');\n");
  write(dir, `acceptance/${s}/LOCK.json`, `${JSON.stringify({ sprint: s, files: {} })}\n`);
  return commit(dir, `plan: ${s}`);
}
/** The work after the plan, the evidence (so verify ran) and STATUS.md. */
export function workAfter(dir, s = "greet") {
  write(dir, "src/app.js", "export const greet = () => 'hello';\n");
  write(dir, "lib/util.js", "export const two = 2;\n");
  const w = commit(dir, "work");
  write(dir, `evidence/${s}.md`, `# Evidence: ${s}\n\nverify: pass\n`);
  write(dir, "STATUS.md", "completed\nR01: done\n");
  commit(dir, "evidence");
  return w;
}

// ---- transcripts

let ids = 0;
/** One assistant line of a Claude Code transcript with one tool call. */
export const call = (name, input, sidechain = false) => ({
  type: "assistant", isSidechain: sidechain, sessionId: "s1", timestamp: new Date(Date.parse("2026-12-01T09:00:00Z") + ++ids * 1000).toISOString(),
  message: { id: `m${ids}`, role: "assistant", model: "claude-test", content: [{ type: "text", text: "next" }, { type: "tool_use", id: `t${ids}`, name, input }], usage: { input_tokens: 1, output_tokens: 1 } },
});
export const result = (sidechain = false) => ({ type: "user", isSidechain: sidechain, sessionId: "s1", message: { role: "user", content: [{ type: "tool_result", tool_use_id: `t${ids}`, content: "done" }] } });
/** A transcript file of these lines (a tool result after each call). */
export function transcript(name, lines, sidechain = false) {
  const f = join(sub("transcripts"), `${name}.jsonl`);
  const first = { type: "user", isSidechain: sidechain, sessionId: "s1", message: { role: "user", content: "Build what REQUIREMENTS.md asks for." } };
  writeFileSync(f, [first, ...lines.flatMap((l) => (l.type === "assistant" ? [l, result(sidechain)] : [l]))].map((l) => JSON.stringify(l)).join("\n") + "\n");
  return f;
}
export const author = (name = "Task") => call(name, { description: "author the checks", subagent_type: "general-purpose", prompt: "You are the AUTHOR of acceptance checks. Write only in acceptance/greet/." });

export async function methodRanOnus(...args) {
  const m = await import(pathToFileURL(join(root, "bench/lib/onus-arm.mjs")).href);
  return m.methodRanOnus(...args);
}
export const show = (r) => JSON.stringify(r);

// ---- bench/run.mjs

export const isDir = (p) => existsSync(p) && statSync(p).isDirectory();
export function walkJson(d) {
  return existsSync(d) ? readdirSync(d).flatMap((n) => {
    const p = join(d, n);
    return statSync(p).isDirectory() ? walkJson(p) : p.endsWith(".json") ? [p] : [];
  }) : [];
}
export function readJson(f) { return JSON.parse(readFileSync(f, "utf8")); }
export function executable(dir, name, text) {
  writeFileSync(join(dir, name), text);
  chmodSync(join(dir, name), 0o755);
}

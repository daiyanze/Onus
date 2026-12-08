// The invented env helper of fake-v1: the shape of a suite's helper for its Python tasks, and nothing of
// a real one. ensureEnv(taskDir) clones `origin` of the task's base.json (a local repository that the
// test makes) at `commit` into <cache>/<instance>/src, makes a uv venv in <cache>/<instance>/venv, runs
// each `setup` command in src with the venv first on PATH, and then reuses both. <cache> is
// PROOF_PY_CACHE. uv comes from PROOF_UV, else `uv` on PATH, else ~/.local/bin/uv.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";

export const CACHE = process.env.PROOF_PY_CACHE ?? join(tmpdir(), "fake-v1-py");
export const readBase = (taskDir) => JSON.parse(readFileSync(join(taskDir, "base.json"), "utf8"));

export function uv() {
  if (process.env.PROOF_UV) return process.env.PROOF_UV;
  return spawnSync("uv", ["--version"]).status === 0 ? "uv" : join(homedir(), ".local", "bin", "uv");
}
function run(cmd, args, opts) {
  const r = spawnSync(cmd, args, { encoding: "utf8", ...opts });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(" ")}: ${r.error ?? ""}${r.stderr ?? ""}`);
  return r;
}
export const pyEnv = (venv, dir) => ({ ...process.env, VIRTUAL_ENV: venv, PATH: `${join(venv, "bin")}:${process.env.PATH}`, PYTHONPATH: dir ?? "", PYTHONDONTWRITEBYTECODE: "1" });

export function ensureEnv(taskDir) {
  const base = readBase(taskDir);
  const root = join(CACHE, base.instance);
  const src = join(root, "src"), venv = join(root, "venv"), ready = join(root, ".ready");
  if (existsSync(ready)) return { src, venv, built: false, seconds: 0 };
  mkdirSync(root, { recursive: true });
  run("git", ["clone", "-q", "--no-checkout", base.origin, src]);
  run("git", ["-C", src, "checkout", "-q", base.commit]);
  run(uv(), ["venv", "-q", "--python", base.python, venv], { env: { ...process.env, UV_PYTHON_DOWNLOADS: "never" } });
  for (const step of base.setup) run("bash", ["-c", step], { cwd: src, env: pyEnv(venv) });
  writeFileSync(ready, "{}\n");
  return { src, venv, built: true, seconds: 0 };
}

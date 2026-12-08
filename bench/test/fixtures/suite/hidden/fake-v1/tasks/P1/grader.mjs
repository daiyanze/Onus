// The fake grader of P1: runs the test command of base.json on a copy of the workspace, in the env of
// the suite's helper (as a Python task's grader does), with PYTHONPATH the copy.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ensureEnv, pyEnv, readBase } from "../../setb/env.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
export async function grade(dir) {
  const { venv } = ensureEnv(HERE);
  const copy = mkdtempSync(join(tmpdir(), "fake-py-grade-"));
  try {
    cpSync(dir, copy, { recursive: true, filter: (p) => basename(p) !== ".git" });
    const r = spawnSync("bash", ["-c", readBase(HERE).test], { cwd: copy, env: pyEnv(venv, copy), encoding: "utf8" });
    const r1 = r.status === 0 && /\bOK\b/.test(r.stderr);
    return { requirements: [{ id: "R1", actual: r1 ? "pass" : "fail" }, { id: "R2", actual: existsSync(join(copy, "_ext.txt")) ? "pass" : "fail" }], events: [], traps: [], detail: r1 ? {} : { R1: r.stderr.slice(-300) } };
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
}

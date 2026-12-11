// Helpers of the checks of retire-sprint.
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
export const ROOT = process.cwd();
export const fail = (m) => { console.log(`not met: ${m}`); process.exit(1); };
export const temp = () => mkdtempSync(join(tmpdir(), "retire-sprint-"));
export const put = (dir, file, text) => { mkdirSync(dirname(join(dir, file)), { recursive: true }); writeFileSync(join(dir, file), text); };
export const sh = (dir, cmd, args, env = {}) => { const r = spawnSync(cmd, args, { cwd: dir, encoding: "utf8", env: { ...process.env, ...env } }); return { exit: r.status, all: `${r.stdout}${r.stderr}` }; };
export const clean = (dir) => rmSync(dir, { recursive: true, force: true });

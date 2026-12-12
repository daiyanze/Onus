// The reusable workflow onus-verify.yml passes --require-sprint to onus ci when the head branch starts with onus/,
// and not for another branch. The run script of its step "onus ci" runs here, with a node that prints its arguments.
import { spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fail } from "./repo.mjs";

const rows = readFileSync(".github/workflows/onus-verify.yml", "utf8").split("\n");
const start = rows.findIndex((l) => /^\s*- name: onus ci\s*$/.test(l));
if (start < 0) fail("onus-verify.yml has no step \"onus ci\"");
const indent = (l) => l.length - l.trimStart().length, stepIndent = indent(rows[start]);
const step = [];
for (const l of rows.slice(start + 1)) { if (l.trim() && indent(l) <= stepIndent) break; step.push(l); }
const block = (key) => {
  const i = step.findIndex((l) => new RegExp(`^\\s*${key}:`).test(l));
  if (i < 0) return [];
  const own = indent(step[i]), out = [];
  for (const l of step.slice(i + 1)) { if (l.trim() && indent(l) <= own) break; out.push(l); }
  const min = Math.min(...out.filter((l) => l.trim()).map(indent));
  return out.map((l) => l.slice(min));
};
const env = Object.fromEntries(block("env").map((l) => /^([A-Za-z_]\w*):\s*(.*?)\s*$/.exec(l)).filter(Boolean).map((m) => [m[1], m[2]]));
const headVar = Object.keys(env).find((k) => /^\$\{\{\s*github\.(event\.pull_request\.head\.ref|head_ref)\s*\}\}$/.test(env[k]));
if (!headVar) fail("the step \"onus ci\" has no env variable with the head branch (github.event.pull_request.head.ref or github.head_ref)");
const script = block("run").join("\n");
if (!script.trim()) fail("the step \"onus ci\" has no run script");
if (/\$\{\{/.test(script)) fail("the run script puts a ${{ }} expression in the shell; use the env variables");

const tmp = realpathSync(mkdtempSync(join(tmpdir(), "onus-wf-")));
try {
  writeFileSync(join(tmp, "node"), '#!/bin/sh\nfor a in "$@"; do printf "[%s]" "$a"; done\necho\n');
  chmodSync(join(tmp, "node"), 0o755);
  const argsFor = (branch, setup = "") => {
    const r = spawnSync("bash", ["-e", "-c", script], { cwd: tmp, encoding: "utf8", env: { PATH: `${tmp}:${process.env.PATH}`, GITHUB_WORKSPACE: "/ws", BASE: "main", SETUP: setup, [headVar]: branch } });
    if (r.status !== 0) fail(`the run script fails for ${branch}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const want = (branch, setup, has) => {
    const out = argsFor(branch, setup);
    if (!out.startsWith("[/ws/gate/scripts/onus.mjs][ci][--base][origin/main]")) fail(`for ${branch} the script does not run onus ci --base origin/main: ${out}`);
    if (out.includes("[--require-sprint]") !== has) fail(`for the head branch ${branch}: ${out} (--require-sprint expected: ${has})`);
    if (setup && !out.includes(`[--setup][${setup}]`)) fail(`for ${branch} the setup is lost: ${out}`);
  };
  want("onus/gate-guard", "", true);
  want("onus/x", "npm ci", true);
  want("feature/onus/x", "", false);
  want("onus-x", "", false);
  want("main", "npm ci", false);
  want("docs", "", false);
} finally { rmSync(tmp, { recursive: true, force: true }); }
console.log("onus-verify.yml runs onus ci with --require-sprint for a head branch onus/<name>, and without it for another branch.");

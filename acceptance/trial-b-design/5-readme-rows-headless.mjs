// The README rows of Claude Code (README.md and README.zh-CN.md) work for a run with no screen: run through the real
// `onus run`, with a fake `claude` on PATH and a pipe on stdin, the start and the continue command each give
// `--permission-mode acceptEdits`, and each gives claude /dev/null as stdin (`</dev/null`), so claude -p does not
// wait for it. (stdin is open from the check; only a redirect in the command makes it a character device.)
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { check, CLI, env, fail, fixture, read, repo, tmp } from "./lib.mjs";

const FAKE = `#!/bin/sh
if [ -c /dev/stdin ]; then kind=closed; else kind=open; fi
printf '%s|%s\\n' "$kind" "$(printf %s "$*" | tr '\\n' ' ')" >> "$OUT/calls"
case " $* " in
  *" --session-id "*) echo half > app.txt ;;
  *" --resume "*) echo hello > app.txt ;;
esac
`;

function row(file) {
  const line = read(file).split("\n").find((l) => /^\|\s*Claude Code\s*\|/.test(l));
  if (!line) fixture(`${file} has no row "| Claude Code |"`);
  const cmds = [...line.matchAll(/`([^`]*claude[^`]*)`/g)].map((m) => m[1]);
  if (cmds.length < 2) fail(`${file}: the Claude Code row has no start and continue command: ${line}`);
  return cmds.slice(0, 2);
}

function runRow(file) {
  const [start, resume] = row(file);
  const f = repo("s1");
  const out = tmp();
  const bin = join(out, "bin");
  mkdirSync(bin);
  writeFileSync(join(bin, "claude"), FAKE);
  chmodSync(join(bin, "claude"), 0o755);
  f.put("app.txt", "nothing yet\n");
  f.commit("app");
  f.put("acceptance/s1/REQUEST.md", "Sprint s1.\n");
  f.put("acceptance/s1/1-hello.sh", 'grep -q hello app.txt && echo "app.txt says hello"\n');
  const lock = f.sh("node", [CLI, "lock", "s1"]);
  if (lock.status !== 0) fixture(`onus lock s1: ${lock.stdout}${lock.stderr}`);
  f.commit("plan: s1");
  writeFileSync(join(out, "prompt.txt"), "Say hello in app.txt.\n");
  const r = spawnSync("node", [CLI, "run", "s1", "--start", start, "--continue", resume, "--prompt", join(out, "prompt.txt")], {
    cwd: f.root, encoding: "utf8", input: "", timeout: 300_000, env: { ...env, OUT: out, PATH: `${bin}:${env.PATH}` },
  });
  const calls = existsSync(join(out, "calls")) ? readFileSync(join(out, "calls"), "utf8").trim().split("\n") : [];
  if (calls.length !== 2) fail(`${file}: wanted the fake claude called by the start and the continue command; got ${JSON.stringify(calls)} (${(r.stdout + r.stderr).trim().split("\n").slice(-2).join(" | ")})`);
  for (const [i, c] of calls.entries()) {
    const [kind, args] = c.split(/\|(.*)/s);
    const which = i === 0 ? `start \`${start}\`` : `continue \`${resume}\``;
    if (!/(^| )--permission-mode acceptEdits( |$)/.test(args)) fail(`${file}: the ${which} gives claude no --permission-mode acceptEdits (args: ${args})`);
    if (kind !== "closed") fail(`${file}: the ${which} leaves stdin open, so claude -p waits for it (add </dev/null)`);
  }
  if (r.status !== 0) fail(`${file}: onus run with the README rows did not pass: ${(r.stdout ?? "").trim().split("\n").at(-1)}`);
}

check(() => {
  for (const file of ["README.md", "README.zh-CN.md"]) runRow(file);
  return "the Claude Code rows of README.md and README.zh-CN.md, run by onus run, give --permission-mode acceptEdits and a closed stdin on both the start and the continue command";
});

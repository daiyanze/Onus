// How each runtime is started for one trial, and where it reads user-level
// instructions that would leak into every arm.
import { existsSync, readdirSync, realpathSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { parsers } from "./usage.mjs";

const RUNTIMES = {
  claude: {
    // Project skills and CLAUDE.md load in print mode. bypassPermissions lets
    // it edit, run and commit without asking; use a disposable machine.
    command: ({ prompt, model, budget }) => [
      "claude",
      ["-p", prompt, "--output-format", "json", "--permission-mode", "bypassPermissions",
        ...(model ? ["--model", model] : []), ...(budget ? ["--max-budget-usd", String(budget)] : [])],
    ],
    userFiles: ["~/.claude/CLAUDE.md", "~/.claude/skills", "~/.claude/rules", "~/.claude/agents", "~/.claude/commands", "~/.claude/plugins", "~/.claude/settings.json"],
    reportedModel: (stdout) => {
      try { return Object.keys(JSON.parse(stdout.trim().split("\n").pop()).modelUsage ?? {}).join(",") || null; } catch { return null; }
    },
    // The session's transcript and its subagents' (`token-audit.mjs` reads them). A trial killed at the
    // timeout printed no session id: then every transcript of the workspace's project folder, which
    // Claude Code names after the working directory (a fresh one per trial).
    transcripts: (stdout, dir) => {
      let id = null;
      try { id = JSON.parse(stdout.trim().split("\n").pop()).session_id ?? null; } catch {}
      const root = join(homedir(), ".claude/projects");
      if (!existsSync(root)) return [];
      const subagents = (d, s) => {
        const subs = join(root, d, s, "subagents");
        return existsSync(subs) ? readdirSync(subs).filter((f) => f.endsWith(".jsonl")).sort().map((f) => join(subs, f)) : [];
      };
      if (id) {
        return readdirSync(root).flatMap((d) => (existsSync(join(root, d, `${id}.jsonl`)) ? [join(root, d, `${id}.jsonl`), ...subagents(d, id)] : []));
      }
      if (!dir) return [];
      const names = new Set([dir, ...(existsSync(dir) ? [realpathSync(dir)] : [])].map(projectFolder));
      return [...names].filter((d) => existsSync(join(root, d))).flatMap((d) => readdirSync(join(root, d))
        .filter((f) => f.endsWith(".jsonl")).sort()
        .flatMap((f) => [join(root, d, f), ...subagents(d, f.slice(0, -6))]));
    },
  },
  codex: {
    // workspace-write keeps .git read-only in current Codex, so a trial could
    // not commit. Full access, in a throwaway workspace on a disposable machine.
    command: ({ prompt, model, dir }) => [
      "codex",
      ["exec", "--json", "--sandbox", "danger-full-access", "--skip-git-repo-check", "-C", dir,
        ...(model ? ["-m", model] : []), prompt],
    ],
    userFiles: ["~/.codex/AGENTS.md", "~/.codex/AGENTS.override.md", "~/.codex/skills", "~/.agents/skills"],
    reportedModel: () => null,
  },
  pi: {
    // -a trusts the workspace's own files for this one command, so its
    // .agents/skills and AGENTS.md load. No session file is kept.
    command: ({ prompt, model }) => [
      "pi",
      ["--mode", "json", "--no-session", "-a", ...(model ? ["--model", model] : []), prompt],
    ],
    userFiles: ["~/.pi/agent/AGENTS.override.md", "~/.pi/agent/AGENTS.md", "~/.pi/agent/AGENTS.MD", "~/.pi/agent/CLAUDE.md", "~/.pi/agent/CLAUDE.MD", "~/.pi/agent/SYSTEM.md", "~/.pi/agent/APPEND_SYSTEM.md", "~/.pi/agent/extensions", "~/.pi/agent/skills", "~/.agents/skills"],
    reportedModel: (stdout) => {
      const m = stdout.match(/"role":"assistant"[^\n]*?"model":"([^"]+)"/);
      return m ? m[1] : null;
    },
  },
};

export const RUNTIME_NAMES = Object.keys(RUNTIMES);

/** Claude Code's folder name for a working directory: every character that is not a letter or digit becomes `-`. */
export const projectFolder = (dir) => dir.replace(/[^a-zA-Z0-9]/g, "-");

export function runtime(name) {
  const r = RUNTIMES[name];
  if (!r) throw new Error(`unknown runtime ${name}; one of ${RUNTIME_NAMES.join(", ")}`);
  return { name, transcripts: () => [], ...r, parse: parsers[name] };
}

/**
 * User-level instruction and skill files this runtime would also load, and
 * AGENTS.md or CLAUDE.md files in the folders above the workspace. Any of
 * them makes the "none" arm not none. Best effort: these are the known
 * locations, not every one a runtime may read. Claude Code also loads
 * hooks, plugins, MCP servers and auto memory from ~/.claude; settings.json
 * and plugins are listed because they can hold those. An empty folder is
 * not listed.
 */
export function leaks(name, workspace) {
  const home = homedir();
  const found = RUNTIMES[name].userFiles.map((p) => p.replace(/^~/, home)).filter((p) => {
    if (!existsSync(p)) return false;
    try { return !statSync(p).isDirectory() || readdirSync(p).length > 0; } catch { return true; }
  });
  for (let d = dirname(workspace); ; d = dirname(d)) {
    for (const f of ["AGENTS.md", "CLAUDE.md"]) if (existsSync(join(d, f))) found.push(join(d, f));
    if (dirname(d) === d) break;
  }
  return found;
}

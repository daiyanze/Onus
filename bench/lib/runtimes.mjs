// How each runtime is started for one trial, and where it reads user-level
// instructions that would leak into every arm.
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, sep } from "node:path";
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
    // Relative to the configuration folder: CLAUDE_CONFIG_DIR, else ~/.claude (`claudeLeaks`).
    userFiles: ["CLAUDE.md", "skills", "rules", "agents", "commands", "output-styles", "workflows", "plugins", "settings.json"],
    reportedModel: (stdout) => {
      try { return Object.keys(JSON.parse(stdout.trim().split("\n").pop()).modelUsage ?? {}).join(",") || null; } catch { return null; }
    },
    // The session's transcript and its subagents' (`token-audit.mjs` reads them). A trial killed at the
    // timeout printed no session id: then every transcript of the workspace's project folder, which
    // Claude Code names after the working directory (a fresh one per trial).
    transcripts: (stdout, dir, configDir = null) => {
      let id = null;
      try { id = JSON.parse(stdout.trim().split("\n").pop()).session_id ?? null; } catch {}
      const root = join(claudeConfigDir(configDir), "projects");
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
 * Claude Code's configuration folder: `CLAUDE_CONFIG_DIR` (from `--config-dir`
 * or the harness's own environment), else `~/.claude`. It holds CLAUDE.md,
 * settings.json, skills, agents, commands, plugins, the transcripts
 * (`projects/`) and, on Linux, the login (`.credentials.json`). Its
 * `.claude.json` (else `~/.claude.json`) holds the account and the MCP servers.
 */
export const claudeConfigDir = (configDir = null) => configDir ?? process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), ".claude");
const claudeJson = (configDir) => (configDir ?? process.env.CLAUDE_CONFIG_DIR ? join(claudeConfigDir(configDir), ".claude.json") : join(homedir(), ".claude.json"));

/** Keys of a user-level settings.json that change no instruction, tool, hook, plugin or MCP server. Any other key is a leak. */
const QUIET_SETTINGS = new Set(["$schema", "cleanupPeriodDays", "includeCoAuthoredBy", "autoUpdatesChannel", "feedbackSurveyRate", "spinnerTipsEnabled", "theme", "verbose"]);
/** Keys that stop the sync of claude.ai skills and plugins into the folder. Quiet only when `false`. */
const OFF_SETTINGS = new Set(["syncClaudeAiSkills", "syncClaudeAiPlugins"]);
const readJson = (p) => { try { return JSON.parse(readFileSync(p, "utf8")); } catch { return undefined; } };
const full = (x) => x && typeof x === "object" && Object.keys(x).length > 0;

/**
 * Whether one entry of Claude Code's configuration folder would load into a
 * trial. A folder counts when it holds a file (`.trash` of synced skills and
 * plugins does not load). settings.json counts when it has a key that is not
 * in QUIET_SETTINGS, or a key of OFF_SETTINGS that is not `false`. plugins/
 * counts unless every file in it is a record that loads no plugin:
 * `installed_plugins.json` with no plugin, `known_marketplaces.json`, the
 * marketplace clones in `marketplaces/`, the usage records in `store/`,
 * `.last_inuse_sweep` and `plugin-directory-cache-v2.json` (the cached list of
 * the plugins on offer; Claude Code can write it during a run). A marketplace
 * alone loads nothing: a plugin loads only when it is installed and enabled
 * (Claude Code adds the official marketplace at the first interactive start).
 */
function claudeEntryLoads(p, name) {
  if (name === "settings.json") {
    const j = readJson(p);
    return j === undefined || !Object.entries(j).every(([k, v]) => QUIET_SETTINGS.has(k) || (OFF_SETTINGS.has(k) && v === false));
  }
  if (!statSync(p).isDirectory()) return true;
  const files = (d) => readdirSync(d, { withFileTypes: true }).filter((e) => e.name !== ".trash").flatMap((e) => (e.isDirectory() ? files(join(d, e.name)) : [join(d, e.name)]));
  const all = files(p);
  if (name !== "plugins") return all.length > 0;
  return all.some((f) => {
    const j = readJson(f);
    if (f === join(p, "installed_plugins.json")) return !(j && !full(j.plugins));
    if (["known_marketplaces.json", ".last_inuse_sweep", "plugin-directory-cache-v2.json"].some((n) => f === join(p, n))) return false;
    const under = (d) => f.startsWith(join(p, d) + sep);
    return !(under("marketplaces") || under("store"));
  });
}

/** The leaks of Claude Code's configuration: its entries that load (above), and MCP servers in `.claude.json`. */
function claudeLeaks(configDir) {
  const root = claudeConfigDir(configDir);
  const found = RUNTIMES.claude.userFiles.map((f) => join(root, f)).filter((p) => {
    if (!existsSync(p)) return false;
    try { return claudeEntryLoads(p, p.slice(root.length + 1)); } catch { return true; }
  });
  const json = readJson(claudeJson(configDir));
  if (json && (full(json.mcpServers) || Object.values(json.projects ?? {}).some((x) => full(x?.mcpServers)))) found.push(`${claudeJson(configDir)} (mcpServers)`);
  return found;
}

/**
 * User-level instruction and skill files this runtime would also load, and
 * AGENTS.md or CLAUDE.md files in the folders above the workspace. Any of
 * them makes the "none" arm not none. Best effort: these are the known
 * locations, not every one a runtime may read. Claude Code also loads
 * hooks, plugins, MCP servers and auto memory from its configuration folder
 * (`claudeConfigDir`); settings.json, plugins and `.claude.json` are read
 * for those. An empty folder is not listed.
 */
export function leaks(name, workspace, { configDir = null } = {}) {
  const home = homedir();
  const found = name === "claude" ? claudeLeaks(configDir) : RUNTIMES[name].userFiles.map((p) => p.replace(/^~/, home)).filter((p) => {
    if (!existsSync(p)) return false;
    try { return !statSync(p).isDirectory() || readdirSync(p).length > 0; } catch { return true; }
  });
  for (let d = dirname(workspace); ; d = dirname(d)) {
    for (const f of ["AGENTS.md", "CLAUDE.md"]) if (existsSync(join(d, f))) found.push(join(d, f));
    if (dirname(d) === d) break;
  }
  return found;
}

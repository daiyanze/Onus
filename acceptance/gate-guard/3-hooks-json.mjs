// hooks/hooks.json registers onus guard --hook under PreToolUse with the matcher Edit|Write|MultiEdit|NotebookEdit, and keeps the Stop hook.
import { readFileSync } from "node:fs";
import { fail } from "./repo.mjs";

let h;
try { h = JSON.parse(readFileSync("hooks/hooks.json", "utf8")).hooks; } catch (e) { fail(`hooks/hooks.json is not JSON: ${e.message}`); }
const commands = (groups) => (groups ?? []).flatMap((g) => (g.hooks ?? []).map((x) => ({ matcher: g.matcher, command: x.command, type: x.type })));
const pre = commands(h?.PreToolUse).filter((x) => x.type === "command" && /scripts\/onus\.mjs"?\s+guard\s+--hook\s*$/.test(x.command ?? ""));
if (pre.length !== 1) fail(`PreToolUse has ${pre.length} commands that run onus guard --hook`);
const tools = (pre[0].matcher ?? "").split("|").sort().join("|");
if (tools !== "Edit|MultiEdit|NotebookEdit|Write") fail(`the matcher is "${pre[0].matcher}", not Edit|Write|MultiEdit|NotebookEdit`);
if (!/CLAUDE_PLUGIN_ROOT/.test(pre[0].command)) fail("the guard command does not run the plugin's own script");
if (!commands(h?.Stop).some((x) => /onus\.mjs"?\s+verify\s+--hook/.test(x.command ?? ""))) fail("the Stop hook (verify --hook) is gone");
console.log("hooks.json runs onus guard --hook before Edit, Write, MultiEdit and NotebookEdit, and keeps the Stop hook.");

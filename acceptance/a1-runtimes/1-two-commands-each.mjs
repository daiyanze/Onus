// README has one small section with a start and a continue command for each runtime,
// each using $ONUS_PROMPT; scripts/onus.mjs holds none of them.
import { RUNTIMES, fail, read, runtimeSection } from "./lib.mjs";

const text = runtimeSection();
const MAX_LINES = 60;
const size = text.trimEnd().split("\n").length;
if (size > MAX_LINES) fail(`the runtimes section is ${size} lines; a small section is at most ${MAX_LINES}`);

for (const r of RUNTIMES) {
  // A command: from the binary up to $ONUS_PROMPT, inside one quoted or code span.
  const found = text.match(new RegExp(`\\b${r.bin}\\b[^\\n'\`|]*?\\$\\{?ONUS_PROMPT`, "g")) ?? [];
  const cmds = new Set(found.map((c) => c.replace(/\s+/g, " ")));
  if (![...cmds].some((c) => c.startsWith(r.start))) fail(`${r.name}: no \`${r.start}\` command that uses $ONUS_PROMPT`);
  if (cmds.size < 2) fail(`${r.name}: need two different commands that use $ONUS_PROMPT (start and continue), found ${cmds.size}`);
}

const code = read("scripts/onus.mjs");
for (const r of RUNTIMES) if (code.includes(r.start)) fail(`scripts/onus.mjs holds the runtime command \`${r.start}\``);

console.log("ok: one small README section gives a start and a continue command with $ONUS_PROMPT for claude -p and codex exec; scripts/onus.mjs holds neither");

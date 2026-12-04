// For each runtime the section says whether a probe confirmed its commands.
import { RUNTIMES, fail, runtimeSection } from "./lib.mjs";

const STATUS = /confirm|verif/i;
// Units of prose: a paragraph, or each row of a table and each item of a list on its own.
const rows = (b) => b.split("\n");
const blocks = runtimeSection().split(/\n\s*\n/).flatMap((b) => (rows(b).some((l) => /^\s*([|*+-]|\d+\.)\s/.test(l)) ? rows(b) : [b, ...rows(b)]));
const forAll = blocks.some((b) => STATUS.test(b) && /\b(both|neither|each|all)\b/i.test(b) && !b.includes("\n"));
for (const r of RUNTIMES) {
  const named = blocks.some((b) => STATUS.test(b) && new RegExp(`\\b${r.bin}\\b`, "i").test(b));
  if (!named && !forAll) fail(`the runtimes section does not say whether a probe confirmed the ${r.name} commands`);
}

console.log("ok: the runtimes section states for Claude Code and for Codex whether the commands are confirmed");

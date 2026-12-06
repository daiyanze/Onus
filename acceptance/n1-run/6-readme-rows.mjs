// The runtime rows of README.md and README.zh-CN.md, and the example under each table: Claude Code starts with
// `--session-id "$ONUS_SESSION"` and continues with `--resume "$ONUS_SESSION"`; Codex keeps `resume --last`;
// both rows stay "not confirmed yet". scripts/onus.mjs names no runtime.
import { check, fail, read } from "./lib.mjs";

const START = 'claude -p --session-id "$ONUS_SESSION" "$ONUS_PROMPT"';
const RESUME = 'claude -p --resume "$ONUS_SESSION" "$ONUS_PROMPT"';

check(() => {
  const problems = [];
  for (const [file, unconfirmed] of [["README.md", "not confirmed yet"], ["README.zh-CN.md", "尚未确认"]]) {
    const text = read(file);
    const row = (name) => text.split("\n").find((l) => l.startsWith(`| ${name} |`))?.split("|").slice(2, -1).map((c) => c.trim()) ?? [];
    const claude = row("Claude Code"), codex = row("Codex");
    if (claude[0] !== `\`${START}\`` || claude[1] !== `\`${RESUME}\`` || claude[2] !== unconfirmed) problems.push(`${file} Claude Code row: ${JSON.stringify(claude)}`);
    if (codex[0] !== '`codex exec "$ONUS_PROMPT"`' || codex[1] !== '`codex exec resume --last "$ONUS_PROMPT"`' || codex[2] !== unconfirmed) problems.push(`${file} Codex row: ${JSON.stringify(codex)}`);
    const example = /```bash\nnode scripts\/onus\.mjs run <sprint>[\s\S]*?```/.exec(text)?.[0] ?? "";
    if (!example.includes(`--start '${START}'`) || !example.includes(`--continue '${RESUME}'`)) problems.push(`${file} example under the table: ${JSON.stringify(example)}`);
  }
  if (/claude|codex/i.test(read("scripts/onus.mjs"))) problems.push("scripts/onus.mjs names a runtime");
  if (problems.length) fail(problems.join("; "));
  return `README.md and README.zh-CN.md: Claude Code rows and examples use --session-id/--resume "$ONUS_SESSION", Codex keeps resume --last, both not confirmed yet; scripts/onus.mjs names no runtime`;
});

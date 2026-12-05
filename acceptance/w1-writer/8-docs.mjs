// Criterion (U3): README.md, README.zh-CN.md and AGENTS.md name the same flow:
// a lead, and a writer that follows skills/onus/writer.md. Each file must name
// writer.md and the lead (in README.zh-CN.md, "lead" or a Chinese word for it)
// in one part of the file.
import { fail, ok, read } from "./lib.mjs";

const LEAD = { "README.md": /\blead\b/i, "AGENTS.md": /\blead\b/i, "README.zh-CN.md": /\blead\b|主会话|负责人|领队|主导|统筹|主控/i };
const out = [];
for (const [rel, lead] of Object.entries(LEAD)) {
  const text = read(rel);
  if (!/writer\.md/.test(text)) fail(`${rel} does not name writer.md: it does not tell the flow of the lead and the writer`);
  const parts = text.split(/\n(?=## )/);
  const part = parts.find((p) => /writer\.md/.test(p) && lead.test(p) && /\bwriter\b/i.test(p));
  if (!part) fail(`${rel} names writer.md, but no part of it names the lead with it`);
  out.push(`${rel} ("${part.split("\n")[0].replace(/^#+\s*/, "")}")`);
}
ok(`the lead and the writer with writer.md are named in ${out.join(", ")}`);

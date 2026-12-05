// Criterion (point 6): no subagent tool: a new session, as the author step
// says. Neither works: the lead follows `writer.md` itself (today's
// behaviour).
import { blocks, fail, find, leadWriter, ok } from "./lib.mjs";

const r = find(blocks(leadWriter()), [
  ["no subagent tool", /\bsubagent\b/i],
  ["a new session", /\bnew session\b/i],
  ["neither works", /\bneither\b/i],
  ["the lead follows `writer.md`", /writer\.md/],
  ["itself", /\bitself\b|\bits own\b|\bthe lead (does|builds)\b/i],
  ["today's behaviour", /\btoday\b|\bnow\b|\bcurrent\b/i],
]);
if (r.missing.length) fail(`no paragraph gives the fallback with no subagent tool; it lacks: ${r.missing.join("; ")}`);
ok("revision 9 says: no subagent tool -> a new session; neither -> the lead follows writer.md itself, as today");

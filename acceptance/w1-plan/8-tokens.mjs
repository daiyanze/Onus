// Criterion (point 7): in `bench/lib/token-audit.mjs` a subagent whose first
// prompt names `writer.md` has the role `writer`, a rule tested before the
// others. Only when a transcript has such a subagent is the main session
// `lead`; else it stays `writer`, so old transcripts give the same numbers.
// `onus tokens` prints a `Lead` row when it has tokens.
import { blocks, fail, find, leadWriter, ok } from "./lib.mjs";

const units = blocks(leadWriter());
const want = [
  [["`bench/lib/token-audit.mjs`", /bench\/lib\/token-audit\.mjs/],
   ["a subagent", /\bsubagent\b/i],
   ["its first prompt", /\bfirst prompt\b/i],
   ["names `writer.md`", /writer\.md/],
   ["the role `writer`", /`writer`/],
   ["tested before the others", /\bbefore\b[^.]*\b(other|rest)/i]],
  [["the main session", /\bmain session\b/i],
   ["is `lead`", /`lead`/],
   ["only when the transcript has such a subagent", /\b(only|when|if)\b[^.]*\btranscript\b|\btranscript\b[^.]*\b(only|when|if)\b/i],
   ["else it stays `writer`", /`writer`/],
   ["old transcripts give the same numbers", /\bold\b[^.]*\btranscripts?\b[^.]*\bsame\b|\bsame (numbers|counts|totals)\b/i]],
  [["`onus tokens`", /onus tokens/],
   ["a `Lead` row", /`Lead`[^.]*\brow\b|\brow\b[^.]*`Lead`/],
   ["when it has tokens", /\bwhen\b|\bonly\b|\bif\b/i]],
];
for (const w of want) {
  const r = find(units, w);
  if (r.missing.length) fail(`no paragraph gives this token rule in full; it lacks: ${r.missing.join("; ")}`);
}
ok("revision 9 gives the token roles: writer.md subagent -> `writer` (tested first), main session `lead` only then, else `writer`; `onus tokens` prints a `Lead` row");

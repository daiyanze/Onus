// Criterion: the writer.md rule is tested before the others, so a writer
// whose first prompt also says "acceptance checks" is `writer`, not `checks`.
// Surface: `node bench/lib/token-audit.mjs` on fixture transcripts.
import { audit, check, fail, show, SUMS, transcripts } from "./lib.mjs";

check(() => {
  const r = audit(transcripts("writer+checks")).byRole;
  const w = r.writer?.weighted, c = r.checks?.weighted, l = r.lead?.weighted;
  if (w !== SUMS.writer || c !== SUMS.author || l !== SUMS.main || Object.keys(r).length !== 3) {
    fail(`a subagent whose first prompt names writer.md and says "acceptance checks": wanted writer ${SUMS.writer}, checks ${SUMS.author} (the author alone), lead ${SUMS.main}; got ${show(r)}`);
  }
  return `token-audit.mjs: a subagent whose first prompt names writer.md and also says "acceptance checks" is writer (${SUMS.writer}); checks holds the author alone (${SUMS.author})`;
});

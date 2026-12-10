// level: structure
// Criterion: item 4, the author's brief: the line that a check prints when it
// passes says the behaviour, in one plain sentence. `SKILL.md` stays at 80
// lines, `writer.md` at 40.
import { fail, find, ok, part, sections } from "./lib.mjs";

const s = sections(part());
const r = find(s, [
  ["the author's brief", /\bauthor(['’]s)? brief\b/i],
  ["the line a check prints when it passes", /\bcheck\b[^.]*\bprints?\b|\bprints?\b[^.]*\bcheck\b|\bpass(es|ing)?\b[^.]*\bline\b/i],
  ["the behaviour", /\bbehaviou?r\b/i],
  ["one plain sentence", /\bplain\b[^.]*\bsentence\b|\bsentence\b[^.]*\bplain\b/i],
]);
if (r.missing.length) fail(`no item of revision 13 gives the author's brief on the pass line; it lacks: ${r.missing.join("; ")}`);
const lim = find(s, [
  ["`SKILL.md` at 80 lines", /SKILL\.md[^.]*\b80\b|\b80\b[^.]*SKILL\.md/],
  ["`writer.md` at 40", /writer\.md[^.]*\b40\b|\b40\b[^.]*writer\.md/],
]);
if (lim.missing.length) fail(`no item of revision 13 keeps the line limits of the briefs; it lacks: ${lim.missing.join("; ")}`);
ok("Revision 13 says a passing check prints the behaviour in one plain sentence, and keeps SKILL.md at 80 lines and writer.md at 40.");

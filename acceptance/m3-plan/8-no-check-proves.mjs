// level: structure
// Criterion: revision 13 says what no check proves: that a line of the page is
// plain (no script can check that a line is plain).
import { fail, find, ok, part, sections } from "./lib.mjs";

const p = part();
const r = find(sections(p).concat(p.split(/\n\s*\n/)), [
  ["no check proves", /\bno (check|script)\b|\b(check|script)s? (can(not|'t)|does not|do not|never)\b|\bnot (proved|proven|checked)\b/i],
  ["plain", /\bplain\b/i],
  ["a line", /\blines?\b|\bsentences?\b/i],
]);
if (r.missing.length) fail(`revision 13 does not say that no check proves a line is plain; it lacks: ${r.missing.join("; ")}`);
ok("Revision 13 says that no check or script proves a line of the page is plain.");

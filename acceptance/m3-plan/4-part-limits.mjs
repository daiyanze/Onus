// level: structure
// Criterion: each part has 5 lines at most, then "and N more" with the path of
// the evidence file; a line of more than 100 characters is cut, with a mark.
import { fail, find, ok, part, sections } from "./lib.mjs";

const s = sections(part());
const lines = find(s, [
  ["5 lines", /\b(5|five)\b[^.]*\blines?\b/i],
  ["\"and N more\"", /\band <?n>? more\b/i],
  ["the path of the evidence file", /\bevidence\b/i],
]);
if (lines.missing.length) fail(`no item of revision 13 gives the limit of 5 lines a part; it lacks: ${lines.missing.join("; ")}`);
const cut = find(s, [
  ["100 characters", /\b100\b[^.]*\bchar/i],
  ["is cut", /\b(cut|truncat|shorten)/i],
  ["with a mark", /\bmark|…|\.\.\.|ellipsis/i],
]);
if (cut.missing.length) fail(`no item of revision 13 gives the cut at 100 characters; it lacks: ${cut.missing.join("; ")}`);
ok("Revision 13 limits each part to 5 lines, then \"and N more\" with the evidence path, and cuts a line over 100 characters with a mark.");

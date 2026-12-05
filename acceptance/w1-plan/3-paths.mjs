// Criterion (point 2): the lead gives paths: the request,
// `acceptance/<sprint>/`, the workflow file, the approach file, the brief. It
// reads the index line of an approach and does not open the file.
import { blocks, fail, find, leadWriter, ok } from "./lib.mjs";

const units = blocks(leadWriter());
const paths = find(units, [
  ["paths", /\bpaths?\b/i],
  ["the request", /\brequest\b/i],
  ["`acceptance/<sprint>/`", /acceptance\/<sprint>\/?/],
  ["the workflow file", /\bworkflow\b/i],
  ["the approach file", /\bapproach\b/i],
  ["the brief", /\bbrief\b/i],
]);
if (paths.missing.length) fail(`no paragraph says the lead gives these paths; it lacks: ${paths.missing.join("; ")}`);
const index = find(units, [
  ["the index line", /\bindex line\b/i],
  ["of an approach", /\bapproach/i],
  ["does not open the file", /\b(not|never|no)\b[^.]*\bopen|\bopens? no\b/i],
]);
if (index.missing.length) fail(`no paragraph says the lead reads the index line of an approach and does not open the file; it lacks: ${index.missing.join("; ")}`);
ok("revision 9 says the lead gives paths (request, acceptance/<sprint>/, workflow, approach, brief) and reads only the index line of an approach");

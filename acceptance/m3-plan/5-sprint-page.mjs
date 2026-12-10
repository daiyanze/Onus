// level: structure
// Criterion: item 2, `onus brief --sprint`: one result line, one line for each
// request, the "Look at these" of each request joined, one "Next"; it makes no
// line of its own.
import { fail, find, ok, part, sections } from "./lib.mjs";

const r = find(sections(part()), [
  ["`onus brief --sprint`", /onus brief --sprint/i],
  ["one result line", /\b(one|a single)\b[^.]*\bresult\b|\bresult line\b/i],
  ["one line for each request", /\b(each|every|per)\s+request\b/i],
  ["the \"Look at these\" joined", /look at these/i],
  ["one \"Next\"", /\bnext\b/i],
  ["no line of its own", /\bof its own\b|\bown line|\b(makes|adds|writes|invents) no\b|\bno (new|line)\b/i],
]);
if (r.missing.length) fail(`no item of revision 13 gives the page of a sprint branch; it lacks: ${r.missing.join("; ")}`);
ok("Revision 13 gives `onus brief --sprint` as one result line, a line per request, their Look at these joined and one Next, with no line of its own.");

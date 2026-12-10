// level: structure
// Criterion: the six parts of the page in their order: the result and the
// action, "What changed", "Look at these", "Decided for you", "Next", "Try it".
import { fail, flat, ok, part, sections } from "./lib.mjs";

const order = [
  ["the result and the action", /\bresult\b/i],
  ["What changed", /what changed/i],
  ["Look at these", /look at these/i],
  ["Decided for you", /decided for you/i],
  ["Next", /\bnext\b/i],
  ["Try it", /try it\b/i],
];
// The longest run of the names, in order, that one section holds.
const run = (s) => {
  let at = 0, n = 0;
  for (const [, re] of order) {
    const m = re.exec(s.slice(at));
    if (!m) break;
    at += m.index + m[0].length; n++;
  }
  return n;
};
const best = Math.max(0, ...sections(part()).map((s) => run(flat(s))));
if (best < order.length) fail(`no item of revision 13 names the six parts in order; it stops before "${order[best][0]}"`);
ok("Revision 13 names the six parts of the page in order: the result and the action, What changed, Look at these, Decided for you, Next, Try it.");

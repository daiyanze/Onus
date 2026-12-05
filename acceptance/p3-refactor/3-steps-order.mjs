// Criterion 3: `Steps`, in this order: pin the behaviour with checks; name
// the target shape; delete before adding (dead code first); move in small
// steps, each with the checks green. A text check (see COVERAGE.md): the
// `Steps` part has numbered steps, and four of them, in this order, hold:
// the behaviour with a check or a test; the target or the shape; a delete
// (and the part names dead or unused code); small steps with the checks
// green or passing. The delete step is before each step that adds.
import { FILE, check, fail, items, part, shipped } from "./lib.mjs";

const WANT = [
  ["pin the behaviour with checks", (s) => /behaviou?r/i.test(s) && /\b(checks?|tests?)\b/i.test(s)],
  ["name the target shape", (s) => /\b(target|shape)\b/i.test(s)],
  ["delete before adding", (s) => /\b(delet|remov)/i.test(s)],
  ["move in small steps, each with the checks green", (s) => /\bsmall\b/i.test(s) && /\b(green|pass|passes|passing)\b/i.test(s)],
];

check(() => {
  const body = part(shipped(), "Steps");
  if (!/^\s*\d+[.)]\s/m.test(body)) fail(`the Steps part of ${FILE} has no numbered step`);
  const steps = items(body);
  let last = -1;
  const found = [];
  for (const [name, fits] of WANT) {
    const i = steps.findIndex((s, n) => n > last && fits(s));
    if (i < 0) fail(`no step after step ${last + 1} says "${name}": the steps are ${steps.map((s, n) => `${n + 1}. ${s}`).join(" | ")}`);
    found.push(i + 1);
    last = i;
  }
  const del = found[2] - 1;
  if (!/\b(dead|unused|not used)\b/i.test(body)) fail("Steps does not say that dead code goes first");
  const add = steps.findIndex((s) => /\badd(s|ed|ing)?\b/i.test(s) && !/\b(delet|remov)/i.test(s));
  if (add >= 0 && add < del) fail(`step ${add + 1} adds before step ${del + 1} deletes`);
  return `the Steps of ${FILE} hold, in order: pin the behaviour with checks (step ${found[0]}), name the target shape (step ${found[1]}), delete before adding, dead code first (step ${found[2]}), small steps with the checks green (step ${found[3]})`;
});

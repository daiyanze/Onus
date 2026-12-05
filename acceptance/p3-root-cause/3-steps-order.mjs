// Criterion 3: the `Steps` part of root-cause.md is a numbered list that
// holds the six steps of the request, each in a step of its own and in
// this order:
//   1 reproduce the defect on the real surface;
//   2 list the possible causes;
//   3 cut the set in half each pass with runtime evidence (a log line, a
//     value read while the code runs) until one cause is left;
//   4 a failing check on the first place that went wrong, added with
//     `onus lock --add` before the fix;
//   5 the smallest fix at that place;
//   6 the same surface again.
// The command `onus lock --add` is compared as it is written; for the rest
// the check looks for the things a step names, not for a fixed sentence.
import { FILE, approach, check, fail, flat, numbered } from "./lib.mjs";

const WANT = [
  ["reproduce the defect on the real surface", (s) => /\breproduc/.test(s) && /\breal surface\b/.test(s)],
  ["list the possible causes", (s) => /\bcauses\b/.test(s) && /\b(list|write|name)\b/.test(s) && /\b(possible|each|every|all)\b/.test(s)],
  ["cut the set in half each pass with runtime evidence (a log line, a value read while the code runs) until one cause is left", (s) => /\b(half|halve|halves|bisect)/.test(s) && /\bruntime evidence\b/.test(s) && /\blog line\b/.test(s) && /\bvalue\b/.test(s) && /\b(runs?|running)\b/.test(s) && /\b(one|1|single)\b[^.]*\b(cause|left|remains?|stays)\b/.test(s)],
  ["a failing check on the first place that went wrong, added with `onus lock --add` before the fix", (s) => /\bcheck\b/.test(s) && /\bfail/.test(s) && /\bfirst place\b/.test(s) && /\bonus lock\b[^.;]*--add\b/.test(s) && /\bbefore\b[^.]*\bfix\b/.test(s)],
  ["the smallest fix at that place", (s) => (/\bsmallest\b[^.]*\bfix\b/.test(s) || /\bfix\b[^.]*\bsmallest\b/.test(s)) && /\bplace\b/.test(s)],
  ["the same surface again", (s) => /\bsame surface\b/.test(s) && /\b(again|once more|a second time)\b/.test(s)],
];

check(() => {
  const steps = numbered(approach().parts.Steps).map(flat);
  if (steps.length < WANT.length) fail(`the Steps part of ${FILE} has ${steps.length} numbered steps; the request has ${WANT.length}`);
  let at = -1;
  const found = [];
  for (const [what, has] of WANT) {
    const anywhere = steps.findIndex(has);
    const next = steps.findIndex((s, i) => i > at && has(s));
    if (anywhere < 0) fail(`no numbered step of ${FILE} says: ${what}. The steps: ${steps.map((s, i) => `${i + 1}. ${s}`).join(" / ")}`);
    if (next < 0) fail(`the step "${what}" is step ${anywhere + 1} of ${FILE}: not after step ${at + 1}, so it is out of the order of the request or shares a step`);
    found.push(next + 1);
    at = next;
  }
  return `the Steps part of ${FILE} has ${steps.length} numbered steps; the six steps of the request are steps ${found.join(", ")}, in order: reproduce on the real surface; list the causes; halve with runtime evidence; the failing check with \`onus lock --add\` before the fix; the smallest fix; the same surface again`;
});

// Criterion 3: the Steps part has numbered steps that hold, in this order:
// name the open choice and one criterion; make 2 or 3 small versions, each
// in `prototype/<sprint>/<version>/` and each in its own commit; compare
// them on the criterion; keep one and delete the others. Each step is read
// with the lines that continue it. Each of the four is a step of its own;
// a step between them or after them is allowed, a change of order is not.
import { FILE, approach, check, fail, items, lacks, plain } from "./lib.mjs";

const STEPS = [
  ["name the open choice and one criterion", [["choice", /\b(choice|decision)\b/], ["criterion", /\bcriterion\b/]]],
  ["make 2 or 3 small versions, each in prototype/<sprint>/<version>/ and each in its own commit", [
    ["2 or 3", /\b(2|two)\b[^.]{0,12}\b(3|three)\b/], ["versions", /\bversions?\b/],
    ["prototype/<sprint>/<version>/", /prototype\/<sprint>\/<version>/], ["its own commit", /\bcommits?\b/],
  ]],
  ["compare them on the criterion", [["compare", /\bcompar(e|es|ing|ison)\b/], ["criterion", /\bcriterion\b/]]],
  ["keep one and delete the others", [["keep", /\bkeeps?\b/], ["delete", /\b(delete|deletes|remove|removes)\b/]]],
];

check(() => {
  const steps = items(approach("Steps").parts.Steps, /^\s*\d+[.)]\s+/).map(plain);
  if (steps.length < STEPS.length) fail(`the Steps part of ${FILE} has ${steps.length} numbered steps; the request has ${STEPS.length} (${STEPS.map(([n]) => n).join("; ")})`);
  const at = [];
  let from = 0;
  for (const [name, terms] of STEPS) {
    const i = steps.findIndex((s, k) => k >= from && !lacks(s, terms).length);
    if (i < 0) {
      const before = steps.findIndex((s) => !lacks(s, terms).length);
      const near = steps.map((s) => lacks(s, terms)).sort((a, b) => a.length - b.length)[0];
      fail(before >= 0
        ? `the steps of ${FILE} are not in the order of the request: "${name}" is step ${before + 1}, wanted after step ${from}`
        : `no step of ${FILE} ${from ? `after step ${from} ` : ""}is "${name}": the nearest lacks ${near.join(", ")}`);
    }
    at.push(i + 1);
    from = i + 1;
  }
  return `the Steps part of ${FILE} has ${steps.length} numbered steps, with the four of the request in order: ${STEPS.map(([n], i) => `step ${at[i]} ${n}`).join("; ")}`;
});

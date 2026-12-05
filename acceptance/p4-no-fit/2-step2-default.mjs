// Criterion 2: step 2 of skills/onus/SKILL.md says that `feature` is the
// default only when the request asks for new behaviour. Wanted: one
// sentence of step 2 with `feature`, "default", "new behaviour", and a
// word that limits it ("only", "not", "no", "unless"). The words are
// compared with no markdown marks; other words are allowed.
import { SKILL, check, fail, lacks, sentences, step } from "./lib.mjs";

const TERMS = [
  ["feature", /\bfeature(\.md)?\b/],
  ["the default", /\bdefault\b/i],
  ["new behaviour", /\bnew behaviou?r\b/i],
  ["only (a word that limits the default)", /\b(only|not|no|unless|never)\b/i],
];

check(() => {
  const all = sentences(step(2).replace(/\bfeature\.md\b/g, "feature"));
  const best = all.map((s) => [s, lacks(s, TERMS)]).sort((a, b) => a[1].length - b[1].length)[0];
  if (!best) fail(`step 2 of ${SKILL} has no sentence`);
  if (best[1].length) fail(`no sentence of step 2 of ${SKILL} says that feature is the default only for new behaviour; the nearest ("${best[0]}") lacks: ${best[1].join("; ")}`);
  return `step 2 of ${SKILL} says when feature is the default: "${best[0]}"`;
});

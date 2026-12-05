// Criterion 4: the `Proof` part of root-cause.md names the three proofs of
// the request, so that the author who gets this part writes these checks:
//   a. a check on the reported surface fails at the plan commit with the
//      reported symptom, not with a setup error (`onus lock --symptom`),
//      and passes at the head;
//   b. `findings/<sprint>.md` names the cause, the command and the output
//      line that showed it, and each cause that was dropped with the
//      evidence that dropped it; a check reads that file;
//   c. a check on the first place that went wrong, so that a guard around
//      the symptom does not pass.
// The command `onus lock --symptom` and the path `findings/<sprint>.md` are
// compared as they are written; for the rest the check looks for the
// things a proof names, not for a fixed sentence.
import { FILE, approach, check, fail, flat } from "./lib.mjs";

const WANT = [
  ["a check on the reported surface", /\bcheck\b/, /\b(reported|same|real) surface\b/],
  ["it fails at the plan commit", /\bfails?\b/, /\bplan commit\b/],
  ["with the reported symptom, not with a setup error", /\bsymptom\b/, /\bsetup error\b/],
  ["`onus lock --symptom` holds this", /\bonus lock\b[^.;]*--symptom\b/],
  ["it passes at the head", /\bpass(es)?\b[^.;]*\bhead\b/],
  ["the file `findings/<sprint>.md`", /(^|[\s(])findings\/<sprint>\.md\b/],
  ["the file names the cause", /\bcause\b/],
  ["the file names the command that showed the cause", /\bcommand\b/],
  ["the file names the output line that showed the cause", /\b(output )?line\b/, /\boutput\b/],
  ["each cause that was dropped, with the evidence that dropped it", /\bdropped\b/, /\bevidence\b/],
  ["a check reads the findings file", /\bcheck\b[^.;]*\breads?\b|\bread by a check\b/],
  ["a check on the first place that went wrong", /\bfirst place\b/],
  ["a guard around the symptom does not pass", /\bguard\b/, /\b(not|cannot|can not|no)\b[^.;]*\bpass|\bfails?\b/],
];

check(() => {
  const proof = flat(approach().parts.Proof);
  for (const [what, ...res] of WANT) for (const re of res) if (!re.test(proof)) fail(`the Proof part of ${FILE} does not say: ${what} (no match for ${re}). The part: "${proof}"`);
  // The findings file comes with its content and its check; the guard comes with the first place.
  const sentences = proof.split(/(?<=\.)\s+(?=[a-z(-])|\s-\s/);
  const withFile = proof.indexOf("findings/<sprint>.md");
  if (!/\bdropped\b/.test(proof.slice(withFile))) fail(`the Proof part of ${FILE} names the dropped causes before findings/<sprint>.md, not as the content of that file`);
  if (!/\bfirst place\b/.test(proof.slice(0, proof.search(/\bguard\b/) + 200)) ) fail(`the Proof part of ${FILE} names the guard with no first place near it`);
  return `the Proof part of ${FILE} (${sentences.length} sentences) names: a check on the reported surface that fails at the plan commit with the symptom, not a setup error (\`onus lock --symptom\`), and passes at the head; findings/<sprint>.md with the cause, the command, the output line and each dropped cause with its evidence, read by a check; a check on the first place that went wrong, against a guard around the symptom`;
});

// skills/onus/workflows/feature.md says, in a step of its Steps part, what to
// do about tests for the new behaviour when the project has no tests. The
// step of `onus lock` (its `--tests` option) is not that step.
// Folded in, true today and must stay true: feature.md is 40 lines at most and
// keeps the parts When, Proof, Steps, Note (acceptance/a1-skill).
import { FEATURE, fail, featureStillTrue, items } from "./lib.mjs";
const { steps, note } = featureStillTrue();
const NO_TESTS = /\b(no|without|lacks?|n[o']t have|has not)( \w+){0,3} tests?\b|\btests? (are|is) (missing|absent|not there)\b/i;
const step = items(steps).find((s) => NO_TESTS.test(s) && !/onus(\.mjs)? lock\b|--tests\b/.test(s));
if (!step) fail(`${FEATURE}: no step says what to do when the project has no tests (step 4 says only to add tests to the project's own tests)`);
console.log(`ok: ${FEATURE} has a step for a project with no tests ("${step.slice(0, 70)}..."); ${note}`);

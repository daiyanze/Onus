# Coverage: generated-inputs

- the checks skill asks for a property check for a requirement that holds for every input (round trip, invariant, idempotent, same as a naive version) | check 1-property.mjs
- a property check: a seeded random loop, a few hundred inputs, the seed printed on a fail, no new package unless the project has fast-check or Hypothesis | check 1-property.mjs
- the checks skill asks for a differential check for "must not change" on a path that the work changes: the base commit (its sha written in the check) in a temp copy, the same inputs, output compared, a list of intended differences | check 2-differential.mjs
- a differential check is paired with the new behaviour so that it fails now (the lock refuses a check that passes) | check 2-differential.mjs
- only when the request has such a requirement: not for each check | check 3-scope.mjs
- the lock and tamper rules do not change | test scripts/onus.test.mjs (npm test)

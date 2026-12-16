// The checks skill asks for a differential check when a "must not change" requirement is on a path that the work changes:
// the base commit, its sha written in the check, in a temp copy; the same inputs to both; the outputs compared; a list of
// intended differences. It is paired with the new behaviour so that it fails now.
import { fail, skill } from "./skill.mjs";

const t = skill("checks").replace(/\s+/g, " ");
if (!/differential check/i.test(t)) fail("the checks skill does not name a differential check");
if (!/base commit/i.test(t) || !/sha/i.test(t) || !/(?:temp|temporary) (?:copy|folder)|worktree/i.test(t)) fail("the checks skill does not say: the base commit by its sha, in a temp copy");
if (!/same inputs/i.test(t)) fail("the checks skill does not say: the same inputs to the base and to the work");
if (!/intended differences/i.test(t)) fail("the checks skill does not say: a list of intended differences");
if (!/(?:pair|together with)[^.]*new behaviou?r|new behaviou?r[^.]*(?:pair|together)/i.test(t) || !/fails? now/i.test(t)) fail("the checks skill does not say: pair the differential part with the new behaviour so that the check fails now");
console.log("The checks skill asks for a differential check against the base commit, same inputs, intended differences listed, paired with new behaviour.");

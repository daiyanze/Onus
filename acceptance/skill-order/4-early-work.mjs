// level: structure
// Before step 1 the skill says what to do with work that already exists before the lock: it is not the method's
// work, so the lead discards it (any word: discard, drop, delete, revert, reset, undo, remove, restore) and does
// not keep it on another branch or cherry-pick it after the plan commit. One paragraph there must name work that
// exists before the lock (or plan commit), a way to discard it, a branch and a cherry-pick, with a negation.
import { before1, fail, NOT, paras, readSkill } from "./lib.mjs";

const ps = paras(before1(readSkill()));
const need = {
  "work that exists before the lock or plan commit": /\b(work|change|fix|edit|commit)\w*\b[^.]*\b(before|ahead of|prior to)\b[^.]*\b(lock|plan commit)\b|\b(before|ahead of|prior to)\b[^.]*\b(lock|plan commit)\b[^.]*\b(work|change|fix|edit|commit)\w*/i,
  "a way to discard it": /\b(discard|drop|delet|revert|reset|undo|remov|restor|throw\w* (it )?away|git checkout)\w*/i,
  "a branch": /\bbranch/i,
  "a cherry-pick": /cherry[- ]?pick/i,
  "a negation": NOT,
};
const score = (p) => Object.entries(need).filter(([, re]) => re.test(p)).map(([k]) => k);
const best = ps.map((p) => ({ p, has: score(p) })).sort((a, b) => b.has.length - a.has.length)[0];
const lacks = Object.keys(need).filter((k) => !best?.has.includes(k));
if (lacks.length) fail(`before step 1 the skill does not say what to do with work made before the lock (discard it, no side branch, no cherry-pick); the closest paragraph lacks: ${lacks.join("; ")}`);
console.log("Before step 1 the skill says work made before the lock is discarded, not kept on another branch or cherry-picked after the plan commit.");

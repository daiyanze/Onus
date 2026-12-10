// level: structure
// Where the code is, and the limits, read at the end of the sprint against its base (both fixed in history; see
// span() in lib.mjs): scripts/onus-more.mjs is changed and holds `brief`; scripts/onus.mjs has 360 lines or fewer
// and the command takes 9 lines at most there (it grows by 9 lines at most); no new skill; no new dependency.
import { check, fail, span } from "./lib.mjs";

const count = (t) => t.replace(/\n$/, "").split("\n").length;
const deps = (t) => Object.keys((({ dependencies: a, devDependencies: b, optionalDependencies: c, peerDependencies: d }) => ({ ...a, ...b, ...c, ...d }))(JSON.parse(t)));

check(() => {
  const s = span();
  const more = s.at("scripts/onus-more.mjs") ?? "";
  if (more === s.was("scripts/onus-more.mjs")) fail(`scripts/onus-more.mjs is not changed since ${s.base}: the code of onus brief is not there`);
  if (!/\bbrief\b/.test(more)) fail("scripts/onus-more.mjs does not hold `brief`");
  const now = count(s.at("scripts/onus.mjs") ?? ""), then = count(s.was("scripts/onus.mjs") ?? "");
  if (now > 360) fail(`scripts/onus.mjs has ${now} lines: 360 at most`);
  if (now - then > 9) fail(`scripts/onus.mjs grows by ${now - then} lines (${then} to ${now}): the command takes 9 lines at most there`);
  const skill = (f) => f.split("/")[1];
  const had = new Set(s.baseFiles("skills").map(skill));
  const added = [...new Set(s.files("skills").map(skill))].filter((d) => !had.has(d));
  if (added.length) fail(`new skill: ${added.join(", ")}`);
  const newDeps = deps(s.at("package.json")).filter((d) => !deps(s.was("package.json")).includes(d));
  if (newDeps.length) fail(`new dependency: ${newDeps.join(", ")}`);
  return `The code of onus brief is in scripts/onus-more.mjs; scripts/onus.mjs has ${now} lines (+${now - then}); no new skill, no new dependency.`;
});

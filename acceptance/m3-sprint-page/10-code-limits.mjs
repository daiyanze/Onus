// level: structure
// The limits, read at the end of the sprint against its base (both fixed in history; see span() in lib.mjs): a script
// under scripts/ (not a test) is changed and holds `--sprint`; scripts/onus.mjs has 360 lines or fewer; no new skill;
// no new dependency.
import { check, fail, span } from "./lib.mjs";

const count = (t) => t.replace(/\n$/, "").split("\n").length;
const deps = (t) => Object.keys((({ dependencies: a, devDependencies: b, optionalDependencies: c, peerDependencies: d }) => ({ ...a, ...b, ...c, ...d }))(JSON.parse(t)));

check(() => {
  const s = span();
  const code = s.files("scripts").filter((f) => /\.mjs$/.test(f) && !/\.test\.mjs$/.test(f) && s.at(f) !== s.was(f) && (s.at(f) ?? "").includes("--sprint"));
  if (!code.length) fail(`no script under scripts/ is changed since ${s.base} and holds "--sprint": the code of onus brief --sprint is not there`);
  const now = count(s.at("scripts/onus.mjs") ?? "");
  if (now > 360) fail(`scripts/onus.mjs has ${now} lines: 360 at most`);
  const skill = (f) => f.split("/")[1];
  const had = new Set(s.baseFiles("skills").map(skill));
  const added = [...new Set(s.files("skills").map(skill))].filter((d) => !had.has(d));
  if (added.length) fail(`new skill: ${added.join(", ")}`);
  const newDeps = deps(s.at("package.json")).filter((d) => !deps(s.was("package.json")).includes(d));
  if (newDeps.length) fail(`new dependency: ${newDeps.join(", ")}`);
  return `The code of onus brief --sprint is in ${code.join(", ")}; scripts/onus.mjs has ${now} lines; no new skill, no new dependency.`;
});

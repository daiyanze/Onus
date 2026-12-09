// level: structure
// Criteria 1 to 3 (Set B). A text check of bench/README.md, with wide patterns. A unit is a paragraph, a list
// item or a table row, read as one line; a fenced block is no unit.
// - No place of the file (fenced blocks included) says "SWE-bench Verified".
// - One unit names Set B (or `B01` and `B06`) and "SWE-bench Pro".
// - The file names `scaleapi/SWE-bench_Pro-os`.
// - No place of the file says "35 to 75". One unit has "2 to 8 s" (also "2-8 s", "seconds") and "grade".
// - One unit names `B03`, `B04` and `B06` with "Qt 5" (or "Qt5") and a word that starts with "librar", and that
//   unit or another names an X server with a "no", "not" or "without".
// - The part "Python tasks" is still there (a heading), and each of these is in it or in "Suites".
// The check cannot see that a sentence is true for the suite in onus-test, or that the examples (`libGL`,
// `libxkbcommon`) are right: it reads no file of the private suite.
import { FILE, fail, having, missing, ok, read, short, units } from "./lib.mjs";

const text = read();
const us = units(text);
if (!us.some((u) => /^Python tasks$/i.test(u.part))) fail(`${FILE} has no part "Python tasks" with text under it`);

const problems = [];
const verified = text.match(/SWE[-\s]?bench[\s_-]*Verified/i);
if (verified) problems.push(`the file still says "${verified[0]}": ${short(us.find((u) => /SWE[-\s]?bench[\s_-]*Verified/i.test(u.text))?.text ?? verified[0])}`);
if (/\b35\s*(to|-|–)\s*75\b/.test(text)) problems.push(`the file still says "35 to 75" for the time of a grade`);

const SETB = /\bSet B\b|B01[\s\S]*B06/;
const WANT = [
  ["sentence that names Set B and SWE-bench Pro", (u) => having(u, SETB, /SWE[-\s]?bench[\s_-]*Pro\b/i).length > 0],
  ["name `scaleapi/SWE-bench_Pro-os`", (_, t) => /scaleapi\/SWE-bench_Pro-os/.test(t)],
  ["sentence that gives 2 to 8 s for a grade", (u) => having(u, /\b2\s*(to|-|–)\s*8\s*(s|sec|seconds)\b/, /\bgrad/i).length > 0],
  ["sentence that names `B03`, `B04` and `B06` with the Qt 5 libraries", (u) => having(u, /\bB03\b/, /\bB04\b/, /\bB06\b/, /\bQt\s?5\b/, /\blibrar/i).length > 0],
  ["sentence that says no X server is necessary", (u) => having(u, /\bX(11)? server\b/i, /\b(no|not|without|n't|never)\b/i).length > 0],
];
problems.push(...missing(WANT, us, text).map((w) => `the file has no ${w}`));
if (problems.length) fail(`${FILE}: ${problems.join("; ")}`);
ok(`${FILE} says that Set B is from SWE-bench Pro (scaleapi/SWE-bench_Pro-os) and nowhere "SWE-bench Verified"; a grade takes 2 to 8 s, and "35 to 75" is gone; B03, B04 and B06 need the Qt 5 libraries and no X server`);

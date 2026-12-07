// The trial says what to want and report for run 3: start 1 (fresh), verify fail, start 2 (continue), verify pass,
// and the two lines `start 1 of at most 20` and `start 2 of at most 20 (continue)`.
import { check, fail, trial } from "./lib.mjs";

check(() => {
  const t = trial();
  for (const line of ["start 1 of at most 20", "start 2 of at most 20 (continue)"]) {
    if (!t.text.includes(line)) fail(`no file of ${t.dir}/ names the line to report: "${line}"`);
  }
  if (/start 1 of at most 20 \(continue\)/.test(t.text)) fail(`${t.dir}/ wants start 1 as a continue`);
  return `the trial in ${t.dir}/ says to report "start 1 of at most 20" and "start 2 of at most 20 (continue)"`;
});

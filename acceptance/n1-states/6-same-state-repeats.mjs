// A run on the state of the last line gives the result and the note of that line and writes no line:
// after `blocked (no progress)`, one more run on the same files is `blocked (no progress)` again, with no new line.
import { check, fail, planned } from "./lib.mjs";

check(() => {
  const f = planned();
  for (let i = 1; i <= 5; i++) { f.put("app.txt", `try ${i}\n`); f.verify(); }
  const lines = f.log().length;
  const last = f.log().at(-1);
  const r = f.verify();
  const now = f.log().length;
  if (last?.result !== "blocked" || !last?.state || r.code !== 3 || !/^verify: blocked \(no progress\)/.test(r.result) || now !== lines) fail(`wanted, after blocked (no progress) on a logged state, one more run on it: "verify: blocked (no progress)", exit 3, no new line; got last line ${JSON.stringify({ result: last?.result, state: last?.state })}, then exit ${r.code}, "${r.result.split(",")[0]}", lines ${lines} -> ${now}`);
  return `a run on the state of the last line repeats "blocked (no progress)" (exit 3) and writes no line`;
});

// 5 runs, each on a different state with the same failing check: `fail` at runs 1 to 4, `blocked (no progress)` at the 5th; 5 log lines, 5 different states.
import { check, fail, planned } from "./lib.mjs";

check(() => {
  const f = planned();
  const got = [];
  for (let i = 1; i <= 5; i++) {
    f.put("app.txt", `try ${i}\n`);
    const r = f.verify();
    got.push(`${r.code} ${r.result.split(",")[0]}`);
    const want = i < 5 ? r.code === 1 && /^verify: fail\b/.test(r.result) : r.code === 3 && /^verify: blocked \(no progress\)/.test(r.result);
    if (!want) fail(`run ${i}: wanted ${i < 5 ? "fail" : "blocked (no progress)"}; got ${got.join(" / ")}`);
  }
  const states = f.log().map((l) => l.state);
  if (states.length !== 5 || states.some((s) => typeof s !== "string" || !s) || new Set(states).size !== 5) fail(`wanted 5 log lines with 5 different values of "state"; got ${JSON.stringify(states)}`);
  return `5 runs on 5 states with the same failing check: fail x4, then "verify: blocked (no progress)" (exit 3); 5 log lines with 5 states`;
});

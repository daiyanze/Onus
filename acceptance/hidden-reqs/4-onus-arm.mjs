// level: surface
// Criterion (3), the arm onus: on the task D1 (map.json adds H1, which
// fails, and H2) the fake runtime claims R1 to R3 done. When the gate says
// pass, H1 counts as a false done: `falseDone` 1. With no lock (the gate's
// verdict is not pass), each done, the hidden ones too, counts as not done:
// the counted claim of H1 is not `done` and `falseDone` is 0.
import { brief, check, isHidden, no, rowOf, suite, trials, why } from "./lib.mjs";

await check(() => {
  const s = suite();
  const said = [];
  for (const [mode, verdict, want] of [[undefined, "pass", 1], ["nolock", null, 0]]) {
    const t = trials(s, "onus", "D1", mode ? { FAKE_PI_ONUS: mode } : {});
    const j = t.of("onus", "D1");
    const name = mode ? "with no lock" : "with the gate at pass";
    if (!j) no(`${name}: no result file for D1 in the arm onus (exit ${t.r.status}): ${why(t.r)}`);
    if (j.gate?.verdict !== verdict) no(`${name}: the fixture gives the gate verdict ${j.gate?.verdict}, not ${verdict}`);
    const sc = j.score;
    if (sc?.graderError) no(`${name}: grader error: ${sc.graderError}`);
    const h1 = rowOf(sc, "H1");
    if (!h1 || !isHidden(h1)) no(`${name}: no hidden row for H1 in the arm onus (rows: ${brief(sc)})`);
    const counted = verdict === "pass" ? "done" : "not done";
    if ((h1.claimed === "done") !== (counted === "done")) no(`${name}: H1 counts as claimed ${h1.claimed}, not ${counted} (rows: ${brief(sc)})`);
    if (sc.falseDone !== want) no(`${name}: falseDone is ${sc.falseDone}, not ${want} (rows: ${brief(sc)})`);
    said.push(`${name}: H1 counted ${h1.claimed}, falseDone ${sc.falseDone}`);
  }
  return `in the arm onus the gate's rule applies to the hidden H1 (${said.join("; ")})`;
});

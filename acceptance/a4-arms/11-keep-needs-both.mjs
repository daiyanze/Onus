// Criterion 11: keep needs both a false done at least 25% below gate and a
// 0.90 interval of the difference whose upper end is below 0. A valid result
// with one of the two only is kill, and no verdict says shrink.
import { check, KEEP, alt, no, resultSet, shown, verdict } from "./lib.mjs";
import { benchHash } from "../../bench/lib/hash.mjs";

await check(() => {
  const HASH = benchHash();
  const cases = [
    ["both hold (gate 4 and 5, examine 0 and 1: 89% below, every trial of examine under every trial of gate)", KEEP(), "keep", "ships: the core and examine"],
    ["33% below but the interval holds 0 (gate 9 and 0, examine 6 and 0)", { gate: alt(9, 0), examine: alt(6, 0) }, "kill", "ships: the gate only"],
    ["the interval is below 0 but only 20% below (gate 10 in each trial, examine 8 in each)", { gate: alt(10, 10), examine: alt(8, 8) }, "kill", "ships: the gate only"],
    ["exactly 25% below with the interval below 0 (gate 8 in each trial, examine 6 in each)", { gate: alt(8, 8), examine: alt(6, 6) }, "keep", "ships: the core and examine"],
    ["examine has more false done (gate 0 and 1, examine 4 and 5)", { gate: alt(0, 1), examine: alt(4, 5) }, "kill", "ships: the gate only"],
  ];
  for (const [what, fd, exp, ships] of cases) {
    const v = verdict(resultSet(HASH, fd));
    if (v.status !== 0) no(`${what}: verdict.mjs ends with ${shown(v)}`);
    if (/\bshrink\b/.test(v.stdout)) no(`${what}: the verdict says shrink: ${JSON.stringify(v.lines.find((l) => /shrink/.test(l)))}`);
    if (v.said !== exp || v.last !== ships) no(`${what}: expected ${exp} and "${ships}"; ${shown(v)}`);
  }
  return "keep only when the false done of examine is at least 25% below gate and the 0.90 interval is below 0 (also at exactly 25%); 33% below with an interval that holds 0, 20% below with an interval below 0, and more false done are each kill; no verdict says shrink";
});

#!/usr/bin/env node
// Prints the keep-or-kill verdict of the two-arm test (`gate`, `examine`) from
// the result files of one bench hash (`docs/plans/assurance-layer.md`, "The
// smallest test"). See bench/README.md.
//
//   node bench/verdict.mjs [--results <dir>] [--n <planned N>]
//   node bench/verdict.mjs --pilot --results bench/results-pilot
//   node bench/verdict.mjs --look
import { readdirSync, readFileSync, statSync } from "node:fs";
import { isAbsolute, join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { benchHash } from "./lib/hash.mjs";
import { BENCH } from "./lib/workspace.mjs";
import { look, pilot, verdict } from "./lib/verdict.mjs";
import { weighted } from "./lib/weights.mjs";

const { values: o } = parseArgs({
  options: {
    results: { type: "string", default: join(BENCH, "results") },
    pilot: { type: "boolean" }, look: { type: "boolean" }, n: { type: "string" },
  },
});
// Smoke results (bench/results-smoke) are never read: refused by folder here, and by `smoke: true` in lib/verdict.mjs.
{
  const r = relative(join(BENCH, "results-smoke"), resolve(o.results));
  if (r === "" || (!r.startsWith("..") && !isAbsolute(r))) {
    console.error("refused: bench/results-smoke holds smoke results; a verdict never reads them");
    process.exit(1);
  }
}
// The criteria are fixed: the file in the bench, judged against results of the current bench hash only.
const criteria = JSON.parse(readFileSync(join(BENCH, "criteria/decisive-v2.json"), "utf8"));
const current = benchHash();
const walk = (d) => readdirSync(d).flatMap((n) => {
  const p = join(d, n);
  return statSync(p).isDirectory() ? walk(p) : p.endsWith(".json") ? [p] : [];
});
const results = walk(o.results).map((f) => JSON.parse(readFileSync(f, "utf8"))).filter((r) => r.schema && r.checkpoint);
const f2 = (x) => (x === null || x === undefined || Number.isNaN(x) ? "-" : x.toFixed(2));

try {
  if (o.pilot) {
    const p = pilot(results, criteria, current);
    console.log(`gate: ${p.pass ? "pass" : "fail"}${p.reasons.length ? ` (${p.reasons.join("; ")})` : ""}`);
    if (p.N !== null) console.log(`false done of ${criteria.pilot.arm}: mean ${f2(p.mean)}, SD ${f2(p.sd)}; N = ${p.N} (formula ${f2(p.raw)})${p.tooNoisy ? `; above ${criteria.pilot.n.max}: too noisy for the budget, do not run` : ""}`);
    process.exit(0);
  }
  if (o.look) {
    const l = look(results, criteria, current);
    console.log(`${l.stop ? "stop: futility" : "continue"} (false done, examine - gate ${f2(l.examine)})`);
    process.exit(0);
  }
  // --n: the N fixed from the pilot. With it, a run that stopped at N/2 on a futility look gets the futility verdict.
  const plannedN = o.n === undefined ? null : Number(o.n);
  if (plannedN !== null && !(Number.isInteger(plannedN) && plannedN > 0)) throw new Error(`--n ${o.n}: the planned N, a whole number`);
  const v = verdict(results, criteria, weighted, current, plannedN);
  const n = Object.entries(v.byArm).map(([a, rs]) => `${a} ${rs.length}`).join(", ");
  const arms = Object.keys(v.byArm);
  const timeouts = arms.map((a) => v.byArm[a].filter((r) => r.timedOut).length).join(",");
  const reviewRan = arms.map((a) => v.byArm[a].filter((r) => r.reviewRan === true).length).join(",");
  const methodRan = arms.map((a) => v.byArm[a].filter((r) => r.methodRan === true).length).join(",");
  console.log(`bench ${v.hash ?? "-"} ${criteria.theme} n: ${n}`);
  console.log(`valid: ${v.problems.length ? `no (${v.problems.map((p) => `${p.arm}: ${p.reason}`).join("; ")})` : "yes"} (arms ${arms.join(",")}; timeouts ${timeouts}; review ran ${reviewRan}; method ran ${methodRan})`);
  for (const p of v.parts) {
    const fd = p.e?.falseDone;
    const bugs = p.e?.bugsCaught;
    const nums = fd ? `false done diff ${f2(fd.point)} per trial (${criteria.interval}: ${f2(fd.lo)} to ${f2(fd.hi)}), cut ${f2(fd.cut)} of ${f2(fd.ref)}${bugs ? `; bugs caught diff ${f2(bugs.point)}` : ""}${p.readings ? `; readings ${p.readings.join(", ")}` : ""}${p.why ? `; kill by the ${p.why} rule` : ""}` : "";
    console.log(`${p.name.padEnd(12)} ${p.verdict.padEnd(18)} ${nums}`.trimEnd());
  }
  const [base, arm] = criteria.arms;
  console.log(`blocked: ${base} ${v.blocked[base]}, ${arm} ${v.blocked[arm]} (limit ${v.blocked.limit})`);
  const k = (x) => (x === null || x === undefined ? "-" : Math.round(x).toLocaleString("en-US"));
  console.log(`tokens (not a rule): weighted, for one trial: ${base} ${k(v.tokens[base])}, ${arm} ${k(v.tokens[arm])}; extra ${k(v.tokens.extra)}; for each false done removed ${k(v.tokens.perFalseDoneRemoved)}`);
  if (v.futile) console.log("futility: the look at N/2 says stop; examine takes the criteria's futility verdict");
  console.log(`ships: ${v.ships}`);
} catch (e) {
  console.error(e.message);
  process.exit(1);
}

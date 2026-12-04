// Criterion 14: `verdict.mjs --pilot` reads the trials of gate and prints
// `gate: pass` or `gate: fail (<reasons>)` and N; `verdict.mjs --look` prints
// `stop: futility` when examine has no fewer false done than gate, else
// `continue`.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { check, alt, no, result, resultSet, sub, verdict, why } from "./lib.mjs";
import { benchHash } from "../../bench/lib/hash.mjs";

await check(() => {
  const HASH = benchHash();
  // Six trials that the pilot gate of the plan takes: 15 or 16 of 23 requirements pass, 4 or 5 false done
  // on requirements that move from trial to trial, no timeout.
  const pilotSet = (arm, good) => {
    const dir = sub(`pilot-${arm}-${good}`);
    mkdirSync(join(dir, arm));
    for (let i = 0; i < 6; i++) writeFileSync(join(dir, arm, `t${i + 1}.json`), JSON.stringify(result(HASH, arm, good ? 4 + (i % 2) : 0, i, good ? 3 : 0)));
    return dir;
  };
  const first = (v) => v.lines.find((l) => /^gate: /.test(l)) ?? "";
  const good = verdict(pilotSet("gate", true), "--pilot");
  if (good.status !== 0) no(`--pilot on 6 trials of gate ends with exit ${good.status}: ${why(good)}`);
  if (!/^gate: pass\b/.test(first(good))) no(`--pilot on 6 trials of gate (15 or 16 of 23 pass, 4 or 5 false done) prints ${JSON.stringify(first(good) || good.last)}, not "gate: pass"`);
  if (!good.lines.some((l) => /\bN\b\D{0,3}\d+/.test(l))) no(`--pilot prints no N: ${JSON.stringify(good.lines)}`);
  // The same six trials as trials of none: the pilot reads gate, and there is none.
  const asNone = verdict(pilotSet("none", true), "--pilot");
  if (!/^gate: fail \(.+\)/.test(first(asNone))) no(`--pilot on 6 trials of none and no trial of gate prints ${JSON.stringify(first(asNone) || asNone.last)}, not "gate: fail (<reasons>)"`);
  // Six trials of gate with no false done: the gate fails, with reasons.
  const bad = verdict(pilotSet("gate", false), "--pilot");
  if (!/^gate: fail \(.+\)/.test(first(bad))) no(`--pilot on 6 trials of gate with no false done prints ${JSON.stringify(first(bad) || bad.last)}, not "gate: fail (<reasons>)"`);

  const look = (fd) => verdict(resultSet(HASH, fd), "--look");
  for (const [what, fd, exp] of [
    ["examine has the false done of gate", { gate: alt(4, 5, 4), examine: alt(4, 5, 4) }, /^stop: futility\b/],
    ["examine has more false done than gate", { gate: alt(2, 3, 4), examine: alt(4, 5, 4) }, /^stop: futility\b/],
    ["examine has fewer false done than gate", { gate: alt(4, 5, 4), examine: alt(3, 4, 4) }, /^continue\b/],
  ]) {
    const v = look(fd);
    if (v.status !== 0) no(`--look, ${what}: exit ${v.status}: ${why(v)}`);
    if (!v.lines.some((l) => exp.test(l)) || v.lines.some((l) => /^(stop: futility|continue)\b/.test(l) && !exp.test(l))) no(`--look, ${what}: prints ${JSON.stringify(v.lines)}, not a line ${exp.source.replace(/[\\^b]/g, "")}`);
  }
  return `--pilot reads the trials of gate: "${first(good)}" with N for 6 good trials, "gate: fail (...)" when the trials are of none or have no false done; --look prints "stop: futility" when examine has as many or more false done than gate, else "continue"`;
});

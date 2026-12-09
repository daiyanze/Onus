// The trials that already have a result of one bench hash: what `run.mjs --skip-done`
// and `proof.mjs` do not run again. Outside bench/lib, so the bench hash does not change.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

/** One trial: runtime, model, suite, checkpoint (the task ID), arm kind, method ref, trial number. */
export const trialKey = ({ runtime, model, suite, checkpoint, kind, ref, trial }) =>
  [runtime, model ?? "", suite ?? "", checkpoint, kind, ref ?? "", trial].join("\t");

/** The keys of the result files under `dir` that have the bench hash `hash`. */
export function doneTrials(dir, hash) {
  const walk = (d) => readdirSync(d).flatMap((n) => {
    const p = join(d, n);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith(".json") ? [p] : [];
  });
  const done = new Set();
  for (const f of existsSync(dir) ? walk(dir) : []) {
    let j;
    try { j = JSON.parse(readFileSync(f, "utf8")); } catch { continue; }
    if (!j?.schema || j.bench !== hash) continue;
    done.add(trialKey({ runtime: j.runtime, model: j.model, suite: j.suite, checkpoint: j.checkpoint, kind: j.method?.arm ?? j.arm, ref: j.method?.ref, trial: j.trial }));
  }
  return done;
}

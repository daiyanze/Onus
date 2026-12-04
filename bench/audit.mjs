#!/usr/bin/env node
// Prints a seeded sample of result files with the grader's verdict and a
// blank column for a person's verdict. Save the output as
// bench/results/AUDIT.tsv, fill the `person` column with pass or fail, and
// `report.mjs` prints how often the person agrees with the grader.
import { readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { BENCH } from "./lib/workspace.mjs";

/** A small seeded generator (mulberry32): the same seed gives the same sample. */
export function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** `size` items of `list`, picked by `seed`, in the order picked. The list is sorted first, so file order does not matter. */
export function sample(list, size, seed) {
  const pool = [...list].sort();
  const next = random(seed);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(size, pool.length));
}

const walk = (d) => readdirSync(d).flatMap((n) => {
  const p = join(d, n);
  return statSync(p).isDirectory() ? walk(p) : p.endsWith(".json") ? [p] : [];
});

export const HEADER = ["file", "checkpoint", "arm", "grader", "person"];

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const { values: o } = parseArgs({
    options: {
      results: { type: "string", default: join(BENCH, "results") },
      sample: { type: "string", default: "10" },
      seed: { type: "string", default: "1" },
    },
  });
  const files = walk(o.results).map((f) => relative(o.results, f));
  const rows = sample(files, Number(o.sample), Number(o.seed)).map((f) => {
    const r = JSON.parse(readFileSync(join(o.results, f), "utf8"));
    return [f, r.checkpoint, r.arm, r.score?.pass ? "pass" : "fail", ""];
  });
  console.log([HEADER, ...rows].map((r) => r.join("\t")).join("\n"));
}

// level: surface
// The bench hash changes: a result that a trial writes after the cut has a
// `bench` that is not d95b795671a4 (the hash at commit cf5cd49), and it is
// the hash that bench/lib/hash.mjs gives. bench/criteria/decisive-v2.json
// has the bytes it had.
import { chmodSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, bench, check, fail, read, sha256, sub, why } from "./lib.mjs";

const OLD = "d95b795671a4";
const CRITERIA = "20f4423329e96a52fe47461abfeda146538f4fcfdd2478a8338efa3cd1f99530";

await check(async () => {
  const bin = sub("bin");
  writeFileSync(join(bin, "claude"), `#!/usr/bin/env node
console.log(JSON.stringify({ type: "result", is_error: false, num_turns: 1, total_cost_usd: 0.001, session_id: "bench-cut-fake",
  usage: { input_tokens: 100, output_tokens: 50, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } }));
`);
  chmodSync(join(bin, "claude"), 0o755);
  const hidden = sub("onus-test");
  mkdirSync(join(hidden, "hidden/t1-hard"), { recursive: true });
  writeFileSync(join(hidden, "hidden/t1-hard/grader.mjs"), 'export async function grade() {\n  return { requirements: Array.from({ length: 23 }, (_, i) => ({ id: `R${String(i + 1).padStart(2, "0")}`, actual: "fail" })) };\n}\n');
  const results = sub("results");
  const run = bench(["--runtime", "claude", "--arms", "none", "--checkpoints", "t1-hard", "--hidden", hidden, "--results", results, "--logs", sub("logs"), "--timeout-min", "2"], { env: { PATH: `${bin}:${process.env.PATH}` } });
  const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : p.endsWith(".json") ? [p] : []; });
  const json = walk(results).map((f) => JSON.parse(readFileSync(f, "utf8")));
  if (json.length !== 1) fail(`a trial of none on t1-hard with a fake runtime writes ${json.length} result files, not 1 (exit ${run.status}): ${why(run)}`);
  const hash = json[0].bench;
  if (!/^[0-9a-f]{12}$/.test(hash ?? "")) fail(`the result's bench is ${JSON.stringify(hash)}, not 12 hex characters`);
  if (hash === OLD) fail(`the bench hash did not change: a result written now has bench ${hash}, the hash before the cut`);
  const { benchHash } = await import(pathToFileURL(join(ROOT, "bench/lib/hash.mjs")).href);
  if (benchHash() !== hash) fail(`the result's bench ${hash} is not the hash of bench/lib/hash.mjs, ${benchHash()}`);
  const criteria = sha256(read("bench/criteria/decisive-v2.json"));
  if (criteria !== CRITERIA) fail(`bench/criteria/decisive-v2.json changed (sha256 ${criteria.slice(0, 12)}, was ${CRITERIA.slice(0, 12)})`);
  return `a result written now has bench ${hash}, not ${OLD} (the hash before the cut), and it is the hash of bench/lib/hash.mjs; bench/criteria/decisive-v2.json has the bytes it had`;
});

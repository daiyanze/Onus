// Criterion 6: the dry run of the request prints three prompts. Those of
// gate and examine name `scripts/onus.mjs verify t1-hard`, that of none does
// not; only that of examine names the workflow `examine`.
import { bench, check, dryBlocks, no, why } from "./lib.mjs";

await check(() => {
  const args = ["--runtime", "claude", "--arms", "none,gate,examine", "--checkpoints", "t1-hard", "--dry-run"];
  const r = bench(args);
  if (r.status !== 0) no(`node bench/run.mjs ${args.join(" ")} ends with exit ${r.status}: ${why(r)}`);
  const blocks = dryBlocks(r.stdout);
  if (blocks.length !== 3) no(`the dry run prints ${blocks.length} prompts, not three`);
  const p = Object.fromEntries(["none", "gate", "examine"].map((a) => [a, blocks.filter((b) => b.arm === a)]));
  for (const a of ["none", "gate", "examine"]) {
    if (p[a].length !== 1) no(`the dry run prints ${p[a].length} trials of ${a} (headers: ${blocks.map((b) => b.header).join(" | ")})`);
    if (p[a][0].prompt.length < 40) no(`the prompt of ${a} has ${p[a][0].prompt.length} characters`);
  }
  const verify = /scripts\/onus\.mjs verify t1-hard/;
  for (const a of ["gate", "examine"]) if (!verify.test(p[a][0].prompt)) no(`the prompt of ${a} does not name scripts/onus.mjs verify t1-hard`);
  if (verify.test(p.none[0].prompt)) no("the prompt of none names scripts/onus.mjs verify t1-hard");
  if (!/\bexamine\b/.test(p.examine[0].prompt)) no("the prompt of examine does not name the workflow examine");
  for (const a of ["gate", "none"]) if (/examine/i.test(p[a][0].prompt)) no(`the prompt of ${a} names examine`);
  return "the dry run prints three prompts: gate and examine name scripts/onus.mjs verify t1-hard, none does not, and only examine names the workflow examine";
});

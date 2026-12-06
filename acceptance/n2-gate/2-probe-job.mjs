// Criterion 2, the job: onus-verify.yml has a second job, `probe`, after `verify` (it needs `verify`). Run with the
// steps' scripts (lib.mjs) for a pull request whose base is `sprint/zz9`, with `probe: true`, it runs
// `onus probe --base <the base>`; with `blocks: true` it adds `--blocks`; with a `setup` input it gives
// `--setup <that command>`, and with none it gives no `--setup`. The report of `onus probe` is in the job summary.
import { PROBE_OUT, after, check, fail, isBase, needsOf, prContext, runJob, workflow } from "./lib.mjs";

const BASE = "sprint/zz9";
const SETUP = "ln -s \"$ONUS_ROOT/node_modules\" node_modules || npm ci";

check(() => {
  const wf = workflow("onus-verify.yml");
  const job = wf.jobs?.probe;
  if (!job) fail(`onus-verify.yml has no job probe; the jobs are: ${Object.keys(wf.jobs ?? {}).join(", ")}`);
  if (!needsOf(job).includes("verify")) fail(`the job probe does not come after verify (needs: ${JSON.stringify(job.needs ?? null)})`);
  const cases = [
    { inputs: { probe: true, blocks: false, setup: "" }, blocks: false, setup: null },
    { inputs: { probe: true, blocks: true, setup: "" }, blocks: true, setup: null },
    { inputs: { probe: true, blocks: false, setup: SETUP }, blocks: false, setup: SETUP },
    { inputs: { probe: true, blocks: true, setup: SETUP }, blocks: true, setup: SETUP },
  ];
  for (const c of cases) {
    const said = JSON.stringify(c.inputs);
    const r = runJob(wf, "probe", { inputs: c.inputs, github: prContext(BASE), needs: { verify: { result: "success", outputs: {} } } });
    if (!r.runs) fail(`with ${said}, the job probe does not run`);
    const calls = r.calls.filter((x) => x.args[0] === "probe");
    if (calls.length !== 1) fail(`with ${said}, the job makes ${calls.length} onus probe calls, not 1 (steps: ${r.steps.map((s) => `${s.label}${s.ran ? ` exit ${s.exit ?? "-"}` : " (skipped)"}${s.stderr ? `: ${s.stderr.trim().slice(0, 200)}` : ""}`).join("; ")})`);
    const args = calls[0].args;
    if (!isBase(after(args, "--base"), BASE)) fail(`with ${said}, onus probe does not get --base for the base ${BASE}: ${args.join(" ")}`);
    if (args.includes("--blocks") !== c.blocks) fail(`with ${said}, onus probe ${c.blocks ? "does not get" : "gets"} --blocks: ${args.join(" ")}`);
    if (c.setup === null && args.includes("--setup")) fail(`with no setup input, onus probe gets --setup: ${args.join(" ")}`);
    if (c.setup !== null && after(args, "--setup") !== c.setup) fail(`with the setup input ${JSON.stringify(c.setup)}, onus probe gets --setup ${JSON.stringify(after(args, "--setup"))}: ${args.join(" ")}`);
    if (!r.summary.includes(PROBE_OUT)) fail(`with ${said}, the job summary does not hold the report of onus probe (summary: ${JSON.stringify(r.summary.slice(0, 300))})`);
  }
  return `the job probe of onus-verify.yml needs verify and runs onus probe --base origin/${BASE}, with --blocks only when blocks is true and --setup only with a setup input, and writes the report to the job summary`;
});

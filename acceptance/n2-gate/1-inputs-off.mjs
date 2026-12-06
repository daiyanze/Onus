// Criterion 2, the inputs: onus-verify.yml has the workflow_call inputs `probe` and `blocks`, each a boolean that is
// false by default. Then the real use: the job `probe` of the workflow, run with the steps' scripts (lib.mjs), does
// not run when the caller gives neither input, and with `probe: true` alone it runs `onus probe` with no `--blocks`.
import { after, callInputs, check, fail, prContext, runJob, workflow } from "./lib.mjs";

check(() => {
  const wf = workflow("onus-verify.yml");
  const inputs = callInputs(wf);
  for (const name of ["probe", "blocks"]) {
    const input = inputs[name];
    if (!input) fail(`onus-verify.yml has no workflow_call input ${name}; the inputs are: ${Object.keys(inputs).join(", ")}`);
    if (input.type !== "boolean") fail(`the input ${name} is of type ${input.type ?? "(none)"}, not boolean`);
    if (input.default !== undefined && input.default !== false && input.default !== "false") fail(`the input ${name} has the default ${JSON.stringify(input.default)}, not false`);
    if (input.required === true) fail(`the input ${name} is required; a caller that does not give it must get false`);
  }
  if (!wf.jobs?.probe) fail("onus-verify.yml has no job probe");
  const none = runJob(wf, "probe", { github: prContext("main"), needs: { verify: { result: "success", outputs: {} } } });
  const probes = none.calls.filter((c) => c.args.includes("probe"));
  if (none.runs || probes.length) fail(`with no input from the caller, the job probe runs (${probes.length} onus probe call(s))`);
  const only = runJob(wf, "probe", { inputs: { probe: true }, github: prContext("main"), needs: { verify: { result: "success", outputs: {} } } });
  const call = only.calls.find((c) => c.args[0] === "probe");
  if (!only.runs || !call) fail(`with probe: true alone, the job probe makes no onus probe call (steps: ${only.steps.map((s) => `${s.label}${s.ran ? "" : " (skipped)"}`).join(", ")})`);
  if (call.args.includes("--blocks")) fail(`with probe: true and no blocks input, onus probe gets --blocks: ${call.args.join(" ")}`);
  return `onus-verify.yml has the boolean inputs probe and blocks, false by default: with neither, the job probe does not run; with probe: true alone it runs onus probe --base ${after(call.args, "--base")} with no --blocks`;
});

// Criterion 2, the gate stays apart, and criterion 1 still holds. Read from the workflow file and run with the
// steps' scripts (lib.mjs); no check can run GitHub Actions, so the statuses themselves are not seen.
// - The job probe has its own time limit (timeout-minutes, a number above 0, on the job or on its onus probe step).
// - The job verify (the status `onus / verify`) does not need probe and reads nothing of it; no job needs probe.
// - When `onus probe` fails (exit 1), the job verify, run for the same pull request, still gives its own result.
// - Criterion 1: the job verify gives its `setup` input to `onus ci` as `--setup`, and runs it first in the checkout
//   where `onus ci` runs.
import { after, check, fail, needsOf, prContext, render, runJob, workflow } from "./lib.mjs";

const SETUP = `echo "{\\"tool\\":\\"setup\\",\\"cwd\\":\\"$PWD\\",\\"args\\":[]}" >> "$FAKE_LOG"`;

check(() => {
  const wf = workflow("onus-verify.yml");
  const probe = wf.jobs?.probe;
  if (!probe) fail("onus-verify.yml has no job probe");
  const verify = wf.jobs?.verify;
  if (!verify) fail("onus-verify.yml has no job verify (the status onus / verify)");
  if (verify.name !== undefined && verify.name !== "verify") fail(`the job verify has the name ${JSON.stringify(verify.name)}, so its status is not onus / verify`);
  const ctx = { inputs: { probe: true, blocks: false, setup: "" }, github: prContext() };
  const limits = [probe["timeout-minutes"], ...(probe.steps ?? []).filter((s) => /onus(\.mjs)?["']?\s+probe\b|\bprobe\b/.test(String(s.run ?? ""))).map((s) => s["timeout-minutes"])]
    .filter((v) => v !== undefined).map((v) => Number(render(v, ctx)));
  if (!limits.some((n) => n > 0)) fail("the job probe has no time limit of its own (timeout-minutes on the job or on its onus probe step)");
  if (needsOf(verify).includes("probe")) fail("the job verify needs probe, so the status onus / verify waits for it");
  const waits = Object.entries(wf.jobs).filter(([n, j]) => n !== "probe" && needsOf(j).includes("probe")).map(([n]) => n);
  if (waits.length) fail(`the job(s) ${waits.join(", ")} need probe`);
  if (/needs\.probe\b|needs\[['"]probe['"]\]/.test(JSON.stringify(verify))) fail("the job verify reads needs.probe");
  const failed = runJob(wf, "probe", { inputs: ctx.inputs, github: prContext(), needs: { verify: { result: "success", outputs: {} } }, exits: { probe: 1 } });
  if (!failed.calls.some((c) => c.args[0] === "probe")) fail("the job probe makes no onus probe call");
  const gate = runJob(wf, "verify", { inputs: { ...ctx.inputs, setup: SETUP }, github: prContext() });
  if (gate.result !== "success") fail(`with onus ci passing, the job verify gives ${gate.result} (steps: ${gate.steps.map((s) => `${s.label}${s.ran ? ` exit ${s.exit ?? "-"}` : " (skipped)"}`).join("; ")})`);
  const ci = gate.calls.findIndex((c) => c.tool === "onus" && c.args[0] === "ci");
  if (ci < 0) fail("the job verify makes no onus ci call");
  if (after(gate.calls[ci].args, "--setup") !== SETUP) fail(`the job verify does not give its setup input to onus ci as --setup: ${gate.calls[ci].args.join(" ")}`);
  const first = gate.calls.findIndex((c) => c.tool === "setup");
  if (first < 0 || first > ci) fail("the job verify does not run the setup before onus ci");
  if (gate.calls[first].cwd !== gate.calls[ci].cwd) fail(`the setup runs in ${gate.calls[first].cwd}, not in the checkout where onus ci runs (${gate.calls[ci].cwd})`);
  return `the job probe has its own time limit (${limits.find((n) => n > 0)} minutes), no job needs it, the job verify does not depend on it, and verify still runs the setup in the checkout first and gives it to onus ci as --setup`;
});

// level: structure
// Criterion 6: the caller of this repository, .github/workflows/onus.yml, still calls onus-verify.yml and does not set
// `probe`. The job `probe` of .github/workflows/onus-verify.yml stays (it needs verify, it runs onus probe), and the
// inputs `probe` and `blocks` stay, boolean and false by default, with `setup` a string.
import { callInputs, check, fail, needsOf, workflow } from "./lib.mjs";

check(() => {
  const caller = workflow("onus.yml");
  const jobs = Object.entries(caller.jobs ?? {}).filter(([, j]) => /(^|\/)\.github\/workflows\/onus-verify\.yml(@|$)/.test(String(j?.uses ?? "")));
  if (!jobs.length) fail("no job of onus.yml uses onus-verify.yml");
  for (const [name, j] of jobs) {
    if (j.with && Object.prototype.hasOwnProperty.call(j.with, "probe")) fail(`the job ${name} of onus.yml sets probe: ${JSON.stringify(j.with.probe)}`);
  }
  const verify = workflow("onus-verify.yml");
  const inputs = callInputs(verify);
  for (const k of ["probe", "blocks"]) {
    if (!inputs[k]) fail(`onus-verify.yml has no input ${k}`);
    if (inputs[k].type !== "boolean" || inputs[k].default !== false) fail(`the input ${k} of onus-verify.yml is not boolean with default false: ${JSON.stringify(inputs[k])}`);
  }
  if (!inputs.setup || inputs.setup.type !== "string") fail("onus-verify.yml has no string input setup");
  const probe = verify.jobs?.probe;
  if (!probe) fail("onus-verify.yml has no job probe");
  if (!needsOf(probe).includes("verify")) fail("the job probe of onus-verify.yml does not need verify");
  if (!(probe.steps ?? []).some((s) => /onus\.mjs"?\s+probe\b/.test(String(s.run ?? "")))) fail("the job probe of onus-verify.yml runs no onus probe");
  return `onus.yml calls onus-verify.yml without probe; onus-verify.yml keeps the job probe (needs verify, runs onus probe) and the inputs probe, blocks (boolean, false) and setup`;
});

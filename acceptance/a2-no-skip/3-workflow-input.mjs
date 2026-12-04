// Done when: onus-verify.yml passes the option through from an input (off by
// default). A text check: the file is read as text, with no YAML parser.
import { check, fail, workflow } from "./lib.mjs";

const indent = (line) => line.search(/\S/);

check(() => {
  const text = workflow("onus-verify.yml") ?? fail(".github/workflows/onus-verify.yml is missing");
  const rows = text.split("\n").filter((l) => l.trim());
  const call = rows.findIndex((l) => /^\s*workflow_call\s*:/.test(l));
  if (call < 0) fail("no workflow_call trigger");
  const jobsAt = rows.findIndex((l) => /^jobs\s*:/.test(l));
  if (jobsAt < 0) fail("no jobs");
  const jobs = rows.slice(jobsAt).join("\n");

  // The inputs of workflow_call: the lines under `inputs:`, deeper than it.
  let at = -1;
  for (let i = call + 1; i < rows.length && indent(rows[i]) > indent(rows[call]); i++) if (/^\s*inputs\s*:/.test(rows[i])) { at = i; break; }
  if (at < 0) fail("workflow_call has no inputs");
  const body = [];
  for (let i = at + 1; i < rows.length && indent(rows[i]) > indent(rows[at]); i++) body.push(rows[i]);
  const level = Math.min(...body.map(indent));
  const inputs = {};
  let name = null;
  for (const line of body) {
    const m = indent(line) === level && /^\s*["']?([\w-]+)["']?\s*:/.exec(line);
    if (m) inputs[name = m[1]] = [];
    else if (name) inputs[name].push(line);
  }
  const names = Object.keys(inputs).filter((n) => /sprint/i.test(n));
  if (!names.length) fail(`no input of workflow_call for the option (a name with "sprint"); the inputs are: ${Object.keys(inputs).join(", ")}`);

  // Off by default: no default (a boolean is then false), or the default false.
  const off = names.filter((n) => {
    const d = inputs[n].map((l) => /^\s*default\s*:\s*(.*?)\s*$/.exec(l)).find(Boolean);
    return !d || /^["']?false["']?$/.test(d[1]);
  });
  if (!off.length) fail(`the input ${names.join(", ")} is not off by default`);

  if (!/onus(\.mjs)?["']?\s+ci\b/.test(jobs)) fail("no step calls onus ci");
  if (!jobs.includes("--require-sprint")) fail(`the job never gives --require-sprint to onus ci (input: ${off.join(", ")})`);
  const used = off.filter((n) => jobs.includes(`inputs.${n}`) || jobs.includes(`inputs['${n}']`) || jobs.includes(`inputs["${n}"]`));
  if (!used.length) fail(`the job does not read the input ${off.join(", ")}, so --require-sprint does not come from it`);

  return `onus-verify.yml has the workflow_call input ${used[0]}, off by default, and its job reads it and gives --require-sprint to onus ci`;
});

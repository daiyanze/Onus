// Done when: onus-verify.yml is a reusable workflow (workflow_call) that calls
// onus ci with --base and --memory, and keeps the memory between runs.
import { check, fail, workflow } from "./lib.mjs";

check(() => {
  const text = workflow("onus-verify.yml") ?? fail(".github/workflows/onus-verify.yml is missing");
  if (!/^\s*workflow_call\s*:?/m.test(text) && !/\[[^\]]*\bworkflow_call\b[^\]]*\]/.test(text)) fail("not a reusable workflow: no workflow_call trigger");
  if (!/^jobs\s*:/m.test(text)) fail("no jobs");
  // The call may go over more than one line: take the run block from `ci` on.
  const at = text.search(/onus(\.mjs)?["']?\s+ci\b/);
  if (at < 0) fail("no step calls onus ci");
  const call = text.slice(at).split(/\n\s*- /)[0];
  for (const option of ["--base", "--memory"]) if (!call.includes(option)) fail(`onus ci is called without ${option}`);
  if (!/uses:\s*["']?actions\/(cache|upload-artifact|download-artifact)/.test(text)) fail("nothing keeps the memory between runs (actions/cache or an artifact)");
  return "onus-verify.yml is a workflow_call workflow that runs onus ci with --base and --memory and keeps the memory with a cache or an artifact";
});

// Done when: onus-verify.yml keeps the memory of onus ci as a workflow
// artifact, not a cache. Before onus ci it reads the artifacts of the earlier
// runs through the GitHub API and takes only those of a pull_request_target
// run; after onus ci it uploads the memory under a name that holds the number
// of the pull request. The token can only read: contents and actions.
import { check, fail, workflow, workflows } from "./lib.mjs";

const FILE = "onus-verify.yml";
// The start of a step: a list item that opens with a key of a step.
const STEP = /\n(?=[ \t]*- (?:name|id|if|uses|run|env|with|shell|working-directory|continue-on-error|timeout-minutes)\s*:)/;
const CI = /onus(\.mjs)?["']?\s+ci\b/;
const UPLOAD = /uses:\s*["']?actions\/upload-artifact\b/;
// Any form of a call that lists or downloads the artifacts of other runs.
const API = /actions\/artifacts|\/artifacts\b|gh\s+run\s+download\b|gh\s+api\b|list\w*Artifacts/i;
const NUMBER = /\$\{\{[^}]*number[^}]*\}\}/i;
const WRITE = /:\s*["']?write(-all)?["']?\s*$/m;

check(() => {
  const text = workflow(FILE) ?? fail(`.github/workflows/${FILE} is missing`);

  if (/actions\/cache\b/.test(text)) fail("the workflow uses actions/cache: a pull_request_target run cannot write the cache");

  const steps = text.split(STEP);
  const ci = steps.findIndex((s) => CI.test(s));
  if (ci < 0) fail("no step calls onus ci");

  // After onus ci: the upload, named with the number of the pull request.
  const upload = steps.findIndex((s) => UPLOAD.test(s));
  if (upload < 0) fail("no step uses actions/upload-artifact to keep the memory");
  if (upload <= ci) fail("actions/upload-artifact comes before the onus ci call, not after it");
  const names = steps[upload].split("\n").filter((l) => /^\s*(- )?name\s*:/.test(l));
  if (!names.some((l) => NUMBER.test(l))) fail("the name of the uploaded artifact does not hold the number of the pull request");

  // Before onus ci: the read of the earlier artifacts, from pull_request_target runs only.
  const at = text.search(CI);
  const before = text.slice(0, at);
  if (!API.test(before)) fail("nothing before the onus ci call reads the artifacts of earlier runs through the GitHub API");
  const read = steps.slice(0, ci + 1).filter((s) => API.test(s.includes("\n") && CI.test(s) ? s.slice(0, s.search(CI)) : s));
  if (!read.some((s) => s.includes("pull_request_target"))) fail("the step that reads the earlier artifacts does not name pull_request_target: an artifact from a workflow of the pull request could be taken");

  // The token: read only, and enough to read the artifacts.
  for (const scope of ["contents", "actions"]) {
    if (!new RegExp(`^\\s*${scope}\\s*:\\s*["']?read["']?\\s*$`, "m").test(text)) fail(`the permissions do not hold "${scope}: read"`);
  }
  if (WRITE.test(text)) fail("a permission ends with write: the job token must stay read only");

  // A caller cannot give the job less than it asks for, and must not give it more.
  for (const name of workflows()) {
    if (name === FILE) continue;
    const caller = workflow(name);
    if (!caller.includes(FILE)) continue;
    if (WRITE.test(caller)) fail(`${name} calls ${FILE} and has a permission that ends with write`);
    if (/^\s*permissions\s*:/m.test(caller) && !/^\s*actions\s*:\s*["']?read["']?\s*$/m.test(caller)) fail(`${name} calls ${FILE} with a permissions block that has no "actions: read": the called job could not read the artifacts`);
  }

  return "onus-verify.yml keeps the memory as an artifact: before onus ci it reads the earlier artifacts through the API and names pull_request_target, after onus ci it uploads the memory under a name with the pull request number, with read-only contents and actions and no actions/cache";
});

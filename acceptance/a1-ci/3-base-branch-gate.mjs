// Done when: the workflow file used is the one on the base branch, so the PR
// cannot change its own gate. A file can show only this much: a caller with
// the trigger that takes workflow files from the base branch, a gate script
// that is not the PR's copy, and a token that cannot write.
import { check, fail, workflow, workflows } from "./lib.mjs";

check(() => {
  const gate = workflow("onus-verify.yml") ?? fail(".github/workflows/onus-verify.yml is missing");
  const callers = workflows().filter((f) => f !== "onus-verify.yml").map((f) => [f, workflow(f)])
    .filter(([, text]) => /uses:\s*["']?\.\/\.github\/workflows\/onus-verify\.yml/.test(text));
  if (!callers.length) fail("no workflow in .github/workflows/ uses ./.github/workflows/onus-verify.yml");
  const [name, caller] = callers.find(([, text]) => /^\s*pull_request_target\s*:|\[[^\]]*\bpull_request_target\b[^\]]*\]|^on:\s*pull_request_target\s*$/m.test(text))
    ?? fail(`the caller (${callers.map(([f]) => f).join(", ")}) is not triggered by pull_request_target, so GitHub would take the workflow from the PR`);
  if (/^\s*pull_request\s*:|\[[^\]]*\bpull_request\b(?!_)[^\]]*\]/m.test(caller)) fail(`${name} also runs on pull_request, where the PR's own workflow file is used`);
  if (!/head[._]sha|head[._]ref|refs\/pull\//i.test(gate)) fail("onus-verify.yml does not check out the PR head");
  const call = gate.split("\n").filter((l) => /onus(\.mjs)?["']?\s+ci\b/.test(l));
  if (!call.length) fail("onus-verify.yml does not call onus ci");
  if (call.some((l) => /(^|[\s"'=])(\.\/)?scripts\/onus\.mjs/.test(l))) fail("onus-verify.yml runs scripts/onus.mjs of the PR head checkout: the PR could change its own gate script");
  const apart = (gate.match(/actions\/checkout@/g) ?? []).length >= 2 && /^\s*path\s*:/m.test(gate);
  if (!apart && !/git\s+(show|worktree|archive)\b/.test(gate)) fail("onus-verify.yml does not take the gate script from a place apart from the PR head (a second checkout with path:, or git show)");
  for (const [file, text] of [["onus-verify.yml", gate], [name, caller]]) {
    if (/:\s*write(-all)?\s*$/m.test(text)) fail(`${file} gives the job a token that can write`);
  }
  if (!/^\s*contents\s*:\s*read\s*$/m.test(gate) && !/^\s*contents\s*:\s*read\s*$/m.test(caller)) fail("no permissions with contents: read: the job that runs the PR's checks must have a read-only token");
  return `${name} calls onus-verify.yml on pull_request_target; the gate script comes from outside the PR head; the token is read only`;
});

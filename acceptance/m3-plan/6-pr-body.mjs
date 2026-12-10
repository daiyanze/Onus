// level: structure
// Criterion: item 3, the words of the writer and the lead: the writer puts the
// page of the request first in the PR body; the lead puts the page of the
// sprint first in the sprint PR.
import { fail, find, ok, part, sections } from "./lib.mjs";

const r = find(sections(part()), [
  ["the writer", /\bwriter\b/i],
  ["the lead", /\blead\b/i],
  ["first", /\bfirst\b|\btop\b|\bstarts?\b/i],
  ["the PR body", /\bPR body\b|\bbody of the PR\b|\bpull request body\b/i],
  ["the sprint PR", /\bsprint(['’]s)? PR\b|\bPR of the sprint\b|\bsprint pull request\b/i],
]);
if (r.missing.length) fail(`no item of revision 13 says where the writer and the lead put the page; it lacks: ${r.missing.join("; ")}`);
ok("Revision 13 says the writer puts the request's page first in the PR body and the lead puts the sprint's page first in the sprint PR.");

// Criterion (point 1): the lead does the branch, the workflow, starts the
// author, runs `onus lock`, starts the writer, runs `onus verify`, merges and
// replies. The writer builds, runs `onus verify` until it passes, opens the
// PR, and reports 3 lines at most: the last line of `onus verify`, the PR
// link, the count of choices.
import { fail, find, items, blocks, leadWriter, ok } from "./lib.mjs";

const part = leadWriter();
const units = [...items(part), ...blocks(part)];
const lead = find(units, [
  ["the lead", /\blead\b/i],
  ["branch", /\bbranch/i],
  ["workflow", /\bworkflow/i],
  ["starts the author", /\bauthor\b/i],
  ["`onus lock`", /onus lock/],
  ["starts the writer", /\bwriter\b/i],
  ["`onus verify`", /onus verify/],
  ["merges", /\bmerge/i],
  ["replies", /\brepl(y|ies)\b/i],
]);
if (lead.missing.length) fail(`no part of "The lead and the writer" gives the lead's work; it lacks: ${lead.missing.join("; ")}`);
const writer = find(items(part).filter((u) => !/\blead\b[^.|]*\bmerge/i.test(u)).concat(blocks(part)), [
  ["the writer", /\bwriter\b/i],
  ["builds", /\bbuild/i],
  ["`onus verify` until it passes", /onus verify[^.]*\b(until|pass)/i],
  ["opens the PR", /\b(open|opens)\b[^.]*\bPR\b|\bPR\b[^.]*\bopen/i],
  ["3 lines at most", /\b(3|three)\b[^.]*\blines?\b/i],
  ["the last line of `onus verify`", /\blast line\b|\bresult line\b/i],
  ["the PR link", /\b(link|URL)\b/i],
  ["the count of choices", /\b(count|number)\b[^.]*\bchoices?\b/i],
]);
if (writer.missing.length) fail(`no part of "The lead and the writer" gives the writer's work and report; it lacks: ${writer.missing.join("; ")}`);
ok("revision 9 gives the lead's work (branch to reply) and the writer's work, with a report of 3 lines: last line of `onus verify`, PR link, count of choices");

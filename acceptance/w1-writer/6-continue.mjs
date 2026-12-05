// Criterion (point 5): when `onus verify` does not pass, the lead continues the
// same writer where the runtime can, and gives it the result line and the
// path of the evidence file. When the writer was interrupted, or for a new
// request, the lead starts a new writer. Read in the steps of SKILL.md.
import { SKILL, fail, find, items, leadSteps, ok, writerSteps } from "./lib.mjs";

writerSteps();
const units = items(leadSteps().text);
const again = find(units, [
  ["onus verify does not pass", /\b(not|n't) pass|\bfails?\b|\bfailed\b/i],
  ["continue the same writer", /\b(continu|resum)\w*\b[^.]*\bwriter\b|\bsame writer\b/i],
  ["where the runtime can", /\bruntime\b|\bwhere\b[^.]*\bcan\b|\bwhen\b[^.]*\bcan\b|\bif\b[^.]*\bcan\b/i],
  ["the result line", /\b(result|last) line\b/i],
  ["the path of the evidence file", /\bevidence\b/i],
]);
if (again.missing.length) fail(`no step of ${SKILL} says to continue the same writer when onus verify does not pass; the closest lacks: ${again.missing.join("; ")}`);
const fresh = find(units, [
  ["the writer was interrupted", /\binterrupt/i],
  ["a new request", /\bnew request\b/i],
  ["a new writer", /\b(new|fresh|another)\s+writer\b|\bstart\w*\b[^.]*\b(new|fresh|another)\s+(one|writer)\b/i],
]);
if (fresh.missing.length) fail(`no step of ${SKILL} says to start a new writer when it was interrupted or for a new request; the closest lacks: ${fresh.missing.join("; ")}`);
ok(`${SKILL} continues the same writer with the result line and the evidence path when onus verify does not pass, and starts a new writer when it was interrupted or for a new request`);

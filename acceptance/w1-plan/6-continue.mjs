// Criterion (point 5): when `onus verify` does not pass, the lead continues
// the same writer where the runtime can, and gives it the result line and the
// path of the evidence file. When the writer was interrupted, or for a new
// request: a new writer.
import { blocks, fail, find, leadWriter, ok } from "./lib.mjs";

const units = blocks(leadWriter());
const same = find(units, [
  ["`onus verify` does not pass", /onus verify[^.]*\b(not|fail)/i],
  ["continue the same writer", /\b(continue|resume)s?\b[^.]*\bsame writer\b|\bsame writer\b[^.]*\b(continue|resume)/i],
  ["where the runtime can", /\bruntime\b/i],
  ["the result line", /\bresult line\b/i],
  ["the path of the evidence file", /\bevidence\b/i],
]);
if (same.missing.length) fail(`no paragraph says what the lead does when \`onus verify\` does not pass; it lacks: ${same.missing.join("; ")}`);
const fresh = find(units, [
  ["interrupted", /\binterrupt/i],
  ["a new request", /\bnew request\b/i],
  ["a new writer", /\bnew writer\b/i],
]);
if (fresh.missing.length) fail(`no paragraph says when a new writer starts; it lacks: ${fresh.missing.join("; ")}`);
ok("revision 9 says: verify fails -> continue the same writer with the result line and evidence path; interrupted or new request -> new writer");

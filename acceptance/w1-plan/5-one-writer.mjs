// Criterion (point 4): one writer at a time.
import { fail, leadWriter, ok } from "./lib.mjs";

const text = leadWriter().replace(/\s+/g, " ");
if (!/\b(one|a single|only one)\s+writer\b[^.]*\b(at a time|at once)\b|\bno (second|other) writer\b|\bnever two writers\b/i.test(text))
  fail(`"The lead and the writer" does not say: one writer at a time`);
ok("revision 9 says: one writer at a time");

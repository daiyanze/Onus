// Criterion 6, first half: the Do not part lists the parts of the source
// that are not taken, each with its reason: at least 2 list items, and each
// item holds more than the thing not taken (a second sentence, or a clause
// after a colon, a semicolon or a word such as "because").
import { FILE, approach, check, fail, items } from "./lib.mjs";

const reason = (item) => /[.!?]\s+\S/.test(item.replace(/[.!?]\s*$/, "")) || /[:;]\s+\S|\s[—–-]\s+\S|\b(because|since|so that|so|as|for)\b/i.test(item.replace(/^\s*do not\b/i, ""));

check(() => {
  const list = items(approach("Do not").parts["Do not"], /^\s*[-*]\s+/);
  if (list.length < 2) fail(`the Do not part of ${FILE} has ${list.length} list items; wanted the parts of the source that are not taken, 2 at least`);
  const bare = list.filter((item) => item.split(/\s+/).length < 8 || !reason(item));
  if (bare.length) fail(`${bare.length} of the ${list.length} items of the Do not part of ${FILE} give no reason: "${bare[0]}"`);
  return `the Do not part of ${FILE} has ${list.length} list items, each with the thing not taken and a reason`;
});

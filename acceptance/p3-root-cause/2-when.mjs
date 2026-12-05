// Criterion 2: the `When` part of root-cause.md says the case: a defect
// whose cause is not known. The part names a defect (or a bug) and says
// that its cause is not known. It is short: 4 lines of text at most, so
// that it fits one index line. The words between are the writer's.
import { FILE, approach, check, fail, flat } from "./lib.mjs";

check(() => {
  const when = approach().parts.When;
  const body = flat(when);
  const rows = when.split("\n").filter((r) => r.trim()).length;
  if (rows > 4) fail(`the When part of ${FILE} has ${rows} lines of text; 4 at most`);
  if (!/\b(defect|bug)s?\b/.test(body)) fail(`the When part of ${FILE} names no defect: "${body}"`);
  if (!/\bcauses?\b/.test(body)) fail(`the When part of ${FILE} does not name the cause: "${body}"`);
  if (!/\b(not|un)\s?-?known\b|\bno known cause\b|\bnot (yet )?(found|clear)\b|\bno one knows\b/.test(body)) fail(`the When part of ${FILE} does not say that the cause is not known: "${body}"`);
  return `the When part of ${FILE} says: "${when.trim().replace(/\s+/g, " ")}" (a defect, and its cause is not known)`;
});

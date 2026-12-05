// Criterion 2: `When`: the structure changes, the behaviour must not. A
// text check (see COVERAGE.md): the `When` part of the shipped file names
// the structure and the behaviour, and says "not" (or "same", "unchanged",
// "no") of the behaviour's change. Which other words the writer chooses is
// not compared.
import { FILE, check, fail, flat, part, shipped } from "./lib.mjs";

check(() => {
  const when = flat(part(shipped(), "When"));
  if (!when) fail(`the When part of ${FILE} is empty`);
  if (!/structur|shape/i.test(when)) fail(`When does not name the structure: "${when}"`);
  if (!/behaviou?r/i.test(when)) fail(`When does not name the behaviour: "${when}"`);
  if (!/\bnot\b|n't\b|\bno\b|\bsame\b|\bunchanged\b|\bstays?\b|\bkeeps?\b|\bkept\b/i.test(when)) fail(`When does not say that the behaviour must not change: "${when}"`);
  return `the When part of ${FILE} says: "${when}"`;
});

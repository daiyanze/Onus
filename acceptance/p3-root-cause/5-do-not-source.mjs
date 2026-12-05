// Criterion 5: the `Do not` part of root-cause.md is a list of the parts of
// the source that are not taken: 2 items at least, each with its reason
// (text after the first clause of the item). The `Source` part names
// pstack `bug-fix`, the repository `cursor/plugins` and the commit
// `a0ddd1a`, and says that only the order of the steps is taken.
import { FILE, approach, check, fail, flat, items } from "./lib.mjs";

/** The words of an item after its first clause: the reason. A clause ends at `.`, `:`, `;`, a dash, or `because`/`since`/`so that`. */
const reason = (item) => {
  const m = /[.:;]\s+|\s[-–—]\s|,?\s\b(because|since|so that|so|as)\b\s/.exec(item);
  return m ? item.slice(m.index + m[0].length).replace(/[.\s]+$/, "") : "";
};

check(() => {
  const got = approach().parts;
  const donts = items(got["Do not"]);
  if (donts.length < 2) fail(`the Do not part of ${FILE} has ${donts.length} list items; wanted 2 at least (the parts of the source that are not taken)`);
  for (const item of donts) {
    const words = reason(item).split(/\s+/).filter(Boolean).length;
    if (words < 3) fail(`a Do not item of ${FILE} has no reason after its first clause: "${item}"`);
  }
  const source = flat(got.Source);
  for (const [what, re] of [["pstack", /\bpstack\b/], ["the playbook bug-fix", /(^|[^\w-])bug-fix([^\w-]|$)/], ["the repository cursor/plugins", /\bcursor\/plugins\b/], ["the commit a0ddd1a", /\ba0ddd1a\b/]]) {
    if (!re.test(source)) fail(`the Source part of ${FILE} does not name ${what}: "${source}"`);
  }
  if (!/\border\b[^.;]*\bsteps\b/.test(source) || !/\b(only|alone|no more|nothing else)\b|\bno text\b/.test(source)) fail(`the Source part of ${FILE} does not say that only the order of the steps is taken: "${source}"`);
  return `the Do not part of ${FILE} has ${donts.length} items, each with a reason; the Source part names pstack bug-fix (cursor/plugins at a0ddd1a) and says that only the order of the steps is taken`;
});

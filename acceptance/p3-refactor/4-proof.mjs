// Criterion 4: `Proof`: behaviour checks that pass at the plan commit and
// at the head; one structure check, the reason for the refactor, that
// fails at the plan commit; the project's test count does not fall. The
// file says that this is the one case where a check does not fail first.
// A text check (see COVERAGE.md): one item of the `Proof` part holds the
// behaviour, "pass", the plan commit and the head; one holds the
// structure, "fail" and the plan commit; one holds the tests with a count
// that does not fall; and one sentence of the file holds "one" or "only"
// with a check that does not fail.
import { FILE, check, fail, items, part, sentences, shipped } from "./lib.mjs";

const WANT = [
  ["behaviour checks that pass at the plan commit and at the head", (s) => /behaviou?r/i.test(s) && /\bpass/i.test(s) && /\bplan commit\b/i.test(s) && /\bhead\b/i.test(s)],
  ["one structure check that fails at the plan commit", (s) => /structur/i.test(s) && /\bfail/i.test(s) && /\bplan commit\b/i.test(s)],
  ["the project's test count does not fall", (s) => /\btests?\b/i.test(s) && /\b(count|number|fewer|less|as many)\b/i.test(s) && /\b(not|no|never)\b|n't\b/i.test(s)],
];

check(() => {
  const text = shipped();
  const body = part(text, "Proof");
  const units = items(body).length ? items(body) : sentences(body);
  const found = WANT.map(([name, fits]) => units.find(fits) ?? fail(`no item of Proof says "${name}": Proof has ${units.map((u) => `"${u}"`).join(" | ") || "nothing"}`));
  const one = sentences(text).find((s) => /\b(one|only|single|sole)\b/i.test(s) && /\bfail/i.test(s) && (/\b(not|no|never)\b|n't\b|\bwithout\b/i.test(s)));
  if (!one) fail(`no sentence of ${FILE} says that this is the one case where a check does not fail first`);
  return `the Proof of ${FILE} names behaviour checks that pass at the plan commit and at the head, a structure check that fails at the plan commit, and a test count that does not fall (${found.length} items); the file says: "${one.slice(0, 120)}"`;
});

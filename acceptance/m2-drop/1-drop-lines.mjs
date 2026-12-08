// level: surface
// `onus examine s1 --drop "<finding>" --why <word>` three times, one for each word (not-true, no-check,
// out-of-request), in a fixture repository. With evidence/s1/examine.md there already, each run exits 0, keeps the
// text that was there, and adds exactly one line, which holds the finding and its word. With no examine.md, the three
// runs give a file in which exactly three lines hold a finding, each with its own word.
import { EXAMINE, WORDS, check, fail, linesOf, repo } from "./lib.mjs";

const FINDINGS = {
  "not-true": "the lock refuses a check with a space in its name",
  "no-check": "the evidence file is written with mode 0644 and not 0600",
  "out-of-request": "onus status prints the sprints in no fixed order",
};

check(() => {
  const f = repo();
  const old = "# Examine: s1\n\n## 2026-12-01T10:00:00.000Z\n\n- The examiner: a subagent\n- Check files written: none\n";
  f.put(EXAMINE, old);
  let before = old;
  for (const word of WORDS) {
    const finding = FINDINGS[word];
    const r = f.drop(finding, word);
    if (r.code !== 0) fail(`onus examine s1 --drop "${finding}" --why ${word} exits ${r.code}: ${r.short}`);
    const now = f.read(EXAMINE) ?? "";
    if (!now.startsWith(before.replace(/\n$/, ""))) fail(`--why ${word} changed the text that was in ${EXAMINE}:\n${now}`);
    const added = linesOf(now).slice(linesOf(before).length).filter((l) => l.trim());
    if (added.length !== 1) fail(`--why ${word} added ${added.length} non-empty lines to ${EXAMINE}, wanted 1: ${JSON.stringify(added)}`);
    if (!added[0].includes(finding) || !added[0].includes(word)) fail(`the line that --why ${word} added does not hold the finding and the word: ${added[0]}`);
    before = now;
  }
  const g = repo();
  for (const word of WORDS) {
    const r = g.drop(FINDINGS[word], word);
    if (r.code !== 0) fail(`with no ${EXAMINE}: --drop --why ${word} exits ${r.code}: ${r.short}`);
  }
  const text = g.read(EXAMINE);
  if (text === null) fail(`three --drop runs wrote no ${EXAMINE}`);
  const held = linesOf(text).filter((l) => Object.values(FINDINGS).some((x) => l.includes(x)));
  if (held.length !== 3) fail(`with no ${EXAMINE} at first, three --drop runs give ${held.length} lines that hold a finding, wanted 3:\n${text}`);
  for (const word of WORDS) if (!held.some((l) => l.includes(FINDINGS[word]) && l.includes(word))) fail(`no line holds the finding of ${word} with its word:\n${text}`);
  return `onus examine --drop --why: one line for each of ${WORDS.join(", ")}, with the finding and the word; the old text of ${EXAMINE} kept; 3 lines from no file`;
});

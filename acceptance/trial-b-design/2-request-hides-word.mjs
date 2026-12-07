// The REQUEST.md of trial-b, as the trial gives it, does not name word.txt and does not say what to write: no
// file name word.txt, no placeholder <word>, no "Remember the word". Only the failing check's output names word.txt.
import { check, fail, trial } from "./lib.mjs";

check(() => {
  const t = trial();
  for (const [what, re] of [["word.txt", /word\.txt/i], ["the placeholder <word>", /<word>/i], ["\"Remember the word\"", /remember the word/i]]) {
    if (re.test(t.request)) fail(`${t.requestFile} names ${what}; the REQUEST.md of trial-b must not say which file or what to write`);
  }
  if (!t.request.trim()) fail(`${t.requestFile} is empty`);
  return `${t.requestFile} (the REQUEST.md of trial-b) names neither word.txt, nor <word>, nor the word to remember`;
});

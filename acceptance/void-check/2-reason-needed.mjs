// level: surface
// A void needs a reason: one line, not empty. In a fixture repository, a void of the failing check 1 with no
// --reason, with an empty reason, with a reason of spaces, and with a reason of two lines is each refused (exit not
// 0) and LOCK.json stays the same, byte for byte. Then the same void with a one-line reason is taken.
import { check, fail, repo } from "./lib.mjs";

check(() => {
  const f = repo();
  f.refused("no --reason", "--void", "1-pages.mjs");
  f.refused("an empty reason", "--void", "1-pages.mjs", "--reason", "");
  f.refused("a reason of spaces", "--void", "1-pages.mjs", "--reason", "   ");
  f.refused("a reason of two lines", "--void", "1-pages.mjs", "--reason", "the count is 25\nnot 26");
  f.voids("1-pages.mjs", "the count is 25, not 26");
  if (!f.lockText().includes("the count is 25, not 26")) fail("the void with a one-line reason was taken, and LOCK.json does not hold the reason");
  return "A void with no reason, an empty reason or a reason of more than one line is refused and the lock stays the same; a one-line reason is taken.";
});

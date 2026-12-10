// level: surface
// Only a locked check that fails now can be voided. In a fixture repository: a void of check 2, which passes at the
// head, is refused; a void of a file that is not a locked check is refused; the void of the failing check 1 is
// taken; a second void of check 1 is refused. Each refusal leaves LOCK.json the same, byte for byte.
import { check, repo } from "./lib.mjs";

check(() => {
  const f = repo();
  f.refused("a check that passes now", "--void", "2-hello.mjs", "--reason", "it is wrong");
  f.put("acceptance/s1/9-other.mjs", "// level: surface\nprocess.exit(1);\n");
  f.refused("a file that is not a locked check", "--void", "9-other.mjs", "--reason", "it is wrong");
  f.voids("1-pages.mjs", "26 was the old off-by-one");
  f.refused("a check that is voided already", "--void", "1-pages.mjs", "--reason", "again");
  return "Only a locked check that fails now can be voided: a passing check, an unlocked file and a voided check are refused, and the lock stays the same.";
});

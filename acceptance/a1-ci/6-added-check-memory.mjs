// Interface: a check added later with `onus lock --add` does not change the
// identity that the memory holds.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { BYE, check, fail, honest, tmp, want } from "./lib.mjs";

check(() => {
  const f = honest();
  f.git("checkout", "-q", "-b", "more");
  f.put("acceptance/s1/2-bye.sh", BYE);
  const add = f.onus("lock", "s1", "--add", "2-bye.sh");
  if (add.code !== 0) return f.today(0, "lock", "s1", "--add", "2-bye.sh");
  f.commit("add a check", "acceptance");
  f.put("app.txt", "hello bye\n");
  f.commit("more work");
  f.prove("s1", "--base", "main");
  const memory = tmp();
  want(f.ci("work", "--base", "main", "--memory", memory), 0, "pass", "the first run");
  const first = readFileSync(join(memory, "s1"), "utf8");
  want(f.ci("more", "--base", "main", "--memory", memory), 0, "pass", "the run after onus lock --add");
  if (readFileSync(join(memory, "s1"), "utf8") !== first) fail("the memory changed after onus lock --add");
  return "onus ci --memory still passes, with the same identity, after a check was added with onus lock --add";
});

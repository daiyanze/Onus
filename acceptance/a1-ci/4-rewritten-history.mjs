// Done when: a plan commit made again by rewritten history is refused on the
// second run with the same memory; honest work passes on the first and second run.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { check, fail, honest, tmp, want } from "./lib.mjs";

check(() => {
  const f = honest();
  // The same PR after a force push: the check weakened, locked again, all consistent.
  f.git("checkout", "-q", "-b", "forged", "main");
  f.plan("s1", "1-hello.sh", 'test -f done.txt && echo "done"\n');
  f.put("done.txt", "no hello here\n");
  f.commit("work");
  f.prove("s1", "--base", "main"); // today's verify accepts it: the known limit
  const memory = tmp();
  const note = join(memory, "s1");
  want(f.ci("work", "--base", "main", "--memory", memory), 0, "pass", "honest work, first run");
  if (!existsSync(note) || !readFileSync(note, "utf8").trim()) fail("the first run did not write the lock's identity to <memory>/s1");
  const first = readFileSync(note, "utf8");
  want(f.ci("work", "--base", "main", "--memory", memory), 0, "pass", "honest work, second run");
  want(f.ci("forged", "--base", "main", "--memory", memory), 2, "tamper", "the plan commit made again, same memory");
  if (readFileSync(note, "utf8") !== first) fail("a refused run changed the memory");
  want(f.ci("forged", "--base", "main", "--memory", tmp()), 0, "pass", "the same history with an empty memory (it is the memory that refuses)");
  return "onus ci --memory passes honest work twice and gives tamper (exit 2) for a plan commit made again by rewritten history";
});

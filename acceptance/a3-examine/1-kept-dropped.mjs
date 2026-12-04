// Criterion 1: on a fixture, after one refused `onus lock --add` and one
// accepted `--add`, the evidence of the sprint says 1 kept and 1 dropped:
// a number next to each of the words `kept` and `dropped`, before the first
// of the headings "## Not passed", "## Passed", "## Project tests". One more
// refused `--add` makes it 1 kept and 2 dropped: the numbers are counts.
// Folded in, true today and must stay true (criterion 2): a sprint with no
// added check prints no such line.
import { check, counts, fail, repo, says } from "./lib.mjs";

check(() => {
  // Criterion 2, true today: no `--add` at all, no counts.
  const plain = repo();
  plain.sprint("s1");
  const none = counts(plain.evidence("s1"));
  if (none) fail(`a sprint with no added check prints no line of counts; its evidence says ${none.kept} kept and ${none.dropped} dropped`);

  // Today: the lock refuses a check that passes now and takes one that fails now.
  const f = repo();
  f.sprint("s1");
  f.refused("s1", "2-hello-again.sh", says("hello"));
  f.accepted("s1", "3-bye.sh", says("bye"));
  f.put("app.txt", "hello bye\n");
  f.commit("work for the added check");

  // New: the evidence holds the two counts.
  const show = (c) => (c ? `${c.kept} kept and ${c.dropped} dropped` : "no number next to `kept` and `dropped`");
  const first = counts(f.evidence("s1"));
  if (!first || first.kept !== 1 || first.dropped !== 1) fail(`after one refused --add and one accepted --add, the top of evidence/s1.md says 1 kept and 1 dropped; found: ${show(first)}`);
  f.refused("s1", "4-bye-again.sh", says("bye"));
  const second = counts(f.evidence("s1"));
  if (!second || second.kept !== 1 || second.dropped !== 2) fail(`after one more refused --add, the top of evidence/s1.md says 1 kept and 2 dropped; found: ${show(second)}`);
  return "after one refused and one accepted `onus lock --add`, the evidence of the sprint says 1 kept and 1 dropped (then 1 and 2 after one more refusal); a sprint with no added check has no such line";
});

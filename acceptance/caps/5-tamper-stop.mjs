// The Stop hook lets the session stop (exit 0) when the last two runs of the sprint were tamper, with one stderr line that says to
// stop and report; one tamper run, or a tamper run after a fail run, still keeps the session (exit 2).
import { fail, hook, lockSprint, withRepo } from "./repo.mjs";

withRepo("onus/x1", (r) => {
  lockSprint(r, "x1", ["--max-runs", "40"]);
  r.commit("plan: x1");
  const check = "acceptance/x1/2-world.sh", locked = r.get(check);
  r.put(check, 'echo "app.txt says world"\n');
  const one = hook(r);
  if (one.code !== 2 || !/tamper/.test(one.err)) fail(`one tamper run does not keep the session (exit ${one.code})\n${one.err}`);
  if (hook(r).code !== 2) fail("a repeat of the same state (no new run) lets the session stop");
  r.put(check, locked);
  r.put("app.txt", "hello\n");
  if (hook(r).code !== 2) fail("a fail run lets the session stop");
  r.put(check, 'echo "app.txt says world"\n');
  if (hook(r).code !== 2) fail("a tamper run after a fail run lets the session stop");
  r.put("app.txt", "hello, more\n");
  const two = hook(r);
  const lines = two.err.trim().split("\n");
  if (two.code !== 0) fail(`two tamper runs in a row do not let the session stop (exit ${two.code})\n${two.err}`);
  if (lines.length !== 1 || !/\bstop\b/i.test(lines[0]) || !/\breport\b/i.test(lines[0])) fail(`after two tamper runs stderr is not one line that says stop and report:\n${two.err}`);
});

console.log("After two tamper runs in a row, the Stop hook lets the session stop with one line: stop and report.");

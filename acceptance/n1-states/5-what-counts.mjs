// What makes a new state: an untracked file does; an ignored file and a file in evidence/ do not.
import { check, fail, planned } from "./lib.mjs";

check(() => {
  const f = planned();
  f.put(".gitignore", "*.tmp\n");
  f.commit("ignore");
  f.verify();
  const n = () => f.log().length;
  const start = n();
  f.put("junk.tmp", "ignored\n");
  f.verify();
  const afterIgnored = n();
  f.put("evidence/old.md", "old evidence\n");
  f.onus("verify", "s1");
  const afterEvidence = n();
  f.put("notes.txt", "untracked, not ignored\n");
  f.verify();
  const afterUntracked = n();
  const states = f.log().map((l) => l.state);
  if (start !== 1 || afterIgnored !== 1 || afterEvidence !== 1 || afterUntracked !== 2 || !states[1] || states[0] === states[1]) fail(`wanted log lines 1, 1 (ignored file), 1 (evidence/), 2 (untracked file, a new state); got ${start}, ${afterIgnored}, ${afterEvidence}, ${afterUntracked}, states ${JSON.stringify(states)}`);
  return `an ignored file and a file in evidence/ keep the state (no new line); an untracked file makes a new state (a new line)`;
});

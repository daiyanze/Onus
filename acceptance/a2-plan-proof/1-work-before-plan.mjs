// Criterion 1: a sprint whose work was committed before its plan commit, so
// that a check passes at the plan commit, is tamper in `onus ci`. The gate
// proves it with no base: the work may be in the base branch already.
import { HELLO, check, held, repo, want, wantLine } from "./lib.mjs";

check(() => {
  // Held before the work: an honest sprint passes.
  const honest = repo();
  honest.plan("s1", "1-hello.sh", HELLO);
  honest.put("app.txt", "hello\n");
  honest.commit("work");
  honest.prove("s1");
  held(honest.ci("work"), 0, "pass", "an honest sprint, planned before its work");

  // Held before the work, by `verify --base`: the work is on the branch, before the plan commit.
  const early = repo();
  early.draft("s1", "1-hello.sh", HELLO);
  early.put("app.txt", "hello\n");
  early.commit("work", "app.txt");
  early.planCommit("s1");
  early.prove("s1");
  const onBranch = early.ci("work");
  held(onBranch, 2, "tamper", "work on the branch before the plan commit");

  // New: the work is in the base branch before the plan commit, so no diff from the base shows it.
  const based = repo();
  based.draft("s1", "1-hello.sh", HELLO);
  based.git("checkout", "-q", "main");
  based.put("app.txt", "hello\n");
  based.commit("work", "app.txt");
  based.git("checkout", "-q", "work");
  based.git("merge", "-q", "--ff-only", "main");
  based.planCommit("s1");
  based.prove("s1");
  const inBase = based.ci("work");
  want(inBase, 2, "tamper", "work in the base branch before the plan commit, so the check passes at the plan commit");
  wantLine(inBase, "s1", "tamper", "work in the base branch before the plan commit");
  wantLine(onBranch, "s1", "tamper", "work on the branch before the plan commit");
  return "onus ci gives tamper (exit 2) for a sprint whose check passes at its plan commit, with the work on the branch or in the base already; an honest sprint passes";
});

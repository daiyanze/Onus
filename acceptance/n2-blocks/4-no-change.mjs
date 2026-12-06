// Real surface: `onus probe --blocks` changes no result and no file of the repository. Before and after: the same
// HEAD, refs, status, worktrees, onus log and each file of the work tree (the lines go back); the evidence is the
// same; `onus verify s1` still passes. The probe gave its blocks report.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { BOUND, FREE, FREE_PARAGRAPHS, blocksRepo, check, fail, snapshot, wantBlocks } from "./lib.mjs";

check(() => {
  const f = blocksRepo();
  const evidence = readFileSync(join(f.root, "evidence", "s1.md"), "utf8");
  const before = snapshot(f);
  wantBlocks(f.probe({}, "s1", "--blocks"), FREE, BOUND, FREE_PARAGRAPHS, "onus probe s1 --blocks");
  if (snapshot(f) !== before) fail(`the probe changed the repository: status now ${JSON.stringify(f.git("status", "--porcelain", "-uall"))}, worktrees ${JSON.stringify(f.git("worktree", "list"))}`);
  if (readFileSync(join(f.root, "evidence", "s1.md"), "utf8") !== evidence) fail("the probe changed evidence/s1.md");
  const v = f.run({}, "verify", "s1", "--base", "main");
  if (v.code !== 0) fail(`after the probe, onus verify s1 gave exit ${v.code}: ${v.short}`);
  return "onus probe --blocks left HEAD, refs, status, worktrees, the onus log and each file as they were; verify still passes";
});

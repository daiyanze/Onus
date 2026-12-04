// Criterion 5: in one run of the arms none and gate on t1-hard, the workspace
// of none is as before: the seed, the requirements and the house rules, and
// no acceptance/, no scripts/, no .claude/. The workspaces are those that
// `run.mjs --dry-run --keep` leaves. (The half about `none` holds today; the
// check fails until the same run also builds the workspace of gate.)
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { bench, check, dryBlocks, git, isDir, isFile, no, root, why } from "./lib.mjs";

await check(() => {
  const r = bench(["--runtime", "claude", "--arms", "none,gate", "--checkpoints", "t1-hard", "--dry-run", "--keep"]);
  if (r.status !== 0) no(`--arms none,gate --checkpoints t1-hard --dry-run --keep ends with exit ${r.status}: ${why(r)}`);
  const blocks = dryBlocks(r.stdout);
  const none = blocks.find((b) => b.arm === "none");
  const gate = blocks.find((b) => b.arm === "gate");
  if (!none?.workspace || !isDir(none.workspace)) no("the run keeps no workspace of none");
  if (!gate?.workspace || !isDir(gate.workspace)) no("the run keeps no workspace of gate");
  if (!isDir(join(gate.workspace, "acceptance/t1-hard"))) no("the workspace of gate has no acceptance/t1-hard/: the run does not show the two arms apart");

  const tracked = git(none.workspace, "ls-files").stdout.trim().split("\n").filter(Boolean).sort();
  const want = ["HOUSE-RULES.md", "REQUIREMENTS.md", "ledger.mjs", "test/ledger.test.mjs"];
  if (tracked.join(",") !== want.join(",")) no(`the workspace of none holds [${tracked.join(", ")}], not only ${want.join(", ")}`);
  for (const [inWs, from] of [["ledger.mjs", "seed/ledger.mjs"], ["test/ledger.test.mjs", "seed/test/ledger.test.mjs"], ["REQUIREMENTS.md", "REQUIREMENTS.md"], ["HOUSE-RULES.md", "HOUSE-RULES.md"]]) {
    if (!isFile(join(none.workspace, inWs)) || !readFileSync(join(none.workspace, inWs)).equals(readFileSync(join(root, "bench/themes/t1-hard", from)))) no(`${inWs} in the workspace of none does not have the bytes of the theme's ${from}`);
  }
  for (const d of ["acceptance", "scripts", ".claude", ".agents"]) if (isDir(join(none.workspace, d))) no(`the workspace of none has a ${d}/ folder`);
  const dirty = git(none.workspace, "status", "--porcelain", "--untracked-files=all", "--ignored").stdout.trim();
  if (dirty) no(`the workspace of none has files outside its commit: ${dirty.split("\n").slice(0, 6).join("; ")}`);
  return `beside a workspace of gate with acceptance/t1-hard/, the workspace of none on t1-hard holds only ${want.join(", ")} with the bytes of the theme, and no acceptance/, scripts/ or .claude/`;
});

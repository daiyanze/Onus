// Criterion 3: a second `onus verify` with no new work leaves `git status`
// clean after the evidence commit. The order: work commit; verify;
// `git add -A` and commit; verify again; `git status --porcelain` is empty.
// This holds today for a check with no picture, so the check here saves one.
import { SHOT, check, fail, repo, wantSaved } from "./lib.mjs";

check(() => {
  const r = repo();
  r.plan("s1", { "1-shot.sh": SHOT });
  r.put("app.txt", "hello\n");
  r.commit("work");
  r.verify("s1", 0);
  const at = wantSaved(r.root, "s1", "1-shot.sh");
  r.commit("evidence: s1");
  if (!r.git("ls-files", "--", at)) fail(`${at} is not in the evidence commit after git add -A`);
  const again = r.onus("verify", "s1");
  if (again.code !== 0) fail(`the second onus verify gave exit ${again.code}: "${again.last}" ${again.err}`);
  const status = r.git("status", "--porcelain");
  if (status) fail(`git status is not clean after the second onus verify: ${status.split("\n").join(" | ")}`);
  wantSaved(r.root, "s1", "1-shot.sh");
  return `ok: with ${at} in the evidence commit, a second onus verify passes and git status --porcelain prints nothing`;
});

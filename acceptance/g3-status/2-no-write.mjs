// Real surface: `onus status` and `onus status --all` on the fixture of check 1 exit 0 with output, and change
// nothing: the refs, HEAD, git status, the work tree and each file in .git but the index (so no log file, in the
// work tree or in the git folder) are the same before and after.
import { check, fail, snapshot, sprintRepo } from "./lib.mjs";

check(() => {
  const f = sprintRepo();
  const before = snapshot(f);
  for (const args of [["status"], ["status", "--all"]]) {
    const r = f.run(...args);
    if (r.code !== 0 || !r.out.trim()) fail(`onus ${args.join(" ")} gave exit ${r.code}${r.out.trim() ? "" : " and no output"}; wanted exit 0 with output\n${r.all}`);
    if (snapshot(f) !== before) fail(`onus ${args.join(" ")} changed the repository (a ref, the work tree or a file in .git)`);
  }
  return "onus status and onus status --all exit 0 with output and write no file: refs, work tree and .git are the same";
});

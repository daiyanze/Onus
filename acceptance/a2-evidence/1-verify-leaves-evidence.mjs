// Done when: after the evidence commit, a second `onus verify` leaves `git status` clean.
import { check, fail, proven } from "./lib.mjs";

check(() => {
  const f = proven();
  for (const args of [["verify", "s1"], ["verify", "s1", "--base", "main", "--require-evidence"]]) {
    const r = f.onus(args);
    const said = `onus ${args.join(" ")}`;
    if (r.code !== 0) fail(`${said} after the evidence commit gave exit ${r.code}, not 0: ${r.last} ${r.err}`);
    if (f.status() !== "") fail(`${said} after the evidence commit left git status not clean: ${f.status().split("\n").join(" | ")}`);
  }
  return "after the evidence commit, `onus verify` (alone, and with --base and --require-evidence) passes and git status stays clean";
});

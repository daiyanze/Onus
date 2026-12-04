// Criterion 2: on a fixture pull request that adds a bad note, `onus ci` is
// `fail`: exit 1 and a last line `ci: ...fail...`, though its sprint passes.
// With the note made good, `onus ci` is exit 0 again. The base branch holds an
// old bad note that the pull request does not change: `onus ci` runs
// `onus note` on each note the pull request changes, so that one does not count.
// Held today, and must stay true: the pull request with no note passes.
import { check, held, note, repo, want } from "./lib.mjs";

check(() => {
  const r = repo({ "notes/old.md": "**Adds.** An old note with one part, from before the rule.\n" });
  r.sprint("s1");
  held(r.ci(), 0, "pass", "a pull request with an honest sprint and no note");

  r.put("notes/s1.md", note({ drop: "Evidence" }));
  r.commit("note: s1, with no part Evidence", "notes");
  want(r.ci(), 1, "fail", "a pull request that adds notes/s1.md with no part Evidence");

  r.put("notes/s1.md", note());
  r.put("notes/s0.md", note({ ideas: 4 }));
  r.commit("note: s1 good, s0 with 4 ideas", "notes");
  want(r.ci(), 1, "fail", "a pull request that adds a good notes/s1.md and a notes/s0.md with 4 ideas");

  r.git("rm", "-q", "notes/s0.md");
  r.commit("note: s0 gone");
  want(r.ci(), 0, "pass", "a pull request that adds a good notes/s1.md (the base holds a bad notes/old.md that it does not change)");
  return "onus ci gives fail (exit 1) for a pull request that adds a bad note, alone or beside a good one, though its sprint passes; with a good note it passes (exit 0), and a bad note of the base that the pull request does not change does not count";
});

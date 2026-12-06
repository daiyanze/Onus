// The state is the git tree id of the work tree as it is (files not ignored, tracked or not), with no evidence/;
// the real index, HEAD and the work tree do not change.
import { check, fail, planned } from "./lib.mjs";

check(() => {
  const f = planned();
  f.put(".gitignore", "*.tmp\n");
  f.commit("ignore");
  f.put("app.txt", "changed, not staged\n");
  f.put("new.txt", "untracked\n");
  f.put("junk.tmp", "ignored\n");
  f.git("add", "app.txt");
  f.put("app.txt", "changed again after the add\n");
  const before = [f.git("rev-parse", "HEAD"), f.git("ls-files", "-s"), f.git("status", "--porcelain")];
  const want = f.tree();
  f.verify();
  const after = [f.git("rev-parse", "HEAD"), f.git("ls-files", "-s"), f.git("status", "--porcelain")];
  const state = f.log().at(-1)?.state;
  if (state !== want) fail(`wanted the log line's "state" to be the tree id ${want} (work tree, untracked files in, ignored files and evidence/ out); got ${JSON.stringify(state)}`);
  const changed = ["HEAD", "index", "work tree"].filter((_, i) => before[i] !== after[i]);
  if (changed.length) fail(`verify changed the ${changed.join(", ")}`);
  return `state = tree id of the work tree with no evidence/ (${want.slice(0, 12)}); HEAD, index and work tree not changed`;
});

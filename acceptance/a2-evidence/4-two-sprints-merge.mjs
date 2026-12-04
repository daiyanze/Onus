// Done when: two sprints built on two branches from one base merge with no conflict.
import { check, fail, repo, says } from "./lib.mjs";

check(() => {
  const f = repo();
  for (const [branch, sprint, file] of [["one", "sa", "a.txt"], ["two", "sb", "b.txt"]]) {
    f.git("checkout", "-q", "-b", branch, "main");
    f.plan(sprint, "1-hello.sh", says(file, "hello"));
    f.put(file, "hello\n");
    f.commitAll(`work: ${sprint}`);
    f.prove(sprint);
  }
  f.git("checkout", "-q", "one");
  const m = f.tryGit("merge", "--no-edit", "two");
  if (m.code !== 0) fail(`git merge of the second sprint's branch gave exit ${m.code}: ${m.out.split("\n").join(" | ")}`);
  const unmerged = f.git("ls-files", "--unmerged");
  if (unmerged || f.status() !== "") fail(`the merge did not end clean: ${unmerged || f.status()}`);
  for (const file of ["evidence/sa.md", "evidence/sb.md", "a.txt", "b.txt"]) if (f.tryGit("cat-file", "-e", `HEAD:${file}`).code !== 0) fail(`the merge commit has no ${file}`);
  return "two branches from one base, each with a sprint, its work and its committed evidence, merge with exit 0 and both evidence files in the merge commit";
});

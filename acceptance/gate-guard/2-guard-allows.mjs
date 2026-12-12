// onus guard --hook exits 0 and prints nothing on another branch, after the plan commit, for a path in
// acceptance/<sprint>/, for another tool, and with no or bad stdin; the same edit outside is refused before the plan commit.
import { call, fail, lockSprint, withRepo } from "./repo.mjs";

const allowed = (r, input, why, env = {}) => {
  const g = r.onus(["guard", "--hook"], { input, env });
  if (g.code !== 0 || g.out !== "" || g.err !== "") fail(`${why}: not exit 0 with no output (exit ${g.code})\nstdout: ${g.out}\nstderr: ${g.err}`);
};
const refusedCode = (r, input) => r.onus(["guard", "--hook"], { input }).code;

withRepo("onus/k4-docs", (r) => {
  const outside = call(r.root, "Edit", { file_path: "app.txt", old_string: "nothing", new_string: "hello" });
  if (refusedCode(r, outside) !== 2) fail("the edit outside acceptance/k4-docs/ before the plan commit is not refused (exit 2)");
  allowed(r, call(r.root, "Write", { file_path: "acceptance/k4-docs/1-check.sh", content: "x" }), "a relative path in the sprint folder");
  allowed(r, call(r.root, "Write", { file_path: `${r.root}/acceptance/k4-docs/REQUEST.md`, content: "x" }), "an absolute path in the sprint folder");
  allowed(r, call(r.root, "NotebookEdit", { notebook_path: "acceptance/k4-docs/n.ipynb", new_source: "x" }), "a notebook in the sprint folder");
  allowed(r, call(r.root, "Bash", { command: "echo hi > app.txt" }), "another tool (Bash)");
  allowed(r, call(r.root, "Read", { file_path: "app.txt" }), "another tool (Read)");
  allowed(r, "", "no stdin");
  allowed(r, "not json {", "bad stdin");
  allowed(r, "{}", "stdin with no tool");
  lockSprint(r, "k4-docs");
  r.commit("plan: k4-docs");
  allowed(r, outside, "after the plan commit");
  allowed(r, call(r.root, "Write", { file_path: "src/new.js", content: "x" }), "a new file after the plan commit");
});

withRepo("feature/no-sprint", (r) => {
  allowed(r, call(r.root, "Edit", { file_path: "app.txt" }), "another branch");
});
withRepo("main", (r) => {
  allowed(r, call(r.root, "Write", { file_path: "app.txt", content: "x" }), "the main branch");
});

console.log("guard lets an edit through, silent, on another branch, after the plan commit, in acceptance/<sprint>/, for another tool, and with no or bad input.");

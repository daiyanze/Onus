// On onus/<sprint> with no plan commit, onus guard --hook refuses Edit, Write, MultiEdit and NotebookEdit outside
// acceptance/<sprint>/ (exit 2, one stderr line about the plan commit), also with a lock that is not committed yet and with ONUS_SPRINT.
import { call, fail, lockSprint, withRepo } from "./repo.mjs";

const refused = (r, input, env = {}) => {
  const g = r.onus(["guard", "--hook"], { input, env });
  const rows = g.err.split("\n").filter(Boolean);
  if (g.code !== 2 || g.out !== "" || rows.length !== 1 || !/plan commit/i.test(rows[0]) || !/first|before/i.test(rows[0])) fail(`not refused as one line about the plan commit (exit ${g.code}): ${input}\nstdout: ${g.out}\nstderr: ${g.err}`);
  return rows[0];
};

withRepo("onus/q7-guard", (r) => {
  refused(r, call(r.root, "Edit", { file_path: "src/app.js", old_string: "a", new_string: "b" }));
  refused(r, call(r.root, "Write", { file_path: `${r.root}/app.txt`, content: "hello" }));
  refused(r, call(r.root, "MultiEdit", { file_path: "lib/x.mjs", edits: [] }));
  refused(r, call(r.root, "NotebookEdit", { notebook_path: `${r.root}/nb/a.ipynb`, new_source: "x" }));
  // Near misses of the sprint folder are outside it.
  refused(r, call(r.root, "Write", { file_path: "acceptance/q7-guard-2/1-x.sh", content: "x" }));
  refused(r, call(r.root, "Write", { file_path: "acceptance/other/1-x.sh", content: "x" }));
  refused(r, call(r.root, "Write", { file_path: "acceptance/q7-guard/../../app.txt", content: "x" }));
  refused(r, call(r.root, "Write", { file_path: "acceptance/REQUEST.md", content: "x" }));
  // A relative path resolves from cwd: cwd acceptance/q7-guard and ../../app.txt is app.txt.
  refused(r, JSON.stringify({ cwd: `${r.root}/acceptance/q7-guard`, tool_name: "Edit", tool_input: { file_path: "../../app.txt" } }));
  // Locked, not committed: the plan commit does not exist yet.
  lockSprint(r, "q7-guard");
  refused(r, call(r.root, "Edit", { file_path: "app.txt", old_string: "nothing", new_string: "hello" }));
});

withRepo("feature/x", (r) => {
  refused(r, call(r.root, "Edit", { file_path: "app.txt" }), { ONUS_SPRINT: "z3" });
});

console.log("On onus/<sprint> before the plan commit, guard refuses edits outside acceptance/<sprint>/ with one line: the plan commit comes first.");

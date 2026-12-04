// `onus spec` fails a spec that lacks a part: the good spec with no
// "## Non-goals", then with no "## Direction".
import { check, fails, good, spec } from "./lib.mjs";

check(() => {
  const { run } = good();
  fails(run(spec({ drop: "Non-goals" })), /non-?goals/i, "a spec with no part Non-goals");
  fails(run(spec({ drop: "Direction" })), /direction/i, "a spec with no part Direction");
  return "ok: `onus spec` passes the good spec, and fails it without Non-goals and without Direction, each with a line that names the part";
});
